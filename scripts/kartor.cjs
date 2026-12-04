// Bygger public/data/kartor.json: tre egna kartor (närområdet, Norden, världen) och var orterna ligger på dem.
// Kartorna ritas av sajten själv; inget hämtas från någon karttjänst när sidan visas.
// Kräver (inte i repot): npm i d3-geo topojson-client world-atlas@2 i en mapp som anges med GEO_DIR.
// Kartdata: Natural Earth via world-atlas (fri att använda). AI-skapat (B-051).
// Direction, Ideas, text and design by MS, editing and generation by AI
const path = require('path'), fs = require('fs');
const dir = process.env.GEO_DIR || '/tmp/geo';
const req = m => require(path.join(dir, 'node_modules', m));
const d3 = req('d3-geo'), topo = req('topojson-client');
const land = s => topo.feature(require(path.join(dir, 'node_modules/world-atlas/land-' + s + '.json')), 'land');
const ORTER = {
  'Vreta':[17.55,59.85],'Uppsala':[17.64,59.86],'Enköping':[17.08,59.64],'Västerås':[16.55,59.61],'Sala':[16.61,59.92],'Gävle':[17.14,60.67],
  'Stockholm':[18.07,59.33],'Östhammar':[18.37,60.26],'Öregrund':[18.44,60.34],'Björklinge':[17.55,60.03],'Roslagen':[18.70,59.76],'Norrtälje':[18.70,59.76],
  'Alunda':[18.08,60.06],'Tierp':[17.52,60.35],'Strängnäs':[17.03,59.38],'Mariefred':[17.22,59.26],'Fjällnora':[17.84,59.86],'Sigtuna':[17.72,59.62],'Knivsta':[17.79,59.73],
  'Stockholms skärgård':[18.85,59.42],'Vättern':[14.55,58.35],'Höga kusten':[18.35,62.95],'Dalarna':[15.0,60.65],'Falun':[15.63,60.61],'Mora':[14.54,61.0],'Bohuslän':[11.6,58.4],
  'Gotland':[18.5,57.5],'Visby':[18.29,57.64],'Dalslands kanal':[12.4,58.95],'Dalsland':[12.3,58.85],'Norrlandskusten':[17.6,62.1],'Sarek':[17.7,67.3],'Fryken':[13.2,59.9],
  'Skåne':[13.4,55.8],'Malmö':[13.0,55.6],'Åre':[13.08,63.4],'Jämtlandsfjällen':[12.5,63.2],'Kebnekaise':[18.55,67.9],'Kiruna':[20.23,67.86],'Sälen':[13.26,61.16],
  'Öland':[16.6,56.7],'Östersund':[14.64,63.18],'Småland':[15.0,57.0],'Karlskrona':[15.59,56.16],'Skellefteå':[20.95,64.75],'Kalmar':[16.36,56.66],'Luleå':[22.15,65.58],
  'Hudiksvall':[17.1,61.73],'Karlstad':[13.5,59.38],'Borås':[12.94,57.72],'Jönköping':[14.16,57.78],'Göteborg':[11.97,57.71],'Umeå':[20.26,63.83],'Örebro':[15.21,59.27],
  'Norrköping':[16.18,58.59],'Linköping':[15.62,58.41],'Wien':[16.37,48.21],'Berlin':[13.40,52.52],'Paris':[2.35,48.86],'Köpenhamn':[12.57,55.68],'Amsterdam':[4.90,52.37],
  'London':[-0.13,51.51],'Prag':[14.42,50.08],'Joensuu':[29.76,62.6],'Bergensbanan':[7.6,60.6],'Bergen':[5.32,60.39],'Oslo':[10.75,59.91],'Alperna':[10.0,46.8],
  'Skottland':[-4.2,56.8],'Bretagne':[-3.0,48.2],'Kanarieöarna':[-15.5,28.2],'Thessaloniki':[22.94,40.64],'Kreta':[24.8,35.24],'Mallorca':[2.9,39.6],
  'Vila Nova de Gaia':[-8.61,41.13],'Porto':[-8.61,41.15],'Bremen':[8.81,53.08],'Moseldalen':[7.0,49.9],'Cypern':[33.2,35.0],'Algarve':[-8.2,37.1],'Bornholm':[14.9,55.1],
  'Gdańsk':[18.65,54.35],'Helsingfors':[24.94,60.17],'Mariehamn':[19.94,60.1],'Åland':[19.94,60.2],'Reykjavik':[-21.9,64.15],'Akureyri':[-18.09,65.68],'Rom':[12.5,41.9],
  'Barcelona':[2.17,41.39],'Lissabon':[-9.14,38.72],'Tallinn':[24.75,59.44],'Riga':[24.1,56.95],'Pune':[73.86,18.52],'Norge':[9.5,61.3],'Rhodos':[28.0,36.25],'Euboia':[23.75,38.55],'Värmland':[13.3,59.85],'Cinque Terre':[9.7,44.13],'Hallandsåsen':[12.95,56.4],'Märsta':[17.86,59.62],'Bålsta':[17.53,59.57],'Grekland':[22.0,39.2],'Italien':[12.5,42.9],'Spanien':[-3.7,40.4],'Frankrike':[2.4,46.6],'Tyskland':[10.3,51.2],'Danmark':[9.5,56.0],'Finland':[25.5,62.5],'Island':[-18.6,64.9],'Portugal':[-8.2,39.6],'Österrike':[14.5,47.6],'Schweiz':[8.2,46.8],'Nederländerna':[5.3,52.1],'Polen':[19.1,52.0],'Estland':[25.0,58.7],'Skottland ':[-4.2,56.8],'Irland':[-8.0,53.2],'Kroatien':[16.0,45.1],'Turkiet':[35.2,39.0],'Marocko':[-6.8,31.8],'Japan':[138.3,36.2],'Thailand':[100.99,15.87],'Indien':[78.96,22.6],'Kenya':[37.9,0.02],'Mongoliet':[103.8,46.9],'Peru':[-75.0,-9.2],'Nya Zeeland':[174.9,-40.9],'Hawaii':[-157.8,21.3],'Filippinerna':[121.8,12.9],'Mali':[-3.99,17.57],'Kina':[104.2,35.9],'USA':[-98.6,39.8],'Nairobi':[36.82,-1.29],'New York':[-74.0,40.71]
};
function karta(namn, proj, feature, w, h, filter) {
  const g = d3.geoPath(proj).digits(1);
  const orter = {};
  for (const [k, ll] of Object.entries(ORTER)) {
    if (filter && !filter(ll)) continue;
    const p = proj(ll); if (p && p[0] >= 0 && p[0] <= w && p[1] >= 0 && p[1] <= h) orter[k] = [+p[0].toFixed(1), +p[1].toFixed(1)];
  }
  return { namn, w, h, land: g(feature), orter };
}
const near = d3.geoConicConformal().rotate([-17.5, 0]).parallels([59, 61]).clipExtent([[0, 0], [600, 560]]).fitExtent([[0, 0], [600, 560]], { type: 'MultiPoint', coordinates: [[15.9, 59.05], [19.1, 60.85]] });
const norden = d3.geoConicConformal().rotate([-16, 0]).parallels([56, 66]).clipExtent([[0, 0], [520, 760]]).fitExtent([[10, 10], [510, 750]], { type: 'MultiPoint', coordinates: [[4.5, 54.6], [31, 70.6]] });
const varld = d3.geoNaturalEarth1().fitExtent([[6, 6], [994, 514]], { type: 'Sphere' });
const ut = {
  kalla: 'Natural Earth via world-atlas, projicerat av scripts/kartor.cjs',
  ai: 'Direction, Ideas, text and design by MS, editing and generation by AI',
  kartor: { narheten: karta('Närområdet', near, land('10m'), 600, 560), norden: karta('Norden', norden, land('50m'), 520, 760), varlden: karta('Världen', varld, land('110m'), 1000, 520) },
  alias: { 'Skåne och Öresundskusten':'Skåne','Skåne och Köpenhamn':'Skåne','Wien och Prag':'Wien','Landsbygd i Roslagen':'Roslagen','Strängnäs och Mariefred':'Strängnäs','Norge, Bergensbanan':'Bergensbanan','Kebnekaise-trakten':'Kebnekaise','Fryken i Värmland':'Fryken' }
};
fs.writeFileSync(path.join(__dirname, '..', 'public/data/kartor.json'), JSON.stringify(ut));
const st = fs.statSync(path.join(__dirname, '..', 'public/data/kartor.json')).size;
console.log('kartor.json', Math.round(st / 1024) + ' kB', Object.fromEntries(Object.entries(ut.kartor).map(([k, v]) => [k, Object.keys(v.orter).length + ' orter, land ' + Math.round(v.land.length / 1024) + ' kB'])));
