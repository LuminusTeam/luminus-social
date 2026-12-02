#!/usr/bin/env node
// F62 Nya projektdokument utan kort (k-175).
// Varpen 07 börjar med projektdokumenten sedan förra avstämningen och markerar de som inte nämns på något kanbankort.
// Indata: (1) dokumentlista, ett dokumentnamn per rad (från projektets dokumentlista), (2) kanban som JSON
//   (en lista med kort, t.ex. ur "select data from docs where collection='kanban'").
// Ett dokument räknas som nämnt om dess namn utan filändelse står i något korts titel, syfte, källa eller logg.
// Användning: node scripts/dokument-utan-kort.cjs <dokumentlista.txt> <kanban.json> [--json]
// Läser bara filerna, inget nätverk, inga ändringar. Utgångskod 0 alla nämns, 1 något saknar kort, 2 fel i anropet.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');

const ren = (s) => String(s).toLowerCase().replace(/\.(md|txt|pdf|docx|html)$/, '').replace(/["“”'’]/g, '').replace(/\s+/g, ' ').trim();

function utanKort(dokument, kort) {
  const text = kort.map((k) => { const d = k.data || k; return ren([d.titel, d.syfte, d.kalla, JSON.stringify(d.logg || [])].join(' ')); }).join(' \n ');
  return dokument.map((s) => s.trim()).filter(Boolean).filter((dok) => {
    const namn = ren(dok.split('/').pop());
    return namn && !text.includes(namn);
  });
}

if (require.main === module) {
  const [lista, kanban] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!lista || !kanban) { console.error('Ange dokumentlista och kanban-JSON.'); process.exit(2); }
  const ut = utanKort(fs.readFileSync(lista, 'utf8').split(/\r?\n/), JSON.parse(fs.readFileSync(kanban, 'utf8')));
  if (process.argv.includes('--json')) console.log(JSON.stringify(ut));
  else { for (const d of ut) console.log('utan kort: ' + d); console.log(ut.length ? `${ut.length} dokument nämns inte på något kort.` : 'Alla dokument nämns på minst ett kort.'); }
  process.exit(ut.length ? 1 : 0);
}
module.exports = { utanKort };
