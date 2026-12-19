import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';

export function AdminDocsTab() {
  const [files, setFiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadList = async () => {
      try {
        const res = await fetch('/api/docs');
        const data = (await res.json()) as { files?: string[] };
        const list = data.files ?? [];
        setFiles(list);
        if (list.length > 0) {
          setSelected(list.includes('REAL_IMPLEMENTATION_REGISTRY.md') ? 'REAL_IMPLEMENTATION_REGISTRY.md' : list[0]);
        }
      } catch {
        setFiles([]);
      }
    };
    void loadList();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    fetch(`/api/docs/${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((d: { content?: string }) => setContent(d.content ?? ''))
      .catch(() => setContent('Unable to load document content.'))
      .finally(() => setLoading(false));
  }, [selected]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-3 space-y-1 max-h-[600px] overflow-y-auto">
        {files.length === 0 ? (
          <p className="text-xs text-[#A69F95] p-3">No documentation files found in /docs.</p>
        ) : (
          files.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setSelected(f)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-left text-xs font-mono rounded transition-colors ${
                selected === f
                  ? 'bg-[#C9A96E] text-[#0A0A0C] font-medium'
                  : 'text-[#A69F95] hover:text-[#F5EFE6] hover:bg-[#1B1B21]'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{f}</span>
            </button>
          ))
        )}
      </div>

      <div className="lg:col-span-8 bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6">
        <div className="flex items-center justify-between border-b border-[#F5EFE6]/10 pb-3 mb-4">
          <h3 className="font-mono text-sm text-[#C9A96E]">{selected || 'Documentation'}</h3>
        </div>
        {loading ? (
          <p className="text-xs text-[#A69F95]">Loading document...</p>
        ) : (
          <pre className="text-xs font-mono text-[#F5EFE6] whitespace-pre-wrap leading-relaxed max-h-[560px] overflow-y-auto">
            {content}
          </pre>
        )}
      </div>
    </div>
  );
}
