// Skripten för Varpen 07 och profilerna: F58 git-logg, F61 registerräkning, F62 dokument utan kort, F65 tomma fält, F89 alt-text.
// Kör funktionerna mot små exempel; inget nätverk, inga hemligheter.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const { tomma } = require('../scripts/tomma-falt.cjs');
const { rakna } = require('../scripts/registerrakning.cjs');
const { utanKort } = require('../scripts/dokument-utan-kort.cjs');
const { rad } = require('../scripts/git-logg.cjs');
const team = { people: [
  { id: 'a', name: 'Åsa Öst', sections: [{ items: [{ label: 'Ursprung', text: 'X' }, { label: 'Bor i', text: 'Y' }, { label: 'Utbildning', text: 'Z' }, { label: 'Familj', text: 'F' }, { label: 'Född', text: '1970' }] }] },
  { id: 'b', name: 'Bo Bäck', sections: [{ items: [{ label: 'Ursprung', text: '' }] }] },
  { id: 'v', name: 'Virelai', special: true, sections: [] },
] };
const k = {};
const t = tomma(team, []);
k.tomma_hittar_b = t.length === 1 && t[0].id === 'b' && t[0].saknas.includes('ursprung') && t[0].saknas.includes('alder');
k.tomma_tomt_falt_ar_tomt = t[0].saknas.includes('ursprung');
const r = rakna(team, ['Asa Ost', 'okänd-x'], '');
k.register_rakning = r.register === 2 && r.med === 1 && r.saknas[0].id === 'b' && r.okanda.includes('okand-x');
k.dokument_utan_kort = JSON.stringify(utanKort(['09 Årsringen/Adventsplan.md', 'Retro v48.md'], [{ data: { titel: 'Gör adventsplan klar', syfte: '' } }])) === JSON.stringify(['Retro v48.md']);
k.git_rad_tom = rad([], 'i går') === 'Git: inga commits på main sedan i går.';
k.git_rad = rad([{ hash: 'abc1234', amne: 'Test' }], 'i går').startsWith('Git: 1 commit på main');
const sql = fs.readFileSync('scripts/fragor/alttext.sql', 'utf8');
k.alttext_fraga = /utan_alt/.test(sql) && !/\b(update|insert|delete)\b/i.test(sql.replace(/--.*$/gm, ''));
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
