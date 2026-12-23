// vretasound.com visar Vreta Sound System direkt, utan omdirigering (Mattias 2026-12-23:
// "Kan du göra så att besökare inte skickas vidare, uppdatera vretasound.com").
// Vercel låter filer gå före omskrivningar i vercel.json, och public/index.html är Vreta Collectives startsida.
// Därför skrivs adresserna om här, i Routing Middleware, som körs före filerna. Webbläsaren behåller adressen.
// Gäller bara vretasound.com. www.vretasound.com och luminusloom.net omdirigeras som förut i vercel.json.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI

export const config = { matcher: ['/', '/en', '/en/', '/mixer', '/mixer/', '/en/mixer', '/en/mixer/'] };

export const SIDOR = {
  '/': '/vreta-sound-system',
  '/en': '/vreta-sound-system/en',
  '/mixer': '/vreta-sound-system/mixer',
  '/en/mixer': '/vreta-sound-system/en/mixer',
};

// Samma svar som rewrite() i @vercel/functions ger, utan beroendet.
export function vart(host, pathname) {
  const h = (host || '').split(':')[0].toLowerCase();
  if (h !== 'vretasound.com' && !h.endsWith('-git-vretasound-utan-omdirigering-mattias-seger.vercel.app')) return null; // TILLFÄLLIGT PROV
  const vag = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return SIDOR[vag] || null;
}

export default function middleware(request) {
  const url = new URL(request.url);
  const till = vart(request.headers.get('host') || url.host, url.pathname);
  if (!till) return;
  url.pathname = till;
  return new Response(null, { headers: { 'x-middleware-rewrite': url.toString() } });
}
