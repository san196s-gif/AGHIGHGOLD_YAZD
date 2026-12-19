import { useState } from 'react';
import { ExternalLink, HardDrive, Mail, MessageSquare, Send } from 'lucide-react';
import {
  listChatSpaces,
  listDriveFiles,
  listGmailMessages,
  sendChatMessage,
  sendGmailMessage,
  uploadJsonBriefToDrive,
  type ChatSpaceSummary,
  type DriveFileSummary,
  type GmailMessageSummary,
} from '../../lib/workspaceApi';
import type { Product } from '../../types/jewelry';
import { ConfirmModal } from '../ConfirmModal';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface AdminWorkspaceTabProps {
  workspaceToken: string | null;
  onReconnect: () => void;
  products: Product[];
}

export function AdminWorkspaceTab({
  workspaceToken,
  onReconnect,
  products,
}: AdminWorkspaceTabProps) {
  const [driveFiles, setDriveFiles] = useState<DriveFileSummary[]>([]);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveMsg, setDriveMsg] = useState<string | null>(null);

  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailConfirmOpen, setMailConfirmOpen] = useState(false);
  const [mailMsg, setMailMsg] = useState<string | null>(null);

  const [spaces, setSpaces] = useState<ChatSpaceSummary[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);
  const [selectedSpace, setSelectedSpace] = useState('');
  const [chatText, setChatText] = useState('');
  const [chatConfirmOpen, setChatConfirmOpen] = useState(false);
  const [chatMsg, setChatMsg] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  if (!workspaceToken) {
    return (
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-8 text-center space-y-4">
        <h3 className="font-serif-display text-3xl text-[#F5EFE6]">
          Workspace Session Token Required
        </h3>
        <p className="text-xs text-[#A69F95] max-w-lg mx-auto leading-relaxed">
          For security, Google Drive, Gmail, and Google Chat OAuth access tokens are stored strictly in memory (never in localStorage or sessionStorage). Sign in again to refresh your in-memory Workspace token.
        </p>
        <div className="flex justify-center">
          <GoogleSignInButton onClick={onReconnect} label="Connect Google Workspace" />
        </div>
      </div>
    );
  }

  const handleLoadDrive = async () => {
    setBusy(true);
    setDriveError(null);
    setDriveMsg(null);
    try {
      const files = await listDriveFiles(workspaceToken);
      setDriveFiles(files);
      setDriveMsg(`Loaded ${files.length} Drive files.`);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Drive request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCatalogToDrive = async () => {
    setBusy(true);
    setDriveError(null);
    setDriveMsg(null);
    try {
      const created = await uploadJsonBriefToDrive(
        workspaceToken,
        `aghigh-catalog-snapshot-${new Date().toISOString().slice(0, 10)}.json`,
        {
          exportedAt: new Date().toISOString(),
          productCount: products.length,
          products: products.map((p) => ({ sku: p.sku, name: p.name, stock: p.stock, weightGrams: p.weightGrams })),
        }
      );
      setDriveFiles((prev) => [created, ...prev]);
      setDriveMsg(`Uploaded ${created.name} to Google Drive.`);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Drive upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadGmail = async () => {
    setBusy(true);
    setGmailError(null);
    setMailMsg(null);
    try {
      const list = await listGmailMessages(workspaceToken);
      setEmails(list);
      setMailMsg(`Loaded ${list.length} recent messages.`);
    } catch (err) {
      setGmailError(err instanceof Error ? err.message : 'Gmail request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSendMail = async () => {
    setMailConfirmOpen(false);
    setBusy(true);
    setGmailError(null);
    setMailMsg(null);
    try {
      const sent = await sendGmailMessage(workspaceToken, mailTo.trim(), mailSubject.trim(), mailBody.trim());
      setMailMsg(`Sent message ID: ${sent.id}`);
      setMailTo('');
      setMailSubject('');
      setMailBody('');
    } catch (err) {
      setGmailError(err instanceof Error ? err.message : 'Gmail send failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadChat = async () => {
    setBusy(true);
    setChatError(null);
    setChatMsg(null);
    try {
      const list = await listChatSpaces(workspaceToken);
      setSpaces(list);
      if (list[0] && !selectedSpace) setSelectedSpace(list[0].name);
      setChatMsg(`Loaded ${list.length} Chat spaces.`);
    } catch (err) {
      // Surface verbatim Google Chat API error
      setChatError(err instanceof Error ? err.message : 'Google Chat request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSendChat = async () => {
    setChatConfirmOpen(false);
    if (!selectedSpace || !chatText.trim()) return;
    setBusy(true);
    setChatError(null);
    setChatMsg(null);
    try {
      const res = await sendChatMessage(workspaceToken, selectedSpace, chatText.trim());
      setChatMsg(`Sent Chat message: ${res.name}`);
      setChatText('');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Google Chat send failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Google Drive */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#C9A96E]" />
            <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Google Drive</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleLoadDrive}
              className="px-3.5 py-2 text-xs rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E]"
            >
              List Drive Files
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleExportCatalogToDrive}
              className="px-3.5 py-2 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C]"
            >
              Upload Catalog JSON
            </button>
          </div>
        </div>
        {driveMsg && <p className="text-xs text-[#C9A96E]">{driveMsg}</p>}
        {driveError && <p className="text-xs font-mono text-[#E58D8D] break-words">{driveError}</p>}
        {driveFiles.length > 0 && (
          <div className="divide-y divide-[#F5EFE6]/8 border-t border-[#F5EFE6]/10">
            {driveFiles.map((f) => (
              <div key={f.id} className="py-2.5 flex items-center justify-between text-xs gap-4">
                <div className="min-w-0">
                  <div className="text-[#F5EFE6] truncate">{f.name}</div>
                  <div className="text-[10px] font-mono text-[#A69F95]">{f.mimeType}</div>
                </div>
                {f.webViewLink && (
                  <a
                    href={f.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#C9A96E] hover:text-[#DCC08C] inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Gmail */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#C9A96E]" />
            <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Gmail</h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleLoadGmail}
            className="px-3.5 py-2 text-xs rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E]"
          >
            Load Recent Inbox
          </button>
        </div>
        {mailMsg && <p className="text-xs text-[#C9A96E]">{mailMsg}</p>}
        {gmailError && <p className="text-xs font-mono text-[#E58D8D] break-words">{gmailError}</p>}

        {emails.length > 0 && (
          <div className="divide-y divide-[#F5EFE6]/8 border-t border-b border-[#F5EFE6]/10 max-h-56 overflow-y-auto">
            {emails.map((em) => (
              <div key={em.id} className="py-2.5 text-xs space-y-0.5">
                <div className="flex justify-between gap-4">
                  <span className="text-[#F5EFE6] font-medium truncate">{em.subject}</span>
                  <span className="text-[10px] font-mono text-[#A69F95] shrink-0">{em.date.slice(0, 16)}</span>
                </div>
                <div className="text-[11px] text-[#A69F95] truncate">{em.from}</div>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="email"
              placeholder="Recipient email"
              value={mailTo}
              onChange={(e) => setMailTo(e.target.value)}
              className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
            />
            <input
              type="text"
              placeholder="Subject"
              value={mailSubject}
              onChange={(e) => setMailSubject(e.target.value)}
              className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Message body..."
            value={mailBody}
            onChange={(e) => setMailBody(e.target.value)}
            className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
          />
          <button
            type="button"
            disabled={busy || !mailTo.trim() || !mailSubject.trim() || !mailBody.trim()}
            onClick={() => setMailConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Email (Confirm First)</span>
          </button>
        </div>
      </div>

      {/* Google Chat */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#C9A96E]" />
            <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Google Chat</h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleLoadChat}
            className="px-3.5 py-2 text-xs rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E]"
          >
            List Chat Spaces
          </button>
        </div>
        <p className="text-[11px] text-[#A69F95] leading-relaxed">
          Prerequisite: Google Chat API requires a Business/Enterprise Google Workspace account and manual Chat App configuration in Google Cloud Console:{' '}
          <a
            href="https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=gen-lang-client-0879744376"
            target="_blank"
            rel="noreferrer"
            className="text-[#C9A96E] underline"
          >
            Open Chat API Configuration
          </a>
        </p>
        {chatMsg && <p className="text-xs text-[#C9A96E]">{chatMsg}</p>}
        {chatError && <p className="text-xs font-mono text-[#E58D8D] break-words">{chatError}</p>}

        {spaces.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-[#F5EFE6]/10">
            <select
              value={selectedSpace}
              onChange={(e) => setSelectedSpace(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
            >
              {spaces.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.displayName || s.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Message to send to space..."
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                className="flex-1 bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
              />
              <button
                type="button"
                disabled={busy || !chatText.trim()}
                onClick={() => setChatConfirmOpen(true)}
                className="px-4 py-2 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={mailConfirmOpen}
        title="Confirm Sending Email"
        description={`Send this real email via your Google account?\n\nTo: ${mailTo}\nSubject: ${mailSubject}\n\n${mailBody}`}
        confirmLabel="Send Gmail Message"
        onConfirm={handleConfirmSendMail}
        onCancel={() => setMailConfirmOpen(false)}
      />

      <ConfirmModal
        open={chatConfirmOpen}
        title="Confirm Chat Message"
        description={`Post this message to Google Chat space "${selectedSpace}"?\n\n${chatText}`}
        confirmLabel="Send Chat Message"
        onConfirm={handleConfirmSendChat}
        onCancel={() => setChatConfirmOpen(false)}
      />
    </div>
  );
}
