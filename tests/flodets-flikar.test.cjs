// Flödets flikar (index.html): Flödet, Inspiration och Reportage under samma rubrik, kommentarer på alla tre.
// Mattias 2026-12-03: egen flik för inspiration under flödet, reportage som egen flik, alla kommenterar alla tre.
// Direction, Ideas, text and design by MS, editing and generation by AI.
const fs = require('fs');
const vm = require('vm');
const s = fs.readFileSync('public/index.html', 'utf8');
const k = {};
k.tre_flikar = s.includes("[['flode','Flöde'],['reportage','Reportage'],['inspiration','Inspiration']]"); // ordning enligt Mattias 2026-12-04
k.flikar_i_alla_tre_vyer = (s.match(/flodesFlikar\('(flode|inspiration|reportage)'\)/g) || []).length === 3;
k.route_inspiration = s.includes("else if(h==='inspiration')html=viewInspiration();");
k.reportage_inte_i_huvudmenyn = !s.includes('<a href="#reportage">Reportage från Vreta</a>');
k.flode_markerad_for_flikarna = s.includes("(h==='inspiration'||h==='reportage'||h==='')&&a.getAttribute('href')==='#flode'");
// Inspirationsinläggen visas i fliken Inspiration; i Flöde syns bara förslaget som varje inspiration leder till (2026-12-04).
k.inspiration_inte_i_flodet = s.includes("let list=sortPosts(state.posts.filter(x=>x.typ!=='inspiration').concat(forslagUrInspiration()));");
k.kommentarer_via_postcard = /function viewInspiration[\s\S]*list\.map\(postCard\)/.test(s) && /function viewReportage[\s\S]*list\.map\(postCard\)/.test(s) && s.includes('<form class="cform" data-post=');
k.loginnote_i_flikarna = /function viewInspiration[\s\S]*loginNote\(\)/.test(s) && /function viewReportage\(\)\{[\s\S]*?loginNote\(\)/.test(s);
k.profilflikar = s.includes("['reflektioner','Reflektioner'],['inspiration','Inspiration']") && s.includes("if(tab==='reflektioner')") && s.includes("if(tab==='inspiration')");
k.profil_inspirationsinlagg = s.includes("x.typ==='inspiration'&&x.author===p.id");
const vj = fs.readFileSync('public/varpen.js', 'utf8');
k.varpen_exponerar_profil = vj.includes('window.luminusProfil = { reflektioner:') && /inspirationFull[\s\S]*esc\(e\.verk\)/.test(vj) && /inspirationFull[\s\S]*\^https/.test(vj);
k.profil_tomlage_och_verifiering = vj.includes('Ingen inspirationskälla är vald ännu.') && vj.includes("i.status === 'att verifiera'") && vj.includes('function profilReflektionerOm(h)');
k.sidkarta = fs.readFileSync('public/sidkarta.html', 'utf8').includes('/#inspiration');

// inspExtra fristående: källa, bidrag, escaping och bara https-länkar
const a = s.indexOf('const BIDRAG_TYP='), b = s.indexOf('function postCard(x){');
const ctx = { esc: (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
vm.createContext(ctx);
vm.runInContext(s.slice(a, b) + `
this.ut = inspExtra({ typ: 'inspiration', inspiration: { namn: 'Anders <Bjarby>', kanal: 'LinkedIn', url: 'https://www.linkedin.com/in/andersbjarby', verk: 'Roblox' }, bidrag: [{ typ: 'sajt', text: 'Experimentspel <b>' }, { typ: 'vreta', text: '' }] });
this.js = inspExtra({ typ: 'inspiration', inspiration: { namn: 'X', url: 'javascript:alert(1)' } });
this.vanlig = inspExtra({ typ: 'vanlig', text: 'hej' });`, ctx);
k.kalla_med_lank = ctx.ut.includes('href="https://www.linkedin.com/in/andersbjarby"') && ctx.ut.includes('rel="noopener noreferrer"') && ctx.ut.includes('Anders &lt;Bjarby&gt; på LinkedIn');
k.bidrag_escapas = ctx.ut.includes('Funktion på sajterna') && ctx.ut.includes('Experimentspel &lt;b&gt;') && !ctx.ut.includes('Aktivitet på Vreta');
k.bara_https = !ctx.js.includes('href=') && ctx.js.includes('Källa: X');
k.vanliga_inlagg_ororda = ctx.vanlig === '';
k.ok = Object.values(k).every(Boolean);
console.log(JSON.stringify(k));
process.exit(k.ok ? 0 : 1);
