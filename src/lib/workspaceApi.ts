// Real Google Workspace API wrappers using the in-memory OAuth access token from Firebase Auth.

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

export interface ChatSpaceSummary {
  name: string;
  displayName?: string;
  spaceType?: string;
}

export async function listDriveFiles(accessToken: string, queryText = ''): Promise<DriveFileSummary[]> {
  const q = queryText.trim()
    ? `trashed = false and name contains '${queryText.replace(/'/g, "\\'")}'`
    : 'trashed = false';
  const params = new URLSearchParams({
    pageSize: '20',
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
    q,
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive API ${res.status}: ${errText}`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return data.files ?? [];
}

export async function uploadJsonBriefToDrive(
  accessToken: string,
  filename: string,
  content: Record<string, unknown>
): Promise<DriveFileSummary> {
  const boundary = 'aghigh_drive_boundary_v1';
  const metadata = JSON.stringify({ name: filename, mimeType: 'application/json' });
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(content, null, 2)}\r\n` +
    `--${boundary}--`;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!res.ok) {
    throw new Error(`Google Drive upload ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as DriveFileSummary;
}

export async function listGmailMessages(accessToken: string): Promise<GmailMessageSummary[]> {
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Gmail API ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { messages?: { id: string; threadId: string }[] };
  const list = data.messages ?? [];
  if (list.length === 0) return [];

  const details = await Promise.all(
    list.slice(0, 8).map(async (m) => {
      const r = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!r.ok) return null;
      const d = (await r.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: { name: string; value: string }[] };
      };
      const hdr = (name: string) =>
        d.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';
      return {
        id: d.id,
        threadId: d.threadId,
        subject: hdr('Subject') || '(No subject)',
        from: hdr('From') || 'Unknown sender',
        date: hdr('Date'),
        snippet: d.snippet ?? '',
      } as GmailMessageSummary;
    })
  );
  return details.filter((item): item is GmailMessageSummary => item !== null);
}

export async function sendGmailMessage(
  accessToken: string,
  to: string,
  subject: string,
  bodyText: string
): Promise<{ id: string }> {
  const rfc822 = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    bodyText,
  ].join('\r\n');
  const raw = btoa(unescape(encodeURIComponent(rfc822)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) {
    throw new Error(`Gmail send ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as { id: string };
}

export async function listChatSpaces(accessToken: string): Promise<ChatSpaceSummary[]> {
  const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=15', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Chat API ${res.status}: ${errText}`);
  }
  const data = (await res.json()) as { spaces?: ChatSpaceSummary[] };
  return data.spaces ?? [];
}

export async function sendChatMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<{ name: string }> {
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    throw new Error(`Google Chat send ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as { name: string };
}
