// Gemensamt för /api/chat och /api/decide: Patchwerks AI-assistent och Live DJ på vretasound.com/patchwerk.
// Patchwerk (Anders Bjarby, MIT) talar OpenRouters språk med sin egen server. Här översätts samma frågor till Anthropics
// API, med sajtens befintliga nyckel ANTHROPIC_API_KEY, så att ingen ny nyckel behövs.
// Bara ägaren får använda dem (Mattias 2026-12-24: "Alla, utan AI"): varje anrop måste bära koden i PATCHWERK_KOD.
// Är koden eller nyckeln inte satt hos Vercel svarar funktionerna 503. Redigeraren visar AI-knapparna bara i en webbläsare
// där ägaren har sparat koden; det är servern här som avgör, knapparna är bara en bekvämlighet.
// Skyddet är kodens längd och slump (minst 24 tecken, slumpad). Spärrarna nedan ligger i minnet hos varje instans av
// funktionen och nollställs när den startar om: de bromsar gissningar och en skenande klient, men är inget kostnadstak.
// Kostnadstaket sätts hos Anthropic: ge Patchwerk en egen nyckel (PATCHWERK_ANTHROPIC_KEY) i en arbetsyta med månadsgräns.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { timingSafeEqual, createHash } from 'node:crypto';

const traffar = new Map(), fel = new Map();
const sha = (s) => createHash('sha256').update(String(s)).digest();
export const KOD_MINST = 24;
export const nyckel = () => (process.env.PATCHWERK_ANTHROPIC_KEY || process.env.ANTHROPIC_API_KEY || '').trim();
const FEL_PER_ADRESS = 5, FEL_TOTALT = 40, FEL_FONSTER = 10 * 60000;
const inom = (lista, nu, ms) => (lista || []).filter((t) => nu - t < ms);

// → null om anropet får gå vidare, annars har svaret redan skickats
export function sparr(req, res, { perMinut }) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return true; }
  const kod = (process.env.PATCHWERK_KOD || '').trim();
  if (kod.length < KOD_MINST || !nyckel()) { res.status(503).json({ error: 'The assistant is not set up on this site.', status: 401 }); return true; }
  // bara från sajtens egna sidor
  const origin = req.headers.origin || '';
  if (origin) { let vard = ''; try { vard = new URL(origin).host; } catch { /* ogiltig */ } if (vard !== req.headers.host) { res.status(403).json({ error: 'forbidden', status: 403 }); return true; } }
  const given = String(req.headers['x-patchwerk-kod'] || '');
  const nu = Date.now(), k = req.url.split('?')[0];
  /* fel kod räknas före jämförelsen, per nätadress och sammanlagt: den som gissar får vänta */
  const adress = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'okand';
  const mina = inom(fel.get(adress), nu, FEL_FONSTER), alla = inom(fel.get('*'), nu, FEL_FONSTER);
  const for_manga = () => { res.status(429).json({ error: 'Too many wrong codes. Wait ten minutes.', status: 429 }); return true; };
  if (mina.length >= FEL_PER_ADRESS) return for_manga();
  if (!given || !timingSafeEqual(sha(given), sha(kod))) {
    /* det sammanlagda taket bromsar den som byter nätadress, men stänger aldrig ute rätt kod: annars kunde vem som helst låsa ägaren ute */
    if (alla.length >= FEL_TOTALT) return for_manga();
    mina.push(nu); alla.push(nu); fel.set(adress, mina); fel.set('*', alla);
    if (fel.size > 5000) for (const a of fel.keys()) { if (a !== '*' && !inom(fel.get(a), nu, FEL_FONSTER).length) fel.delete(a); }
    res.status(401).json({ error: 'The assistant is for the owner of the site. Enter the owner code to use it.', status: 401 }); return true;
  }
  const lista = (traffar.get(k) || []).filter((t) => nu - t < 60000);
  if (lista.length >= perMinut) { res.status(429).json({ error: 'Too many requests, wait a minute.', status: 429 }); return true; }
  lista.push(nu); traffar.set(k, lista);
  return false;
}

export async function anthropic(body, ms) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': nyckel(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  const text = await r.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { error: { message: text.slice(0, 300) } }; }
  /* slut på kredit kommer som 400 från Anthropic; Patchwerks DJ slutar försöka först vid 401, 402 eller 403 */
  const slut = r.status === 400 && /credit balance|billing/i.test(json.error?.message || '');
  return { status: slut ? 402 : r.status, json };
}

// ── OpenAI-formen (som Patchwerks klient skickar) → Anthropics ──
function block(del) {
  if (typeof del === 'string') return { type: 'text', text: del };
  if (del?.type === 'text') return { type: 'text', text: String(del.text ?? '') };
  if (del?.type === 'image_url') {
    const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/s.exec(del.image_url?.url || '');
    return m ? { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } } : { type: 'text', text: '[an image that could not be read]' };
  }
  return { type: 'text', text: '' };
}
export function tillAnthropic(messages) {
  const ut = [];
  const lagg = (role, blocks) => {
    const rena = blocks.filter((b) => b.type !== 'text' || b.text.trim());
    if (!rena.length) return;
    const sist = ut[ut.length - 1];
    if (sist && sist.role === role) sist.content.push(...rena); else ut.push({ role, content: rena });
  };
  for (const m of Array.isArray(messages) ? messages : []) {
    if (m.role === 'tool') lagg('user', [{ type: 'tool_result', tool_use_id: String(m.tool_call_id), content: String(m.content ?? '') || '(empty)' }]);
    else if (m.role === 'assistant') {
      const b = (Array.isArray(m.content) ? m.content : [m.content ?? '']).map(block);
      for (const c of m.tool_calls ?? []) {
        let input = {};
        try { input = JSON.parse(c.function?.arguments || '{}'); } catch { /* ogiltiga argument: tomt */ }
        b.push({ type: 'tool_use', id: String(c.id), name: String(c.function?.name), input: input && typeof input === 'object' ? input : {} });
      }
      lagg('assistant', b);
    } else if (m.role === 'user') lagg('user', (Array.isArray(m.content) ? m.content : [m.content ?? '']).map(block));
  }
  // verktygssvaren måste stå först i sitt meddelande
  for (const m of ut) if (m.role === 'user') m.content.sort((a, b) => (b.type === 'tool_result') - (a.type === 'tool_result'));
  // varje verktygsanrop måste ha ett svar i nästa meddelande, annars avvisas hela samtalet: ett som saknas fylls i
  for (let i = 0; i < ut.length; i++) {
    if (ut[i].role !== 'assistant') continue;
    const anrop = ut[i].content.filter((b) => b.type === 'tool_use').map((b) => b.id);
    if (!anrop.length) continue;
    if (!ut[i + 1] || ut[i + 1].role !== 'user') ut.splice(i + 1, 0, { role: 'user', content: [] });
    const svarat = new Set(ut[i + 1].content.filter((b) => b.type === 'tool_result').map((b) => b.tool_use_id));
    const saknas = anrop.filter((id) => !svarat.has(id)).map((id) => ({ type: 'tool_result', tool_use_id: id, content: '(interrupted before this tool ran)' }));
    ut[i + 1].content.unshift(...saknas);
  }
  // och ett svar utan anrop (historiken är kapad) blir vanlig text
  for (let i = 0; i < ut.length; i++) {
    if (ut[i].role !== 'user') continue;
    const anrop = new Set(i > 0 ? ut[i - 1].content.filter((b) => b.type === 'tool_use').map((b) => b.id) : []);
    ut[i].content = ut[i].content.map((b) => (b.type === 'tool_result' && !anrop.has(b.tool_use_id) ? { type: 'text', text: String(b.content) } : b));
  }
  return ut;
}
export const verktyg = (tools) => (tools ?? []).map((t) => ({ name: t.function.name, description: t.function.description, input_schema: t.function.parameters }));

// Anthropics svar → det Patchwerks klient väntar sig av /api/chat
export function franAnthropic(json) {
  const text = (json.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  const tool_calls = (json.content ?? []).filter((b) => b.type === 'tool_use').map((b) => ({ id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input ?? {}) } }));
  const finish = json.stop_reason === 'tool_use' ? 'tool_calls' : json.stop_reason === 'max_tokens' ? 'length' : 'stop';
  return { message: { role: 'assistant', content: text, ...(tool_calls.length ? { tool_calls } : {}) }, finish, usage: json.usage, model: json.model };
}

// ── Live DJ: frågorna (choose.js) och svaret i den form pickMove läser ──
// Svaret har ungefär en takt på sig, så modellen svarar kort: ett drag per fråga (och gärna ett andrahandsval), eller en nivå.
// Oddsen som pickMove vill ha räknas ut här av det korta svaret.
export function djFraga(state, questions) {
  const rader = Object.entries(questions ?? {}).map(([namn, q]) => {
    if (q.type === 'score') return `"${namn}" (level): ${q.instructions}\n  Levels, from 0 upward:\n${q.criteria.map((c, i) => `  ${i}. ${c}`).join('\n')}`;
    return `"${namn}" (move): ${q.instructions}\n  Moves:\n${Object.entries(q.criteria).map(([k, v]) => `  ${k}: ${v}`).join('\n')}`;
  });
  return `The moment:\n${JSON.stringify(state)}\n\nDecide each of these:\n\n${rader.join('\n\n')}`;
}
export const DJ_SYSTEM = `You are the live VJ performing visuals to music. For each question, pick what suits this moment of the music.
Answer with one compact JSON object and nothing else. Its keys are the question names.
For a "move" question the value is a list with the name of the best move first and, if another would also do, a second one: ["best"] or ["best", "also"].
For a "level" question the value is one number: the level that fits, from 0 to the last level, decimals allowed.`;
export function djSvar(text, questions) {
  const m = /\{[\s\S]*\}/.exec(text || '');
  if (!m) return null;
  let j;
  try { j = JSON.parse(m[0]); } catch { return null; }
  const ut = {};
  for (const [namn, q] of Object.entries(questions ?? {})) {
    let a = j[namn];
    if (a === undefined || a === null) continue;
    if (q.type === 'score') {
      const n = q.criteria.length;
      const score = Number(typeof a === 'object' ? a.score : a);
      if (!Number.isFinite(score)) continue;
      const s = Math.max(0, Math.min(n - 1, score));
      const vikt = q.criteria.map((_, i) => Math.exp(-((i - s) ** 2) / 0.5)), sum = vikt.reduce((x, y) => x + y, 0);
      ut[namn] = { score: s, probabilities: vikt.map((v) => +(v / sum).toFixed(3)) };
    } else {
      const namnen = Object.keys(q.criteria);
      if (a && typeof a === 'object' && !Array.isArray(a) && a.probabilities && typeof a.probabilities === 'object') {   // den långa formen duger också
        ut[namn] = { probabilities: Object.fromEntries(namnen.map((k) => [k, Math.max(0, Number(a.probabilities[k]) || 0)])) };
        continue;
      }
      const val = (Array.isArray(a) ? a : [a]).map(String).filter((k) => namnen.includes(k));
      if (!val.length) continue;
      const rest = namnen.length - Math.min(2, val.length);
      const forst = val.length > 1 ? 0.6 : 0.75, andra = val.length > 1 ? 0.25 : 0, kvar = rest ? (1 - forst - andra) / rest : 0;
      ut[namn] = { probabilities: Object.fromEntries(namnen.map((k) => [k, +(k === val[0] ? forst + (rest ? 0 : 1 - forst - andra) : k === val[1] ? andra : kvar).toFixed(3)])) };
    }
  }
  return Object.keys(ut).length ? ut : null;
}
