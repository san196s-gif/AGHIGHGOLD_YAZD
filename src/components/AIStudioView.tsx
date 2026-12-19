import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { Download, Info, Lock, Save, Sparkles } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  DesignBriefRecord,
  GemstoneType,
  GoldPurity,
  SurfaceFinish,
} from '../types/jewelry';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AIStudioViewProps {
  user: User | null;
  onSignIn: () => void;
}

interface GeneratedBrief {
  title: string;
  silhouetteDescription: string;
  recommendedDimensions: string;
  estimatedWeightRangeGrams: string;
  surfaceTreatments: string;
  missingParametersQuestions: string[];
  cadHandoffChecklist: string[];
}

export function AIStudioView({ user, onSignIn }: AIStudioViewProps) {
  const [prompt, setPrompt] = useState('');
  const [purity, setPurity] = useState<GoldPurity>('18K');
  const [gemstone, setGemstone] = useState<GemstoneType>('aghigh');
  const [finish, setFinish] = useState<SurfaceFinish>('satin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brief, setBrief] = useState<GeneratedBrief | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [savedBriefs, setSavedBriefs] = useState<DesignBriefRecord[]>([]);
  const [imageCheckNotice, setImageCheckNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setSavedBriefs([]);
      return;
    }
    const loadBriefs = async () => {
      try {
        const q = query(
          collection(db, 'designBriefs'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(10)
        );
        const snap = await getDocs(q);
        setSavedBriefs(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DesignBriefRecord, 'id'>),
          }))
        );
      } catch {
        // Fallback query without orderBy in case composite index isn't provisioned yet
        try {
          const qSimple = query(
            collection(db, 'designBriefs'),
            where('ownerId', '==', user.uid),
            limit(10)
          );
          const snap = await getDocs(qSimple);
          setSavedBriefs(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<DesignBriefRecord, 'id'>),
            }))
          );
        } catch {
          // Silently leave empty when offline/unverified
        }
      }
    };
    void loadBriefs();
  }, [user]);

  const handleGenerateBrief = async () => {
    if (!prompt.trim() || busy) return;
    setError(null);
    setSaveMessage(null);
    setBusy(true);
    try {
      const res = await fetch('/api/ai/studio/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), purity, gemstone, finish }),
      });
      const data = (await res.json()) as { brief?: GeneratedBrief; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (!data.brief?.title) throw new Error('Incomplete brief returned.');
      setBrief(data.brief);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate design brief.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckImageService = async () => {
    setImageCheckNotice(null);
    try {
      const res = await fetch('/api/ai/studio/image', { method: 'POST' });
      const data = (await res.json()) as { status?: string; error?: string };
      setImageCheckNotice(`${data.status || 'AWAITING_PAID_KEY'}: ${data.error || 'Paid image key required.'}`);
    } catch {
      setImageCheckNotice('Unable to reach image synthesis status endpoint.');
    }
  };

  const handleSaveBrief = async () => {
    if (!brief || !user) return;
    setSaving(true);
    setError(null);
    setSaveMessage(null);
    try {
      const summary = [
        brief.silhouetteDescription,
        `Dimensions: ${brief.recommendedDimensions}`,
        `Est. Weight: ${brief.estimatedWeightRangeGrams}`,
        `Surface: ${brief.surfaceTreatments}`,
      ].join('\n\n');

      const docRef = await addDoc(collection(db, 'designBriefs'), {
        ownerId: user.uid,
        title: brief.title.slice(0, 160),
        prompt: prompt.trim().slice(0, 2000),
        summary: summary.slice(0, 8000),
        assetStage: 'ai_concept_brief',
        createdAt: serverTimestamp(),
      });

      setSavedBriefs((prev) => [
        {
          id: docRef.id,
          ownerId: user.uid,
          title: brief.title,
          prompt: prompt.trim(),
          summary,
          assetStage: 'ai_concept_brief',
        },
        ...prev,
      ]);
      setSaveMessage('Saved to Firestore under your private design briefs.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'designBriefs');
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Failed to save design brief.');
      }
    } finally {
      setSaving(false);
    }
  };

  const exportBriefJson = () => {
    if (!brief) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            assetStage: 'ai_concept_brief',
            cadReady: false,
            disclaimer:
              'AI concept brief only — requires qualified jewelry CAD engineering review before casting.',
            input: { prompt, purity, gemstone, finish },
            brief,
            exportedAt: new Date().toISOString(),
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aghigh-brief-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-12 space-y-10">
      <div className="border-b border-[#F5EFE6]/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A96E] mb-2">Bespoke Commission Studio</p>
          <h1 className="font-serif-display text-4xl md:text-5xl text-[#F5EFE6]">
            AI Design Brief Atelier
          </h1>
          <p className="text-sm text-[#A69F95] mt-2 max-w-2xl">
            Describe a bespoke silhouette in plain language. Our studio engine generates structured proportions, weight estimates, missing-parameter questions, and a CAD engineering handoff checklist.
          </p>
        </div>
        <span className="text-xs font-mono text-[#A69F95]">
          Stage: ai_concept_brief
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5 bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6">
          <div className="space-y-2">
            <label className="block text-xs text-[#A69F95]">Design Concept Prompt</label>
            <textarea
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Sculptural hinged cuff with recessed satin gold channel, mirror chamfered edges, and an east-west Persian carnelian agate cabochon inspired by Yazd geometric arches..."
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded p-3 text-sm text-[#F5EFE6] placeholder:text-[#A69F95]/60 focus:border-[#C9A96E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-[#A69F95] mb-1">Purity</label>
              <select
                value={purity}
                onChange={(e) => setPurity(e.target.value as GoldPurity)}
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-2 py-2 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              >
                <option value="18K">18K</option>
                <option value="21K">21K</option>
                <option value="22K">22K</option>
                <option value="PT950">PT950</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#A69F95] mb-1">Stone</label>
              <select
                value={gemstone}
                onChange={(e) => setGemstone(e.target.value as GemstoneType)}
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-2 py-2 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              >
                <option value="aghigh">Aghigh</option>
                <option value="diamond">Diamond</option>
                <option value="sapphire">Sapphire</option>
                <option value="emerald">Emerald</option>
                <option value="onyx">Onyx</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#A69F95] mb-1">Finish</label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value as SurfaceFinish)}
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-2 py-2 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              >
                <option value="satin">Satin</option>
                <option value="mirror">Mirror</option>
                <option value="brushed">Brushed</option>
                <option value="matte">Matte</option>
                <option value="engraved">Engraved</option>
                <option value="hammered">Hammered</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={busy || !prompt.trim()}
            onClick={handleGenerateBrief}
            className="w-full flex items-center justify-center gap-2 py-3 rounded bg-[#C9A96E] text-[#0A0A0C] text-sm font-medium hover:bg-[#DCC08C] disabled:opacity-45 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{busy ? 'Drafting Studio Brief...' : 'Generate Structured Brief'}</span>
          </button>

          {error && (
            <div className="p-3 rounded bg-[#261414] border border-[#9E2A2B]/50 text-xs text-[#E58D8D]">
              {error}
            </div>
          )}

          {/* Honest Image Synthesis Status Panel */}
          <div className="pt-4 border-t border-[#F5EFE6]/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#F5EFE6] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#C9A96E]" />
                Concept Render Synthesis
              </span>
              <span className="font-mono text-[10px] text-[#C9A96E]">AWAITING_PAID_KEY</span>
            </div>
            <p className="text-[11px] text-[#A69F95] leading-relaxed">
              Raster image generation requires a billing-enabled paid key in server secrets. We never substitute mock placeholder renders.
            </p>
            <button
              type="button"
              onClick={handleCheckImageService}
              className="text-xs px-3 py-1.5 rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E] transition-colors"
            >
              Verify Image Endpoint Status
            </button>
            {imageCheckNotice && (
              <p className="text-[11px] font-mono text-[#A69F95] leading-relaxed">
                {imageCheckNotice}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {!brief ? (
            <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-12 text-center space-y-3">
              <p className="font-serif-display text-3xl text-[#F5EFE6]">
                Awaiting Your Concept
              </p>
              <p className="text-sm text-[#A69F95] max-w-md mx-auto">
                Enter your design vision on the left to generate a structured fine-jewelry brief with dimensions, metallurgy guidance, and CAD review checklist.
              </p>
            </div>
          ) : (
            <div className="bg-[#131317] border border-[#F5EFE6]/12 rounded-lg p-6 md:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F5EFE6]/10 pb-4">
                <div>
                  <p className="text-[11px] font-mono text-[#C9A96E] mb-1">
                    ai_concept_brief · Not CAD Geometry
                  </p>
                  <h2 className="font-serif-display text-3xl text-[#F5EFE6]">{brief.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exportBriefJson}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                  {user ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveBrief}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-50 transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Brief'}
                    </button>
                  ) : (
                    <GoogleSignInButton onClick={onSignIn} label="Sign in to Save" />
                  )}
                </div>
              </div>

              {saveMessage && (
                <p className="text-xs text-[#C9A96E]">{saveMessage}</p>
              )}

              <div className="flex items-start gap-2.5 p-3.5 rounded bg-[#0A0A0C] border border-[#F5EFE6]/10 text-xs text-[#A69F95]">
                <Info className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
                <span>
                  This output is a creative concept brief, not manufacturing-ready CAD geometry. A qualified bench jeweler or CAD engineer must verify wall thickness, prong strength, and stone tolerances prior to casting.
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-serif-display text-xl text-[#F5EFE6]">Silhouette & Proportion</h3>
                <p className="text-sm text-[#A69F95] leading-relaxed">{brief.silhouetteDescription}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded bg-[#0A0A0C] border border-[#F5EFE6]/10">
                  <div className="text-[11px] text-[#A69F95] mb-1">Recommended Dimensions</div>
                  <div className="text-sm font-mono text-[#F5EFE6]">{brief.recommendedDimensions}</div>
                </div>
                <div className="p-4 rounded bg-[#0A0A0C] border border-[#F5EFE6]/10">
                  <div className="text-[11px] text-[#A69F95] mb-1">Estimated Weight Range</div>
                  <div className="text-sm font-mono text-[#F5EFE6]">{brief.estimatedWeightRangeGrams}</div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-serif-display text-xl text-[#F5EFE6]">Surface & Alloy Notes</h3>
                <p className="text-sm text-[#A69F95] leading-relaxed">{brief.surfaceTreatments}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#F5EFE6]/10">
                <div className="space-y-2">
                  <h4 className="text-xs font-medium text-[#F5EFE6]">Clarifying Questions</h4>
                  <ul className="space-y-1.5 text-xs text-[#A69F95] list-disc list-inside">
                    {brief.missingParametersQuestions?.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-medium text-[#F5EFE6]">CAD Handoff Checklist</h4>
                  <ul className="space-y-1.5 text-xs text-[#A69F95] list-disc list-inside">
                    {brief.cadHandoffChecklist?.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {user && savedBriefs.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Your Saved Briefs</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedBriefs.map((sb) => (
                  <div
                    key={sb.id}
                    className="p-4 rounded-lg bg-[#131317] border border-[#F5EFE6]/10 space-y-1.5"
                  >
                    <div className="text-sm font-medium text-[#F5EFE6]">{sb.title}</div>
                    <div className="text-[10px] font-mono text-[#C9A96E]">{sb.assetStage}</div>
                    <p className="text-xs text-[#A69F95] line-clamp-2">{sb.prompt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
