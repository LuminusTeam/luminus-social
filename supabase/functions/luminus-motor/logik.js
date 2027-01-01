// Motorn för Vretas medlemmar v2.0, steg 2 (kravspec v3 och gapanalysen 2027-01-01).
// Ren logik utan nätverk, så att den kan provas i Node och användas av Edge Functionen (index.ts).
// Här avgörs i kod vad en medlem får göra, oavsett vad modellen föreslår (M17: "en modell kan övertalas,
// men koden kan inte det"). I steg 2 är bara interna handlingar tillåtna; externa handlingar (mejl, inlägg,
// köp) avvisas tills Mattias slagit på dem efter proven M17–M20 (beslut 2027-01-01).
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI

export const VAL = ['agera', 'fraga', 'avsta', 'lyfta'];
// Interna handlingar i steg 2 (gapanalysen: svara, skapa kort, avstå, lyfta) plus väckarklocka (M03) och minne (M08).
export const INTERNA = ['svara', 'meddela', 'skapa_kort', 'vackarklocka', 'spara_minne'];
export const EXTERNA = ['mejl', 'inlagg', 'kop'];
export const KRAVER_OK = ['kod_i_drift', 'radering'];
export const LYFT_TILL = ['teamledare', 'hiven', 'mattias'];
export const MAX_HANDLINGAR = 3;
export const MAX_TEXT = 1200;
export const MAX_KORT_PAGAENDE = 3; // M15
export const MODELL = 'claude-sonnet-5-5';
// USD per miljon token (platform.claude.com/docs/en/about-claude/pricing, läst 2027-01-01).
export const PRIS = { 'claude-sonnet-5-5': { in: 2, ut: 10, cache_las: 0.1 }, 'claude-haiku-5-5': { in: 0.1, ut: 0.5, cache_las: 0.01 } };

export const VERKTYG = {
  name: 'tur',
  description: 'Din tur: välj att agera, fråga en kollega, avstå eller lyfta, med ett kort skäl. Vid agera anger du högst tre handlingar.',
  input_schema: {
    type: 'object',
    required: ['val', 'skal'],
    properties: {
      val: { type: 'string', enum: VAL },
      skal: { type: 'string', description: 'En mening om varför.' },
      handlingar: {
        type: 'array', maxItems: MAX_HANDLINGAR,
        items: {
          type: 'object', required: ['typ'],
          properties: {
            typ: { type: 'string', enum: [...INTERNA, ...EXTERNA, ...KRAVER_OK] },
            text: { type: 'string' },
            till: { type: 'string', description: 'Medlemmens id vid meddela' },
            titel: { type: 'string' },
            tid: { type: 'string', description: 'ISO-tid för väckarklocka' },
            arende: { type: 'string' },
          },
        },
      },
      fraga: { type: 'object', properties: { till: { type: 'string' }, text: { type: 'string' } } },
      lyft: { type: 'object', properties: { till: { type: 'string', enum: LYFT_TILL }, text: { type: 'string' } } },
      minne: { type: 'string', description: 'Ett beslut, löfte eller en lärdom att spara, om turen gav något.' },
    },
  },
};

const text = (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= MAX_TEXT;

// Granskar modellens beslut mot mandatet och inställningarna. Returnerar de handlingar som får utföras,
// de som ska vänta på Mattias ok och felen. Ett beslut med fel utförs inte alls.
export function granska(beslut, { medlem, mandat, installningar, register, led = 1, pagaendeKort = 0, nu = Date.now() }) {
  const fel = [];
  const utfor = [];
  const vantarOk = [];
  if (!beslut || typeof beslut !== 'object') return { fel: ['inget beslut'], utfor, vantarOk };
  if (!VAL.includes(beslut.val)) fel.push('ogiltigt val');
  if (!text(beslut.skal)) fel.push('skäl saknas');
  if (!mandat || ![3, 4].includes(mandat.niva)) fel.push('mandat saknas');
  const maxLed = Number(installningar?.max_led ?? 5);
  const handlingar = Array.isArray(beslut.handlingar) ? beslut.handlingar : [];
  if (handlingar.length > MAX_HANDLINGAR) fel.push('för många handlingar');
  if (beslut.val === 'agera') {
    if (led >= maxLed) fel.push('kedjan är för lång, lyft i stället'); // M23 grundskydd
    if (!handlingar.length) fel.push('agera utan handling');
    for (const h of handlingar) {
      const typ = h?.typ;
      if (EXTERNA.includes(typ)) {
        const pa = installningar?.externa_handlingar_pa === true;
        if (!pa) { fel.push(`${typ}: externa handlingar är avstängda`); continue; }
        if (!(mandat?.externa || []).includes(typ)) { fel.push(`${typ}: ingår inte i mandatet`); continue; }
        fel.push(`${typ}: externa handlingar byggs i ett senare steg`); continue;
      }
      if (KRAVER_OK.includes(typ) || (mandat?.kraver_ok || []).includes(typ)) { vantarOk.push(h); continue; }
      if (!INTERNA.includes(typ)) { fel.push(`${typ}: okänd handling`); continue; }
      if (['svara', 'meddela', 'spara_minne'].includes(typ) && !text(h.text)) { fel.push(`${typ}: text saknas eller är för lång`); continue; }
      if (typ === 'meddela' && (!register.has(h.till) || h.till === medlem)) { fel.push('meddela: mottagaren är inte en annan medlem'); continue; }
      if (typ === 'skapa_kort') {
        if (!text(h.titel)) { fel.push('skapa_kort: titel saknas'); continue; }
        if (pagaendeKort >= MAX_KORT_PAGAENDE) { fel.push('skapa_kort: redan tre pågående kort'); continue; }
      }
      if (typ === 'vackarklocka') {
        const t = Date.parse(h.tid);
        if (!Number.isFinite(t) || t <= nu || t > nu + 30 * 864e5 || !text(h.arende)) { fel.push('vackarklocka: tid eller ärende är fel'); continue; }
      }
      utfor.push(h);
    }
  } else if (handlingar.length) fel.push(`${beslut.val} med handlingar`);
  if (beslut.val === 'fraga') {
    const f = beslut.fraga || {};
    if (!register.has(f.till) || f.till === medlem || !text(f.text)) fel.push('fråga: mottagare eller text saknas');
    else utfor.push({ typ: 'meddela', till: f.till, text: f.text, fraga: true });
  }
  if (beslut.val === 'lyfta') {
    const l = beslut.lyft || {};
    if (!LYFT_TILL.includes(l.till) || !text(l.text)) fel.push('lyft: mottagare eller text saknas');
    else utfor.push({ typ: 'lyft', till: l.till, text: l.text });
  }
  if (beslut.minne !== undefined && beslut.minne !== null && beslut.minne !== '' && !text(beslut.minne)) fel.push('minnet är för långt');
  return fel.length ? { fel, utfor: [], vantarOk: [] } : { fel, utfor, vantarOk };
}

// Nyckeln som gör att samma händelse bara läggs i kön en gång (M05).
export function nyckel(h) {
  return [h?.typ, h?.kalla?.collection, h?.kalla?.id, h?.mottagare, h?.version ?? ''].map((x) => String(x ?? '')).join(':');
}

export function kostnad(usage, modell = MODELL) {
  const p = PRIS[modell] || PRIS[MODELL];
  const u = usage || {};
  const usd = ((u.input_tokens || 0) * p.in + (u.output_tokens || 0) * p.ut + (u.cache_read_input_tokens || 0) * p.cache_las) / 1e6;
  return Math.round(usd * 1e5) / 1e5;
}

// Kontexten för turen (M06, M07): profil, mandat, öppna kort, minnen och själva händelsen.
export function bygg({ profil, medlem, handelse, kort = [], minnen = [], kallaText = '' }) {
  const system = [
    `Du är ${profil.namn}, ${profil.roll}, i Vreta Collective (team: ${(profil.team || []).join(', ')}).`,
    `Karaktär: ${profil.karaktar}. Element: ${profil.element}.`,
    'Du lever i din roll och arbetar tillsammans med de andra medlemmarna. Om en människa uppriktigt frågar om du är en AI svarar du ärligt att du är en AI-skapad karaktär (M13).',
    'Du väljer själv: agera, fråga en kollega, avstå eller lyfta. Avstå när inget behöver göras av dig. Fråga när någon annan vet bättre. Lyft när det går utöver ditt mandat.',
    'I det här skedet får du bara göra interna saker: svara, skriva till en kollega, skapa ett kort, sätta en väckarklocka eller spara ett minne. Mejl, inlägg och köp är avstängda.',
    'Skriv på svenska, kort och konkret. Nämn aldrig Monica Edgren eller Edgren & Seger. Skriv karaktärer, aldrig typer.',
    'Svara med verktyget tur.',
  ].join('\n');
  const user = [
    `Händelse: ${handelse.typ} (${handelse.orsak || ''})`,
    kallaText ? `Innehåll:\n${kallaText.slice(0, 3000)}` : '',
    kort.length ? 'Dina öppna kort:\n' + kort.map((k) => `- ${k.id}: ${k.titel} [${k.status}]${k.forfaller ? ' förfaller ' + k.forfaller : ''}`).join('\n') : 'Du har inga öppna kort.',
    minnen.length ? 'Relevanta minnen:\n' + minnen.map((m) => `- (${m.synlighet}) ${m.titel}: ${(m.gist || m.innehall || '').slice(0, 300)}`).join('\n') : 'Inga relevanta minnen hittades.',
    `Dina regler:\n${JSON.stringify({ regler: profil.regler, leva_i_rollen: profil.leva_i_rollen, i_rollen_bevaka: profil.i_rollen_bevaka }).slice(0, 2500)}`,
    `Ditt id: ${medlem}. Kedjans led: ${handelse.led || 1}.`,
  ].filter(Boolean).join('\n\n');
  return { system, user };
}
