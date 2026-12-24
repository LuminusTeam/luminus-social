// Gemensamt för /api/chat och /api/decide: Patchwerks AI-assistent och Live DJ på vretasound.com/patchwerk.
// Patchwerk (Anders Bjarby, MIT) talar OpenRouters språk med sin egen server. Här översätts samma frågor till Anthropics
// API, med sajtens befintliga nyckel ANTHROPIC_API_KEY, så att ingen ny nyckel behövs.
// Bara ägaren får använda dem (Mattias 2026-12-24: "Alla, utan AI"): varje anrop måste bära koden i PATCHWERK_KOD.
// Är koden eller nyckeln inte satt hos Vercel svarar funktionerna 503, och redigeraren visar inte AI-knapparna.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { timingSafeEqual, createHash } from 'node:crypto';

const traffar = new Map();
const sha = (s) => createHash('sha256').update(String(s)).digest();

// → null om anropet får gå vidare, annars har svaret redan skickats
export function sparr(req, res, { perMinut }) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return true; }
  const kod = (process.env.PATCHWERK_KOD || '').trim();
  const nyckel = (process.env.ANTHROPIC_API_KEY || '').trim();
  if (kod.length < 12 || !nyckel) { res.status(503).json({ error: 'The assistant is not set up on this site.', status: 401 }); return true; }
  // bara från sajtens egna sidor
  const origin = req.headers.origin || '';
  if (origin) { let vard = ''; try { vard = new URL(origin).host; } catch { /* ogiltig */ } if (vard !== req.headers.host) { res.status(403).json({ error: 'forbidden', status: 403 }); return true; } }
  const given = String(req.headers['x-patchwerk-kod'] || '');
  if (!given || !timingSafeEqual(sha(given), sha(kod))) { res.status(401).json({ error: 'The assistant is for the owner of the site. Enter the owner code to use it.', status: 401 }); return true; }
  const nu = Date.now(), k = req.url.split('?')[0];
  const lista = (traffar.get(k) || []).filter((t) => nu - t < 60000);
  if (lista.length >= perMinut) { res.status(429).json({ error: 'Too many requests, wait a minute.', status: 429 }); return true; }
  lista.push(nu); traffar.set(k, lista);
  return false;
}

export async function anthropic(body, ms) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY.trim(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  const text = await r.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { error: { message: text.slice(0, 300) } }; }
  return { status: r.status, json };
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
export function djFraga(state, questions) {
  const rader = Object.entries(questions ?? {}).map(([namn, q]) => {
    if (q.type === 'score') return `"${namn}" (score): ${q.instructions}\n  Levels, from 0 upward:\n${q.criteria.map((c, i) => `  ${i}. ${c}`).join('\n')}`;
    return `"${namn}" (choice): ${q.instructions}\n  Moves:\n${Object.entries(q.criteria).map(([k, v]) => `  ${k}: ${v}`).join('\n')}`;
  });
  return `The moment:\n${JSON.stringify(state)}\n\nDecide each of these:\n\n${rader.join('\n\n')}`;
}
export const DJ_SYSTEM = `You are the live VJ performing visuals to music. For each question you are given, judge how well each move suits this moment of the music.
Answer with one JSON object and nothing else. Its keys are the question names.
For a "choice" question the value is {"probabilities": {"<move>": p, ...}} with every move listed and the numbers summing to 1.
For a "score" question the value is {"score": s, "probabilities": [p0, p1, ...]} where s is the level that fits (a number from 0 to the last level, decimals allowed) and the list has one number per level, summing to 1.`;
export function djSvar(text, questions) {
  const m = /\{[\s\S]*\}/.exec(text || '');
  if (!m) return null;
  let j;
  try { j = JSON.parse(m[0]); } catch { return null; }
  const ut = {};
  for (const [namn, q] of Object.entries(questions ?? {})) {
    const a = j[namn];
    if (!a || typeof a !== 'object') continue;
    if (q.type === 'score') {
      const score = Number(a.score);
      if (!Number.isFinite(score)) continue;
      ut[namn] = { score: Math.max(0, Math.min(q.criteria.length - 1, score)), probabilities: Array.isArray(a.probabilities) ? q.criteria.map((_, i) => Math.max(0, Number(a.probabilities[i]) || 0)) : [] };
    } else if (a.probabilities && typeof a.probabilities === 'object') {
      ut[namn] = { probabilities: Object.fromEntries(Object.keys(q.criteria).map((k) => [k, Math.max(0, Number(a.probabilities[k]) || 0)])) };
    }
  }
  return Object.keys(ut).length ? ut : null;
}
