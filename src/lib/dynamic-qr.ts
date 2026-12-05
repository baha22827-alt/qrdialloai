export const QR_ORIGIN = 'https://qrdialloai.lovable.app';

export function normalizeDestination(value: string) {
  const text = value.trim();
  if (!text || text.length > 2048 || /\s/.test(text)) throw new Error('Entrez un lien web valide.');
  const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
    throw new Error('Entrez un lien http ou https valide.');
  }
  return url.href;
}

export function dynamicQrUrl(slug: string, token: string) {
  return `${QR_ORIGIN}/api/public/q/${encodeURIComponent(slug)}?k=${encodeURIComponent(token)}`;
}