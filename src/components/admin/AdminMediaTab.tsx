import { useEffect, useState, useRef } from 'react';
import { Copy, Check, Trash2, UploadCloud } from 'lucide-react';
import type { MediaAsset } from '../../types/jewelry';
import { ConfirmModal } from '../ConfirmModal';

interface AdminMediaTabProps {
  uploaderEmail: string;
}

export function AdminMediaTab({ uploaderEmail }: AdminMediaTabProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [folder, setFolder] = useState('catalog');
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadAssets = async () => {
    try {
      const res = await fetch('/api/media');
      const data = (await res.json()) as { assets?: MediaAsset[] };
      setAssets(data.assets ?? []);
    } catch {
      setError('Unable to load uploaded media list.');
    }
  };

  useEffect(() => {
    void loadAssets();
  }, []);

  const uploadFile = (file: File) => {
    setError(null);
    setProgress(0);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    formData.append('uploadedBy', uploaderEmail);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media/upload');
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onload = () => {
      setProgress(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as { asset?: MediaAsset };
          if (parsed.asset) {
            setAssets((prev) => [parsed.asset!, ...prev]);
          } else {
            void loadAssets();
          }
        } catch {
          void loadAssets();
        }
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: string };
          setError(parsed.error || `Upload failed (${xhr.status}).`);
        } catch {
          setError(`Upload failed (${xhr.status}).`);
        }
      }
    };
    xhr.onerror = () => {
      setProgress(null);
      setError('Network error during file upload.');
    };
    xhr.send(formData);
  };

  const handleCopy = (asset: MediaAsset) => {
    navigator.clipboard?.writeText(asset.url).catch(() => {});
    setCopiedId(asset.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError(null);
    try {
      const res = await fetch(`/api/media/${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete asset.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Media & 3D Asset Vault</h3>
          <p className="text-xs text-[#A69F95] mt-1">
            Real multipart upload to local dev disk (<span className="font-mono">local_disk_dev</span>, max 35MB). Supports PNG/JPG/WebP/GIF, MP4/WebM, and GLB/GLTF 3D models.
          </p>
        </div>
        <select
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          className="bg-[#131317] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
        >
          <option value="catalog">Folder: catalog</option>
          <option value="models3d">Folder: models3d</option>
          <option value="banners">Folder: banners</option>
        </select>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) uploadFile(f);
        }}
        onClick={() => inputRef.current?.click()}
        className={`border border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-[#C9A96E] bg-[#C9A96E]/10'
            : 'border-[#F5EFE6]/20 bg-[#131317] hover:border-[#C9A96E]/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.glb,.gltf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadFile(f);
            e.target.value = '';
          }}
        />
        <UploadCloud className="w-8 h-8 text-[#C9A96E] mx-auto mb-3" />
        <p className="text-sm text-[#F5EFE6]">
          Drop jewelry photography, GIFs, videos, or GLB/GLTF 3D models here
        </p>
        <p className="text-xs text-[#A69F95] mt-1">or click to browse files</p>
        {progress !== null && (
          <div className="max-w-xs mx-auto mt-4 space-y-1">
            <div className="h-1.5 w-full bg-[#0A0A0C] rounded overflow-hidden">
              <div className="h-full bg-[#C9A96E] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="text-[11px] font-mono text-[#C9A96E]">{progress}% uploaded</div>
          </div>
        )}
      </div>

      {error && <p className="text-xs text-[#E58D8D]">{error}</p>}

      {assets.length === 0 ? (
        <div className="p-8 rounded-lg bg-[#131317] border border-[#F5EFE6]/10 text-xs text-[#A69F95] text-center">
          No uploaded media files yet. Files uploaded above are persisted to disk at <span className="font-mono">server/uploads/</span>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="rounded-lg bg-[#131317] border border-[#F5EFE6]/10 overflow-hidden flex flex-col"
            >
              <div className="h-40 bg-[#0A0A0C] flex items-center justify-center overflow-hidden">
                {asset.kind === 'image' || asset.kind === 'gif' ? (
                  <img src={asset.url} alt={asset.originalName} className="w-full h-full object-cover" />
                ) : asset.kind === 'video' ? (
                  <video src={asset.url} controls className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <div className="font-mono text-xs text-[#C9A96E]">3D MODEL</div>
                    <div className="text-[11px] text-[#A69F95] mt-1">{asset.originalName}</div>
                  </div>
                )}
              </div>
              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-[#F5EFE6] truncate">{asset.originalName}</div>
                  <div className="text-[10px] font-mono text-[#A69F95]">
                    {asset.kind} · {(asset.sizeBytes / 1024).toFixed(1)} KB · {asset.folder}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#F5EFE6]/10">
                  <button
                    type="button"
                    onClick={() => handleCopy(asset)}
                    className="flex items-center gap-1 text-[11px] text-[#C9A96E] hover:text-[#DCC08C]"
                  >
                    {copiedId === asset.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === asset.id ? 'Copied URL' : 'Copy URL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(asset)}
                    className="text-[#A69F95] hover:text-[#E58D8D]"
                    aria-label="Delete asset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Media File"
        description={`Remove "${deleteTarget?.originalName}" from local dev storage?`}
        confirmLabel="Delete File"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
