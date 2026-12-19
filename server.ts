import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'server', 'uploads');
const MEDIA_INDEX_FILE = path.resolve(UPLOADS_DIR, 'metadata.json');
const DOCS_DIR = path.resolve(ROOT_DIR, 'docs');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DOCS_DIR, { recursive: true });

app.use(express.json({ limit: '6mb' }));

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

interface MediaRecord {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  folder: string;
  kind: 'image' | 'gif' | 'video' | 'model3d';
  uploadedBy: string;
  uploadedAt: string;
  storageProvider: 'local_disk_dev';
}

function readMediaIndex(): MediaRecord[] {
  try {
    if (!fs.existsSync(MEDIA_INDEX_FILE)) return [];
    const raw = fs.readFileSync(MEDIA_INDEX_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeMediaIndex(records: MediaRecord[]) {
  const tempPath = `${MEDIA_INDEX_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tempPath, MEDIA_INDEX_FILE);
}

const ALLOWED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.mp4', '.webm',
  '.glb', '.gltf',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 35 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error(`Unsupported file extension: ${ext}. Allowed: images, GIF, MP4/WebM, GLB/GLTF.`));
      return;
    }
    cb(null, true);
  },
});

function inferMediaKind(filename: string, mimeType: string): MediaRecord['kind'] {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.glb' || ext === '.gltf') return 'model3d';
  if (ext === '.gif' || mimeType === 'image/gif') return 'gif';
  if (ext === '.mp4' || ext === '.webm' || mimeType.startsWith('video/')) return 'video';
  return 'image';
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    mediaCount: readMediaIndex().length,
    storageMode: 'local_disk_dev',
    primaryDatabase: 'firebase_firestore',
  });
});

app.post('/api/media/upload', upload.single('file'), (req, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'No file received.' });
    return;
  }
  const folder = typeof req.body?.folder === 'string' && /^[a-zA-Z0-9_\-/]{1,64}$/.test(req.body.folder)
    ? req.body.folder
    : 'catalog';
  const uploadedBy = typeof req.body?.uploadedBy === 'string'
    ? req.body.uploadedBy.slice(0, 128)
    : 'authenticated-user';

  const record: MediaRecord = {
    id: crypto.randomUUID(),
    filename: file.filename,
    originalName: file.originalname.slice(0, 180),
    mimeType: file.mimetype,
    sizeBytes: file.size,
    url: `/api/media/file/${encodeURIComponent(file.filename)}`,
    folder,
    kind: inferMediaKind(file.originalname, file.mimetype),
    uploadedBy,
    uploadedAt: new Date().toISOString(),
    storageProvider: 'local_disk_dev',
  };

  const list = readMediaIndex();
  list.unshift(record);
  writeMediaIndex(list);
  res.status(201).json({ asset: record });
});

app.get('/api/media', (_req, res) => {
  res.json({ assets: readMediaIndex() });
});

app.get('/api/media/file/:filename', (req, res) => {
  const requested = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(UPLOADS_DIR, requested);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Media file not found.' });
    return;
  }
  res.sendFile(resolved);
});

app.delete('/api/media/:id', (req, res) => {
  const id = String(req.params.id || '');
  const list = readMediaIndex();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Media asset not found.' });
    return;
  }
  const [removed] = list.splice(idx, 1);
  const resolved = path.resolve(UPLOADS_DIR, path.basename(removed.filename));
  if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  writeMediaIndex(list);
  res.json({ deleted: removed.id });
});

app.get('/api/docs', (_req, res) => {
  const files = fs.existsSync(DOCS_DIR)
    ? fs.readdirSync(DOCS_DIR).filter((f) => f.endsWith('.md')).sort()
    : [];
  res.json({ files });
});

app.get('/api/docs/:name', (req, res) => {
  const name = path.basename(String(req.params.name || ''));
  if (!name.endsWith('.md')) {
    res.status(400).json({ error: 'Only markdown documentation files are served.' });
    return;
  }
  const resolved = path.resolve(DOCS_DIR, name);
  if (!resolved.startsWith(DOCS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  res.json({ name, content: fs.readFileSync(resolved, 'utf-8') });
});

app.post('/api/ai/assistant', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
    });
    return;
  }
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
    const locale = typeof req.body?.locale === 'string' ? req.body.locale : 'en';
    const catalogContext = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 25) : [];
    const goldRate = req.body?.goldRate ?? null;
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const langInstruction =
      locale === 'fa'
        ? 'Respond in refined natural Persian (Farsi).'
        : locale === 'ar'
        ? 'Respond in refined natural Arabic.'
        : locale === 'de'
        ? 'Respond in refined natural German.'
        : 'Respond in refined natural English.';

    const systemInstruction = [
      'You are the AGHIGH AI Jewelry Universe concierge.',
      langInstruction,
      'You must ONLY reference facts, SKUs, stock levels, weights, and prices present in the live JSON catalog context below.',
      'Never invent prices, stock counts, shipping dates, or order statuses. If information is missing, explicitly state it cannot be verified from current live records.',
      'Clarify that gold rates are admin-managed reference rates unless connected to a verified live spot ticker.',
      'Keep answers concise, elegant, and directly helpful (2-5 sentences or a compact comparison).',
      `Live Gold Reference Rate: ${JSON.stringify(goldRate)}`,
      `Live Catalog Snapshot: ${JSON.stringify(catalogContext)}`,
    ].join('\n');

    const transcript = history
      .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Client' : 'Concierge'}: ${String(h.text ?? '').slice(0, 800)}`)
      .join('\n');
    const prompt = transcript ? `${transcript}\nClient: ${message}` : message;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
    });

    res.json({
      reply: interaction.output_text ?? 'No response returned by the model.',
      model: 'gemini-helium',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI request failed';
    console.error('Assistant error:', msg);
    res.status(502).json({ error: msg });
  }
});

app.post('/api/ai/search', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  try {
    const queryText = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 500) : '';
    if (!queryText) {
      res.status(400).json({ error: 'Search query is required.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Parse this jewelry shopping query into structured filters: "${queryText}"`,
      system_instruction:
        'Extract optional catalog filter constraints matching the schema. Leave unknown fields as null or empty string. Categories: bangles, rings, necklaces, earrings, collars. Purities: 18K, 21K, 22K, PT950. Colors: yellow, rose, white, platinum. Finishes: mirror, satin, brushed, matte, engraved, hammered. Gemstones: diamond, aghigh, sapphire, emerald, onyx.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            purity: { type: 'string' },
            color: { type: 'string' },
            finish: { type: 'string' },
            gemstone: { type: 'string' },
            maxWeightGrams: { type: 'number' },
            keywords: { type: 'array', items: { type: 'string' } },
            explanation: { type: 'string' },
          },
          required: ['keywords', 'explanation'],
        },
      },
    });

    const filters = JSON.parse(interaction.output_text?.trim() || '{"keywords":[],"explanation":""}');
    res.json({ filters, model: 'gemini-helium' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Semantic search failed';
    res.status(502).json({ error: msg });
  }
});

app.post('/api/ai/studio/brief', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 1500) : '';
    const purity = typeof req.body?.purity === 'string' ? req.body.purity : '18K';
    const gemstone = typeof req.body?.gemstone === 'string' ? req.body.gemstone : 'aghigh';
    const finish = typeof req.body?.finish === 'string' ? req.body.finish : 'satin';
    if (!prompt) {
      res.status(400).json({ error: 'Design prompt is required.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Concept request: ${prompt}\nPreferred Purity: ${purity}\nPreferred Stone: ${gemstone}\nPreferred Finish: ${finish}`,
      system_instruction:
        'You are a master fine-jewelry creative director. Produce a structured bespoke design brief. Explicitly note that this output is an AI concept brief and is NOT manufacturing-ready CAD geometry; a qualified CAD engineer must validate wall thickness, prong strength, tolerances, and stone seating before casting.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            silhouetteDescription: { type: 'string' },
            recommendedDimensions: { type: 'string' },
            estimatedWeightRangeGrams: { type: 'string' },
            surfaceTreatments: { type: 'string' },
            missingParametersQuestions: { type: 'array', items: { type: 'string' } },
            cadHandoffChecklist: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'title',
            'silhouetteDescription',
            'recommendedDimensions',
            'estimatedWeightRangeGrams',
            'surfaceTreatments',
            'missingParametersQuestions',
            'cadHandoffChecklist',
          ],
        },
      },
    });

    const brief = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({ brief, assetStage: 'ai_concept_brief', model: 'gemini-helium' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Design brief generation failed';
    res.status(502).json({ error: msg });
  }
});

app.post('/api/ai/studio/image', (_req, res) => {
  res.status(503).json({
    status: 'AWAITING_PAID_KEY',
    error:
      'Concept image synthesis (gemini-3.1-flash-lite-image / gemini-nano-banana-3) requires a billing-enabled paid Gemini API key configured in AI Studio Secrets. Use the real AI Design Brief builder above or enable paid model access.',
  });
});

app.post('/api/ai/admin-command', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  try {
    const command = typeof req.body?.command === 'string' ? req.body.command.trim().slice(0, 1000) : '';
    const products = Array.isArray(req.body?.products) ? req.body.products.slice(0, 50) : [];
    const reviews = Array.isArray(req.body?.reviews) ? req.body.reviews.slice(0, 100) : [];

    if (!command) {
      res.status(400).json({ error: 'Command is required.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Admin command: "${command}"\nLive product inventory summary: ${JSON.stringify(products)}\nLive customer reviews count: ${reviews.length}`,
      system_instruction:
        'You are the AGHIGH Admin Command Parser. Never claim to execute raw SQL or shell commands. Classify the request into one of these explicit safe actions: "low_stock_report", "missing_specs_audit", "create_collection_proposal", "analyze_reviews", or "general_brief". Include a clear confirmationSummary explaining what an authorized admin will execute, and grounded findings from the provided live JSON only.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            actionType: { type: 'string' },
            confirmationRequired: { type: 'boolean' },
            confirmationSummary: { type: 'string' },
            proposedCollectionName: { type: 'string' },
            findings: { type: 'array', items: { type: 'string' } },
          },
          required: ['actionType', 'confirmationRequired', 'confirmationSummary', 'findings'],
        },
      },
    });

    const proposal = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({ proposal, model: 'gemini-helium' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Admin command parsing failed';
    res.status(502).json({ error: msg });
  }
});

app.post('/api/ai/intelligence', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  try {
    const topic = typeof req.body?.topic === 'string' && req.body.topic.trim()
      ? req.body.topic.trim().slice(0, 300)
      : '2026 fine gold jewelry trends sculptural cuffs carnelian agate satin finish';
    const reviews = Array.isArray(req.body?.reviews) ? req.body.reviews.slice(0, 50) : [];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Research publicly available market trends on "${topic}" and synthesize with our internal verified customer feedback sample (n=${reviews.length}): ${JSON.stringify(reviews)}. Clearly separate (1) Verified External Sources, (2) Internal Measured Sample, (3) AI Interpretation, and (4) Recommended Collection Concepts. Never fabricate internal review counts.`,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const sources: Array<{ url: string; title?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    res.json({
      report: interaction.output_text ?? '',
      sources,
      internalSampleSize: reviews.length,
      model: 'gemini-helium',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Intelligence report failed';
    res.status(502).json({ error: msg });
  }
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err.message);
  res.status(400).json({ error: err.message || 'Request failed.' });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AGHIGH server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
