import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ExternalLink, Globe, ShieldCheck, Terminal } from 'lucide-react';
import { db } from '../../lib/firebase';
import type { Product, ReviewRecord } from '../../types/jewelry';
import { ConfirmModal } from '../ConfirmModal';

interface AdminIntelligenceTabProps {
  products: Product[];
  reviews: ReviewRecord[];
  adminUid: string;
}

interface CommandProposal {
  actionType: string;
  confirmationRequired: boolean;
  confirmationSummary: string;
  proposedCollectionName?: string;
  findings: string[];
}

interface IntelReport {
  report: string;
  sources: Array<{ url: string; title?: string }>;
  internalSampleSize: number;
  generatedAt: string;
}

export function AdminIntelligenceTab({
  products,
  reviews,
  adminUid,
}: AdminIntelligenceTabProps) {
  const [command, setCommand] = useState('');
  const [cmdBusy, setCmdBusy] = useState(false);
  const [proposal, setProposal] = useState<CommandProposal | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cmdResult, setCmdResult] = useState<string | null>(null);
  const [cmdError, setCmdError] = useState<string | null>(null);

  const [topic, setTopic] = useState(
    '2026 fine gold jewelry trends sculptural cuffs carnelian agate satin finish'
  );
  const [intelBusy, setIntelBusy] = useState(false);
  const [intelReport, setIntelReport] = useState<IntelReport | null>(null);
  const [intelError, setIntelError] = useState<string | null>(null);

  const handleRunCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim() || cmdBusy) return;
    setCmdBusy(true);
    setCmdError(null);
    setCmdResult(null);
    setProposal(null);
    try {
      const res = await fetch('/api/ai/admin-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: command.trim(),
          products: products.map((p) => ({
            sku: p.sku,
            name: p.name,
            stock: p.stock,
            weightGrams: p.weightGrams,
            category: p.category,
          })),
          reviews: reviews.map((r) => ({ rating: r.rating, comment: r.comment })),
        }),
      });
      const data = (await res.json()) as { proposal?: CommandProposal; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.proposal) setProposal(data.proposal);
    } catch (err) {
      setCmdError(err instanceof Error ? err.message : 'Command parsing failed.');
    } finally {
      setCmdBusy(false);
    }
  };

  const handleConfirmProposal = async () => {
    if (!proposal) return;
    setConfirmOpen(false);
    try {
      await addDoc(collection(db, 'auditLogs'), {
        actorUid: adminUid,
        action: `ai_cmd:${proposal.actionType}`.slice(0, 120),
        targetId: proposal.proposedCollectionName || '',
        detail: proposal.confirmationSummary.slice(0, 500),
        createdAt: serverTimestamp(),
      });
      setCmdResult(`Confirmed and logged action "${proposal.actionType}" to Firestore auditLogs.`);
    } catch (err) {
      setCmdError(err instanceof Error ? err.message : 'Audit log write failed.');
    }
  };

  const handleRunIntelligence = async () => {
    setIntelBusy(true);
    setIntelError(null);
    try {
      const res = await fetch('/api/ai/intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          reviews: reviews.map((r) => ({ rating: r.rating, comment: r.comment })),
        }),
      });
      const data = (await res.json()) as IntelReport & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setIntelReport(data);
    } catch (err) {
      setIntelError(err instanceof Error ? err.message : 'Intelligence generation failed.');
    } finally {
      setIntelBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Safe Admin Command Center */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#C9A96E]" />
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">
            AI Admin Command Parser
          </h3>
        </div>
        <p className="text-xs text-[#A69F95]">
          Natural-language requests are classified into safe read/proposal actions against live inventory JSON. Never executes raw SQL or unverified shell commands; every confirmed action writes to <span className="font-mono">auditLogs</span>.
        </p>

        <form onSubmit={handleRunCommand} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="e.g., Audit pieces with low stock under 4 units or analyze reviews"
            className="flex-1 bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2.5 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
          />
          <button
            type="submit"
            disabled={cmdBusy || !command.trim()}
            className="px-5 py-2.5 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            {cmdBusy ? 'Analyzing...' : 'Parse Command'}
          </button>
        </form>

        {cmdError && <p className="text-xs text-[#E58D8D]">{cmdError}</p>}
        {cmdResult && <p className="text-xs text-[#C9A96E]">{cmdResult}</p>}

        {proposal && (
          <div className="p-4 rounded bg-[#0A0A0C] border border-[#C9A96E]/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-[#C9A96E]">
                Action: {proposal.actionType}
              </span>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#C9A96E] text-[#F5EFE6] hover:bg-[#C9A96E]/15"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#C9A96E]" />
                Confirm & Record in Audit Log
              </button>
            </div>
            <p className="text-xs text-[#F5EFE6]">{proposal.confirmationSummary}</p>
            <ul className="space-y-1 text-xs text-[#A69F95] list-disc list-inside">
              {proposal.findings?.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Grounded Trend & Feedback Intelligence */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#C9A96E]" />
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">
            Trend & Feedback Intelligence (Search Grounded)
          </h3>
        </div>
        <p className="text-xs text-[#A69F95]">
          Combines publicly retrieved web sources via Google Search grounding with your real Firestore customer review sample (<span className="font-mono">n={reviews.length}</span>).
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="flex-1 bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2.5 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
          />
          <button
            type="button"
            disabled={intelBusy}
            onClick={handleRunIntelligence}
            className="px-5 py-2.5 text-xs font-medium rounded border border-[#C9A96E]/70 text-[#F5EFE6] hover:bg-[#C9A96E]/15 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            {intelBusy ? 'Researching...' : 'Generate Grounded Report'}
          </button>
        </div>

        {intelError && <p className="text-xs text-[#E58D8D]">{intelError}</p>}

        {intelReport && (
          <div className="space-y-4 pt-3 border-t border-[#F5EFE6]/10">
            <div className="text-xs text-[#A69F95] font-mono">
              Internal review sample: n={intelReport.internalSampleSize} · Generated:{' '}
              {new Date(intelReport.generatedAt).toLocaleString()}
            </div>
            <div className="p-4 rounded bg-[#0A0A0C] border border-[#F5EFE6]/10 text-xs text-[#F5EFE6] whitespace-pre-wrap leading-relaxed">
              {intelReport.report}
            </div>
            {intelReport.sources.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-[#C9A96E]">Verified External Sources</h4>
                <div className="flex flex-wrap gap-2">
                  {intelReport.sources.map((s, idx) => (
                    <a
                      key={idx}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] rounded bg-[#0A0A0C] border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E]"
                    >
                      <span className="max-w-[220px] truncate">{s.title || s.url}</span>
                      <ExternalLink className="w-3 h-3 text-[#C9A96E]" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm Admin AI Action"
        description={proposal?.confirmationSummary || 'Log this proposal in Firestore auditLogs.'}
        confirmLabel="Confirm & Log"
        onConfirm={handleConfirmProposal}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
