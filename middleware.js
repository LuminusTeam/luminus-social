// vretasound.com visar Vreta Sound System direkt, utan omdirigering (Mattias 2026-12-23:
// "Kan du göra så att besökare inte skickas vidare, uppdatera vretasound.com").
// Vercel låter filer gå före omskrivningar i vercel.json, och public/index.html är Vreta Collectives startsida.
// Därför skrivs adresserna om här, i Routing Middleware, som körs före filerna. Webbläsaren behåller adressen.
// Samma gäller landningssidorna /band/…, /musiker/… och /skiva/… (2026-12-23). Gäller bara vretasound.com. www.vretasound.com och luminusloom.net omdirigeras som förut i vercel.json.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI

export const config = {
  matcher: ['/', '/en', '/en/', '/mixer', '/mixer/', '/en/mixer', '/en/mixer/', '/patchwerk', '/patchwerk/',
    '/band', '/band/:path*', '/musiker', '/musiker/:path*', '/skiva', '/skiva/:path*',
    '/en/band', '/en/band/:path*', '/en/musiker', '/en/musiker/:path*', '/en/skiva', '/en/skiva/:path*',
    '/lat/:path*', '/en/lat/:path*', '/llms.txt', '/llms-full.txt'],
};

// Landningssidorna för band, musiker och skivor (tools/vss-sidor/bygg.py), t.ex. /band/solvarv och /en/skiva/etern.
// Sångerna på en singel har egna sidor, /lat/<namn> (2026-12-23); de har ingen översikt, så /lat ensamt skrivs inte om.
const LANDNING = /^(\/en)?\/((band|musiker|skiva)(\/[a-z0-9-]+)?|lat\/[a-z0-9-]+)$/;

export const SIDOR = {
  '/': '/vreta-sound-system',
  '/en': '/vreta-sound-system/en',
  '/mixer': '/vreta-sound-system/mixer',
  '/en/mixer': '/vreta-sound-system/en/mixer',
  // Patchwerk, hela redigeraren (Mattias 2026-12-24). Sidan har ingen engelsk tvilling: den är på engelska som Patchwerk självt.
  '/patchwerk': '/vreta-sound-system/patchwerk',
  // vägvisare för språkmodeller och AI-sök (tools/vss-sidor/ai_sok.py, Mattias 2026-12-24)
  '/llms.txt': '/vreta-sound-system/llms.txt',
  '/llms-full.txt': '/vreta-sound-system/llms-full.txt',
};

// Samma svar som rewrite() i @vercel/functions ger, utan beroendet.
export function vart(host, pathname) {
  if ((host || '').split(':')[0].toLowerCase() !== 'vretasound.com') return null;
  const vag = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (SIDOR[vag]) return SIDOR[vag];
  return LANDNING.test(vag) ? '/vreta-sound-system' + vag : null;
}

export default function middleware(request) {
  const url = new URL(request.url);
  const till = vart(request.headers.get('host') || url.host, url.pathname);
  if (!till) return;
  url.pathname = till;
  return new Response(null, { headers: { 'x-middleware-rewrite': url.toString() } });
}
