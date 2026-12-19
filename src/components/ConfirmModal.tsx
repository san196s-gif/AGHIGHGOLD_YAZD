import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md bg-[#131317] border border-[#F5EFE6]/15 rounded-lg p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {destructive && <AlertTriangle className="w-5 h-5 text-[#E58D8D] shrink-0" />}
            <h3 className="font-serif-display text-2xl text-[#F5EFE6]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close"
            className="text-[#A69F95] hover:text-[#F5EFE6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#A69F95] leading-relaxed whitespace-pre-wrap break-words">
          {description}
        </p>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F5EFE6]/10">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 text-xs rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#F5EFE6]/40 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors disabled:opacity-50 ${
              destructive
                ? 'bg-[#9E2A2B] text-[#F5EFE6] hover:bg-[#B83233]'
                : 'bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C]'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
