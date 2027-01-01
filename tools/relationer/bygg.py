#!/usr/bin/env python3
"""Bygger underlaget till relationsklotet på vretacollective.com/#relationer.
Direction, Ideas, text and design by MS, editing and generation by AI.

  python3 tools/relationer/bygg.py kommentarer.json

kommentarer.json: {"inlagg": {inläggs-id: författar-id}, "kommentarer": [{a, p, t, en, d, k}]} ur tabellen docs i
Supabase (luminus-social), bara status 'publicerad', utan privata inlägg och utan gäster. Exportfrågorna:

  select id, data->>'author' a from docs where collection='posts' and data->>'status'='publicerad'
    and not (data ? 'gast') and not (data ? 'privat') and (data->>'tid')::timestamptz<=now();
  select data->>'author' a, data->>'post' p, data->>'text' t, data->'en' en, data->>'tid' d, data->>'kalla' k
    from docs where collection='comments' and data->>'status'='publicerad' and not (data ? 'gast');

Kommentarer på privata inlägg faller bort här i skriptet, eftersom inlägget då saknas i listan.

En båge är något som går att belägga på sajten:
  person – person   minst en av dem har kommenterat den andras inlägg, vikten är antalet kommentarer
  person – plats    platsen står bland personens favoritplatser i profilen
  person – band     personen spelar i bandet
  person – låt      låten är personens egen
  person – prov     arbetsprovet är personens
Skivor, teamsånger och vem som har gjort vad på dem läggs till av tools/diskografi/bygg.cjs, som körs sist.
Bara teamets AI-skapade karaktärer räknas. Besökares kommentarer tas aldrig med. Mattias är en verklig person:
hans plats visas aldrig och han citeras inte.
"""
import json,re,sys,os,math,random,collections
import numpy as np
from PIL import Image,ImageDraw
ROT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); PUB=os.path.join(ROT,'public')
html=open(os.path.join(PUB,'index.html'),encoding='utf-8').read()
TEAM=json.JSONDecoder().raw_decode(html[html.index('const TEAM = ')+13:])[0]
EN=json.load(open(os.path.join(PUB,'data/en/data.json'),encoding='utf-8')); UI=json.load(open(os.path.join(PUB,'data/en/ui.json'),encoding='utf-8'))['fraser']
MUSIK=json.load(open(os.path.join(PUB,'data/musik.json'),encoding='utf-8'))
K=json.load(open(sys.argv[1],encoding='utf-8'))
MS='mattias-seger'; saknas=set()
# rader som saknas i sajtens ordlista
EXTRA={"Sjunger alt i gospelkör.": "Sings alto in a gospel choir.", "Plockar ut danska visor på gitarr.": "Picks out Danish songs on the guitar.", "Tar ut gotländska visor på munspel.": "Works out songs from Gotland on the harmonica.", "Spelar munspel när fisket är trögt.": "Plays the harmonica when the fishing is slow.", "Spelar enklare spelmelodier på keyboard.": "Plays simple game tunes on a keyboard.", "Spelar sparsmakade toner på en munharpa.": "Plays sparse notes on a jaw harp.", "Spelar långsamma stycken av Satie på piano.": "Plays slow pieces by Satie on the piano.", "Oberoende granskare av AI-system och beslut": "Independent reviewer of AI systems and decisions", "Tar ut enkla melodier av Arvo Pärt på piano.": "Works out simple melodies by Arvo Pärt on the piano.", "Håller cumbiatakten med en enkel handtrumma.": "Keeps the cumbia beat on a simple hand drum.", "Spelar cello, gärna Bachsviter utan brådska.": "Plays the cello, preferably Bach suites without hurry.", "Tar ut enkla jazzfraser på piano efter gehör.": "Works out simple jazz phrases on the piano by ear.", "Sjunger gärna en svensk visa medan hon hyvlar.": "Likes to sing a Swedish song while she planes wood.", "Tar ut långsamma melodier på ett litet elpiano.": "Works out slow melodies on a small electric piano.", "Nynnar finsk tango när hon arbetar med händerna.": "Hums Finnish tango when she works with her hands.", "Sjunger ibland estniska visor när han staplar ved.": "Sometimes sings Estonian songs when he stacks firewood.", "Gör enkla lo-fi-loopar med ljud från modelljärnvägen.": "Makes simple lo-fi loops with sounds from the model railway.", "Spelar enkla guqinfraser och lyssnar på efterklangen.": "Plays simple guqin phrases and listens to the resonance.", "Spelar ett stilla pianostycke när arbetsdagen är slut.": "Plays a quiet piano piece when the working day is over.", "Spelar mandolin och tycker om enkla duetter vid bordet.": "Plays the mandolin and enjoys simple duets at the table.", "Spelar shamisen, oftast för sig själv efter arbetsdagen.": "Plays the shamisen, mostly alone after the working day.", "Jojkar för sig själv när hon går eller arbetar vid väven.": "Joiks to herself when she walks or works at the loom.", "Spelar oud och tar gärna upp en melodi någon annan börjar.": "Plays the oud and likes to pick up a melody someone else starts.", "Sjunger i kör och arbetar gärna med att få ihop stämmorna.": "Sings in a choir and enjoys getting the parts to fit together.", "Spelar fiol, gärna långsamma polskor med plats för pauser.": "Plays the fiddle, preferably slow polskas with room for pauses.", "Spelar enkla melodier på darbuka genom att börja med rytmen.": "Plays simple melodies on the darbuka by starting with the rhythm.", "Stabschef för Säkerhetsstaben · kontinuitet och återhämtning": "Chief of the Security Staff · continuity and recovery", "Spelar enkla basgångar och samplar motorljud för nöjes skull.": "Plays simple bass lines and samples engine sounds for fun.", "Spelar rytmer på en liten handtrumma och tar gärna upp en dans.": "Plays rhythms on a small hand drum and is happy to start a dance.", "Sjunger i kör och tycker bäst om partier där olika stämmor går ihop.": "Sings in a choir and likes the passages best where the parts come together.", "Mixar vinyl och bygger spellistor i tydliga färg- och tempoväxlingar.": "Mixes vinyl and builds playlists with clear shifts of colour and tempo.", "Spelar gitarr och plockar gärna en enkel melodi mellan arbetsmomenten.": "Plays the guitar and likes to pick a simple tune between tasks.", "Klipper ihop korta ljudloopar och nynnar city pop medan trycket torkar.": "Cuts together short sound loops and hums city pop while the print dries.", "Sjunger i köket och hittar gärna en andrastämma när någon annan börjar.": "Sings in the kitchen and likes to find a harmony when someone else starts.", "Dansar till levande spelmansmusik och lär sig gärna melodin genom stegen.": "Dances to live folk music and likes to learn the melody through the steps.", "Bygger korta elektroniska rytmer och ritar gärna till musik med tydlig puls.": "Builds short electronic rhythms and likes to draw to music with a clear pulse."}
def en(s):
    if s in EXTRA: return EXTRA[s]
    if s in EN: return EN[s]
    if s in UI: return UI[s]
    saknas.add(s); return s
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower().translate(str.maketrans('åäöéü','aaoeu'))).strip('-')
def falt(p,l): return next((i['text'] for s in p['sections'] for i in s['items'] if i['label']==l and i['text']),'')
PERS=TEAM['people']; ids={p['id']:p for p in PERS}; lag={t['name']:t['id'] for t in TEAM['teams']}
N=[]; E=[]                                            # N: nod med (sv, en)-par, E: (a, b, vikt, citat, slag)
for t in TEAM['teams']: N.append({'id':'team-'+t['id'],'g':'team','k':t['id'],'t':(t['name'],en(t['name'])),'om':[(None,(t['mission'],en(t['mission'])))]})
RAD=[('Intressen','Interests'),('På Vreta','At Vreta'),('Musicerande','Music making'),('En hemlig talang','A hidden talent'),('Det här visste du inte om mig','Something you did not know about me')]
for n,p in enumerate(PERS):
    o={'id':p['id'],'g':'person','k':lag[p['teams'][0]],'h':'team-'+lag[p['teams'][0]],'t':(p['name'],p['name']),'r':(p['role'],en(p['role'])),'a':n,'lag':['team-'+lag[x] for x in p['teams']]}
    if p['special']: o['s']=1; o.pop('a')
    if p['id']!=MS and not p['special']: o['om']=[((l,le),(falt(p,l),en(falt(p,l)))) for l,le in RAD if falt(p,l)]
    N.append(o)
# --- samtal: kommentarer på varandras inlägg
par=collections.defaultdict(list); sist=''
for c in K['kommentarer']:
    b=K['inlagg'].get(c['p']); a=c['a']
    if not b or a==b or a not in ids or b not in ids or MS in (a,b) or c['k']=='tittare' or not c['t']: continue
    par[tuple(sorted((a,b)))].append((c['d'][:10],a,b,c['t'].strip(),(c.get('en') or {}).get('text') if isinstance(c.get('en'),dict) else c.get('en')))
    sist=max(sist,c['d'][:10])
OLAMPLIG=re.compile(r'https?:|@|#\d|\bk-\d|\bPR\b|\bPR:|\bmerg|\bcommit|\bB-\d|\bL\d{3}',re.I)
def citat(l):
    """Tre kommentarer som går att läsa ensamma, från båda håll om det går, spridda i tiden."""
    def poang(c):
        n=len(c[3]); return (2 if 45<=n<=170 else 0)+(1.5 if c[4] else 0)+(0.8 if ids[c[2]]['name'].split()[0] in c[3] else 0)+(0.4 if c[3][:1].isupper() else -1)
    kvar=sorted([c for c in l if not OLAMPLIG.search(c[3])],key=lambda c:(-poang(c),c[0])); ut=[]
    while kvar and len(ut)<3:
        senast=ut[-1][1] if ut else None; val=next((c for c in kvar if c[1]!=senast),kvar[0]); ut.append(val); kvar.remove(val)
    return ut
for (a,b),l in sorted(par.items()):
    E.append((a,b,len(l),[(c[3],c[4],c[1],c[0]) for c in citat(l)],'samtal',(sum(1 for c in l if c[1]==a),sum(1 for c in l if c[1]==b))))
# --- favoritplatser som minst tre delar
LIKA={'Skokloster':'Skokloster slott','Sunnersta badplats vid Ekoln':'Ekoln'}
pl=collections.defaultdict(list)
for p in PERS:
    if p['id']==MS or p['special']: continue
    for x in {LIKA.get(x.strip(' .'),x.strip(' .')) for x in falt(p,'Favoritplatser').split(',')}: pl[x].append(p['id'])
for x,l in sorted(pl.items()):
    if len(l)<3: continue
    N.append({'id':'plats-'+slug(x),'g':'plats','t':(x,EN.get(x,x))})
    for a in l: E.append((a,'plats-'+slug(x),1,[],'plats',None))
# --- band och låtar
band=collections.defaultdict(list)
for p in PERS:
    if p['band']: band[p['band'] if isinstance(p['band'],str) else str(p['band'])].append(p['id'])
for x,l in sorted(band.items()):
    N.append({'id':'band-'+slug(x),'g':'musik','b':1,'t':(x,x)})
    for a in l: E.append((a,'band-'+slug(x),1,[],'band',None))
sedda_latar=set()
for m in MUSIK:
    k='lat-'+slug(m['titel'])+'-'+m['person']
    if k in sedda_latar: continue  # samma sång i två tagningar (musik.json) ger en punkt
    sedda_latar.add(k); N.append({'id':k,'g':'musik','t':(m['titel'],m['titel']),'ljud':m['fil'],'v':m['langd']}); E.append((m['person'],k,1,[],'lat',None))
# --- arbetsprov som redan visas i profilen
for p in PERS:
    if p['prov']:
        w,h=Image.open(PUB+p['prov']).size; tx=p['provtext'] or ''
        N.append({'id':'prov-'+p['id'],'g':'prov','t':(tx.split(':')[0],en(tx).split(':')[0]),'l':(tx,en(tx)),'img':p['prov'],'wh':[w,h]}); E.append((p['id'],'prov-'+p['id'],1,[],'prov',None))
ix={n['id']:i for i,n in enumerate(N)}; assert len(ix)==len(N)
# --- läge på klotet: kraftlayout på sfären. Ansiktena behöver plats, de små formerna mindre
M=np.array([1.0 if o['g'] in('person','team') else .3 for o in N]); M=M[:,None]*M[None]
rnd=np.random.default_rng(7); n=len(N); g=np.arange(n)+.5; z=1-2*g/n; r=np.sqrt(1-z*z); v=g*math.pi*(3-math.sqrt(5)); P=np.c_[r*np.cos(v),z,r*np.sin(v)]; rnd.shuffle(P)
bast=collections.Counter(); F=[]
for e in sorted(E,key=lambda e:-e[2]):
    a,b=e[0],e[1]
    if e[4]=='samtal':
        if bast[a]>=5 and bast[b]>=5: continue
        bast[a]+=1; bast[b]+=1; F.append((ix[a],ix[b],.016*min(e[2],60)**.95,.24))
    else: F.append((ix[a],ix[b],.35 if e[4] in('lat','prov') else .10,.20))
for o in N:
    for x in o.get('lag',[])[:1]: F.append((ix[o['id']],ix[x],.16,.5))
A=np.array([f[0] for f in F]); B=np.array([f[1] for f in F]); W=np.array([f[2] for f in F]); L0=np.array([f[3] for f in F])
for it in range(2600):
    t=.05*(1-it/2600)+.0015; D=P[:,None]-P[None]; d=np.sqrt((D**2).sum(-1))+1e-6; np.fill_diagonal(d,9); G=(D/d[...,None]*(.03*M/d**2.6)[...,None]).sum(1)
    q=P[B]-P[A]; l=np.sqrt((q**2).sum(-1))+1e-6; f=(q/l[:,None])*(W*np.maximum(0,l-L0))[:,None]; np.add.at(G,A,f); np.add.at(G,B,-f)
    P+=np.clip(G,-t,t); P/=np.linalg.norm(P,axis=1,keepdims=True)
pe=[i for i,o in enumerate(N) if o['g'] in('person','team')]; D=np.sqrt(((P[pe][:,None]-P[pe][None])**2).sum(-1)); np.fill_diagonal(D,9)
st=sorted((e for e in E if e[4]=='samtal'),key=lambda e:-e[2])[:40]; print('avstånd starkaste 40 paren: medel %.2f, längst %.2f'%(np.mean([np.linalg.norm(P[ix[e[0]]]-P[ix[e[1]]]) for e in st]),max(np.linalg.norm(P[ix[e[0]]]-P[ix[e[1]]]) for e in st)))
# --- porträttark: ett kvadratiskt utsnitt per person, rundat
S=104; KOL=11; ark=Image.new('RGBA',(KOL*S,math.ceil(len(PERS)/KOL)*S),(0,0,0,0)); mask=Image.new('L',(S*4,S*4),0); ImageDraw.Draw(mask).ellipse((2,2,S*4-3,S*4-3),fill=255); mask=mask.resize((S,S),Image.LANCZOS)
for i,p in enumerate(PERS):
    if p['special'] or not p['photo']: continue
    im=Image.open(PUB+p['photo']).convert('RGB'); w,h=im.size; s=min(w,h); y=int((h-s)*.22); im=im.crop(((w-s)//2,y,(w-s)//2+s,y+s)).resize((S,S),Image.LANCZOS); ark.paste(im,((i%KOL)*S,(i//KOL)*S),mask)
ark.save(os.path.join(PUB,'img/relationer/portratt-v1.webp'),quality=80,method=6)
# --- skriv en fil per språk
GRP=[('team','Team','Teams'),('person','Medarbetare','Members'),('plats','Favoritplatser','Favourite places'),('musik','Band och låtar','Bands and songs'),('prov','Arbetsprov','Work samples')]
for li,ut in((0,'data/relationer.json'),(1,'data/en/relationer.json')):
    nn=[]
    for i,o in enumerate(N):
        x={k:o[k] for k in('id','g','k','h','a','s','b','ljud','v','img','wh') if k in o}; x['name']=o['t'][li]; x['p']=[round(float(c),4) for c in P[i]]
        if 'r' in o: x['roll']=o['r'][li]
        if 'l' in o: x['l']=o['l'][li]
        if len(o.get('lag',[]))>1: x['lag']=o['lag']
        if o.get('om'): x['om']=[[a and a[li],b[li]] for a,b in o['om']]
        nn.append(x)
    ee=[]
    for a,b,w,q,s,rikt in E:
        c=[[(e2 if li and e2 else t),0 if x==a else 1,d]+([1] if li and not e2 else []) for t,e2,x,d in q]
        ee.append([ix[a],ix[b],w,s,c]+([list(rikt)] if rikt else []))
    json.dump({'till':sist,'ark':{'src':'/img/relationer/portratt-v1.webp','s':S,'k':KOL},'grp':[[x[0],x[1+li]] for x in GRP],'n':nn,'e':ee},open(os.path.join(PUB,ut),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    print(ut,len(nn),'punkter',len(ee),'bågar',os.path.getsize(os.path.join(PUB,ut)),'byte')
print(collections.Counter(o['g'] for o in N),collections.Counter(e[4] for e in E),'till och med',sist,'minsta avstånd mellan ansikten',round(D.min(),3))
print('utan båge:',[o['id'] for o in N if o['g']=='person' and not any(o['id'] in e[:2] for e in E)])
print('saknar engelska:',len(saknas),sorted(saknas,key=len)[:60])
# --- skivor, teamsånger och bidrag läggs ovanpå, ur skivornas baksidor
import subprocess
subprocess.run(['node',os.path.join(ROT,'tools/diskografi/bygg.cjs')],check=True)
