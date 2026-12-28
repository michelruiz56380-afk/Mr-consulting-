// Construit le site autonome oscar-odg.fr : accueil, une page par épisode, plan du site, données structurées.
// Usage : node build-site.js [dossier_sortie]
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=process.argv[2]||'/tmp/claude-0/s/651700981193/scratchpad/site-oscar';
const SCR='/tmp/claude-0/s/651700981193/scratchpad';
const MED='/home/user/Mr-consulting-/public/odg-media';
const SITE='https://oscar-odg.fr';
const F=JSON.parse(fs.readFileSync(SCR+'/films.json'));
const DATES=JSON.parse(fs.readFileSync(SCR+'/dates.json'));
const SRC=JSON.parse(fs.readFileSync(__dirname+'/sources.json'));
const EP=JSON.parse(fs.readFileSync(SCR+'/data.js','utf8').replace(/^const EP=/,'').replace(/;\s*$/,''));
const FDIR=path.join(__dirname,'..','fiches');
const FICHE={};for(const e of EP){const f=path.join(FDIR,e.id+'.json');if(fs.existsSync(f))FICHE[e.id]=JSON.parse(fs.readFileSync(f));}
const PDFN=id=>`/media/ODG-${id}-fiche-de-cours.pdf`;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'-').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const URLP=e=>`/episodes/${e.id}-${slug(e.t)}/`;
const iso=d=>`PT${d}S`;
const short=(s,n=155)=>{s=s.replace(/\s+/g,' ').trim();if(s.length<=n)return s;const c=s.slice(0,n-1);return c.slice(0,c.lastIndexOf(' '))+'…';};

fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT+'/media',{recursive:true});
const M={};
for(const f of F){M[f.id]={p:`/media/poster-${f.id}.jpg`,v:`/media/ODG-${f.id}-16x9.mp4`,m:`/media/ODG-${f.id}-9x16.mp4`,og:`/media/og-${f.id}.jpg`};
 for(const k of ['p','v','m']){const src=path.join(MED,path.basename(M[f.id][k]));if(!fs.existsSync(src))throw new Error('manque '+src);fs.copyFileSync(src,OUT+M[f.id][k]);}
 // image de partage 1200x630 tirée de la vidéo 16:9 (mise en cache dans le scratchpad)
 const og=`${SCR}/og/og-${f.id}.jpg`;fs.mkdirSync(SCR+'/og',{recursive:true});
 if(!fs.existsSync(og))execFileSync('ffmpeg',['-v','error','-y','-ss',String(Math.round(f.duree*0.4)),'-i',path.join(MED,`ODG-${f.id}-16x9.mp4`),'-frames:v','1','-vf','scale=1200:-2,crop=1200:630','-q:v','4',og]);
 fs.copyFileSync(og,OUT+M[f.id].og);}
for(const id in FICHE){const src=path.join(MED,`fiche-${id}.pdf`);if(!fs.existsSync(src))throw new Error('manque '+src);fs.copyFileSync(src,OUT+PDFN(id));}
for(const x of ['logo-odg.webp','logo-odg-96.png','logo-odg-180.png','og-accueil.jpg','manifeste-couverture.jpg'])fs.copyFileSync(SCR+'/seo/'+x,OUT+'/media/'+x);

const desc="Des vidéos de moins d’une minute pour comprendre les chiffres qui nous dépassent en changeant d’échelle, avec Oscar l’explorateur du réel. Chiffres sourcés.";
const titleHome="Ordres de grandeur : comprendre les chiffres en changeant d’échelle";
const ORG={"@type":"Organization","@id":SITE+"/#org","name":"Ordres de grandeur","alternateName":"ODG","url":SITE+"/","logo":SITE+"/media/logo-odg.webp","founder":{"@type":"Person","name":"Michel Ruiz","url":"https://michelruiz.fr/mr-consulting"}};
const videoLD=e=>({"@type":"VideoObject","@id":SITE+URLP(e)+"#video","name":e.t,"description":e.o,"thumbnailUrl":[SITE+M[e.id].og,SITE+M[e.id].p],"uploadDate":DATES[e.id],"duration":iso(e.d),"contentUrl":SITE+M[e.id].v,"inLanguage":"fr","isFamilyFriendly":true,"genre":e.th,"publisher":{"@id":SITE+"/#org"},"url":SITE+URLP(e),...(SRC[e.id]?{"citation":SRC[e.id].s.map(x=>({"@type":"CreativeWork","name":x[0],"url":x[1]}))}:{})});
const head=({title,description,canonical,image,type,ld})=>`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#06080e">
<meta property="og:site_name" content="Ordres de grandeur">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/media/logo-odg-96.png">
<link rel="apple-touch-icon" href="/media/logo-odg-180.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
`;

// ---------- Accueil ----------
let t=fs.readFileSync('tpl.html','utf8');
t=t.replace(/^<title>[^<]*<\/title>\n?/,'').replace(/<meta name="claude:[^>]*>/g,'');
t=t.replace('/_blob/0fe067ee1110d5c5b5e675e572f748f4','/media/logo-odg-96.png').replace('/_blob/92e92294c7edffce426e66d0f92b56bc','/media/logo-odg.webp');
t=t.replace(/<img src="\/media\/logo-odg-96.png" alt="">/,'<img src="/media/logo-odg-96.png" alt="" width="44" height="44">');
t=t.replace(/\s*<div class="note">[^<]*<\/div>/,'');
t=t.replace('<a href="#oscar">Qui est Oscar ?</a></nav>','<a href="#oscar">Qui est Oscar ?</a><a href="/newsletter/">Newsletter</a></nav>');
t=t.replace(' </section>\n</main>',' </section>\n <section class="nlcta" id="newsletter"><div><h2>La newsletter</h2><p>Recevez les nouveaux épisodes d’Oscar et leurs fiches de cours par e-mail. Gratuit, désinscription en un clic.</p></div><a href="/newsletter/">Je m’inscris</a></section>\n</main>');
t=t.replace('</style>','.nlcta{margin:0;padding:clamp(28px,4vw,48px) var(--g);display:flex;flex-wrap:wrap;gap:18px 32px;align-items:center;justify-content:space-between;border-top:1px solid #ffffff14}.nlcta h2{margin:0 0 6px;font-size:clamp(24px,3vw,34px)}.nlcta p{margin:0;color:#d3d9ea;max-width:60ch}.nlcta a{display:inline-flex;align-items:center;height:52px;padding:0 26px;border-radius:999px;background:#f2b33d;color:#1a1200;font-weight:700;text-decoration:none}.nlcta a:hover{background:#ffd27a}\n</style>');
// index statique de tous les épisodes (liens explorables par les moteurs)
const themes=[...new Set(EP.map(e=>e.th))];
const index=`<div class="all" id="tous-les-episodes" role="navigation" aria-label="Tous les épisodes">
 <h2>Tous les épisodes</h2>
 ${themes.map(th=>`<p><b>${esc(th)}</b> ${EP.filter(e=>e.th===th).map(e=>`<a href="${URLP(e)}">${esc(e.t)}</a>`).join(' · ')}</p>`).join('')}
</div>
`;
t=t.replace('<div class="fb">',index+'<div class="fb">');
t=t.replace('<div class="key" id="dk"></div>','<div class="key" id="dk"></div>\n  <div class="pla"><a class="b1" id="dpl" href="/">Accéder à la page <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a><span>Le calcul pas à pas et les sources scientifiques</span></div>');
t=t.replace("$('#dk').textContent=e.k;","$('#dk').textContent=e.k;$('#dpl').href=P[id];");
t=t.replace('</style>',`.all{position:relative;max-width:1220px;margin:40px auto 0;padding-top:20px;border-top:1px solid #ffffff14;font-size:12.5px;line-height:1.7;color:#77746d}
.all h2{font:600 13px Geist,Inter,sans-serif;color:#a6a39b;margin:0 0 6px}.all p{margin:0 0 4px}.all b{color:#a6a39b;font-weight:600;margin-right:4px}.all a{color:#8d8a83;text-decoration:none}.all a:hover{color:#f3f1ec;text-decoration:underline}
.pla{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-top:20px}.pla .b1{height:46px;padding:0 20px}.pla span{color:#a3abbf;font-size:14px}
</style>`);
if(/_blob/.test(t))throw new Error('reste un /_blob');
const P={};EP.forEach(e=>P[e.id]=URLP(e));
t=t.replace('/*DATA*/','const EP='+JSON.stringify(EP)+';\nconst M='+JSON.stringify(M)+';\nconst P='+JSON.stringify(P)+';');
const homeLD={"@context":"https://schema.org","@graph":[
 {"@type":"WebSite","@id":SITE+"/#site","name":"Ordres de grandeur","alternateName":"ODG","url":SITE+"/","inLanguage":"fr","publisher":{"@id":SITE+"/#org"},"description":desc},
 ORG,
 {"@type":"ItemList","name":"Épisodes Ordres de grandeur","itemListElement":EP.map((e,i)=>({"@type":"ListItem","position":i+1,"url":SITE+URLP(e),"name":e.t}))}]};
const i=t.indexOf('<style>'),j=t.indexOf('</style>')+8;
fs.writeFileSync(OUT+'/index.html',head({title:titleHome,description:desc,canonical:SITE+'/',image:SITE+'/media/og-accueil.jpg',type:'website',ld:homeLD})+t.slice(0,j).trimStart()+'\n</head>\n<body>\n'+t.slice(j).trim()+'\n</body>\n</html>\n');

// ---------- Pages épisodes ----------
const css=`:root{color-scheme:dark;--bg:#06080e;--p:#10141f;--ink:#f3f5fb;--mu:#a3abbf;--ac:#f2b33d;--ac2:#ffd27a;--g:max(4vw,16px)}
*{box-sizing:border-box;min-width:0}html,body{background:var(--bg);color:var(--ink)}body{margin:0;font:16px/1.6 Inter,system-ui,sans-serif}
a{color:inherit}h1,h2,.logo{font-family:Sora,Inter,sans-serif}
header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px var(--g);border-bottom:1px solid #ffffff14}
.logo{display:flex;align-items:center;gap:10px;white-space:nowrap;font-weight:700;font-size:18px;text-decoration:none}.logo img{width:40px;height:40px;border-radius:50%}
header nav{display:flex;gap:18px}header nav a{color:var(--mu);text-decoration:none;font-size:15px}header nav a:hover{color:var(--ink)}
main{max-width:980px;margin:0 auto;padding:22px var(--g) 40px}
.crumb{font-size:14px;color:var(--mu);margin:0 0 12px}.crumb a{color:var(--mu)}
.vid{background:#000;border-radius:14px;overflow:hidden}.vid video{display:block;width:100%;aspect-ratio:16/9;background:#000;margin:0 auto}
.vid.m video{aspect-ratio:9/16;max-height:78vh;width:auto;max-width:100%}
.fmt{display:flex;gap:8px;margin:12px 0 0;flex-wrap:wrap}.fmt button{font:inherit;color:inherit;cursor:pointer;height:40px;padding:0 14px;border-radius:8px;border:1px solid #ffffff26;background:#ffffff0a;font-size:14px}.fmt button.on{background:var(--ac);border-color:var(--ac);color:#1a1205}
.tag{display:inline-block;background:var(--ac);color:#1a1205;font-weight:700;font-size:13px;border-radius:6px;padding:2px 8px;margin-top:20px}
h1{font-size:clamp(28px,4.2vw,42px);line-height:1.1;margin:10px 0 6px}.meta{color:var(--mu);font-size:15px}
.obj{font-size:17px;color:#dbe0ee;margin:16px 0}.key{border-left:3px solid var(--ac);padding:4px 0 4px 14px;color:var(--ac2);font-weight:600;font-size:17px}
h2{font-size:21px;margin:36px 0 12px}ul.rel{list-style:none;margin:0;padding:0;display:grid;gap:8px}ul.rel a{text-decoration:none}ul.rel a:hover{text-decoration:underline}ul.rel span{color:var(--mu);font-size:13px}
.calc ol{margin:0;padding-left:22px;display:grid;gap:10px;color:#dbe0ee}.calc li::marker{color:var(--ac);font-weight:700}
.src ul{margin:0;padding-left:20px;display:grid;gap:10px}.src a{color:var(--ac2);text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}.src a:hover{color:#fff}.note{color:var(--mu);font-size:14px;margin:14px 0 0}
.back{display:inline-flex;margin-top:28px;height:48px;align-items:center;padding:0 22px;border-radius:999px;background:#f3f1ec;color:#0b0c0f;text-decoration:none;font-weight:600}
.more{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:22px 0 4px}.more span{color:var(--mu);font-size:14px}
.bm,.dl{display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 22px;border-radius:999px;background:var(--ac);color:#1a1200;font-weight:700;text-decoration:none}.bm:hover,.dl:hover{background:var(--ac2)}
.dl svg{width:18px;height:18px}.dlb{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:18px 0}.dlb span{color:var(--mu);font-size:14px}
.cours h3{font-size:17px;margin:22px 0 6px;color:var(--ac2)}.cours p{color:#dbe0ee;margin:0}
.obj2{margin:0;padding-left:22px;display:grid;gap:6px;color:#dbe0ee}
.rep{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}.rep div{background:var(--p);border:1px solid #ffffff14;border-radius:12px;padding:12px 14px}.rep b{display:block;font-size:20px;color:var(--ac2);font-family:Sora,Inter,sans-serif}.rep span{color:var(--mu);font-size:14px}
.lim{background:var(--p);border-left:3px solid var(--ac);border-radius:0 10px 10px 0;padding:12px 16px;color:#dbe0ee;margin-top:14px}
.act{margin:0;padding-left:22px;display:grid;gap:14px;color:#dbe0ee}.act details{margin-top:6px}.act summary{cursor:pointer;color:var(--ac2);font-size:14px}.act details p{margin:6px 0 0;color:var(--mu)}
.voc{width:100%;border-collapse:collapse}.voc td{border-top:1px solid #ffffff14;padding:9px 8px;vertical-align:top;color:#dbe0ee}.voc td:first-child{font-weight:600;color:var(--ink);width:32%}
.acc{font-size:17px;font-style:italic;color:#dbe0ee}
footer{border-top:1px solid #ffffff14;padding:26px var(--g);color:var(--mu);font-size:14px;text-align:center}footer a{color:var(--ink)}`;
fs.mkdirSync(OUT+'/assets',{recursive:true});fs.writeFileSync(OUT+'/assets/episode.css',css);
for(const e of EP){
 const rel=EP.filter(x=>x.th===e.th&&x.id!==e.id);const more=(rel.length?rel:EP.filter(x=>x.id!==e.id).slice(-6));
 const ld={"@context":"https://schema.org","@graph":[videoLD(e),ORG,{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Ordres de grandeur","item":SITE+"/"},{"@type":"ListItem","position":2,"name":e.th,"item":SITE+"/#tous-les-episodes"},{"@type":"ListItem","position":3,"name":e.t,"item":SITE+URLP(e)}]}]};
 const html=head({title:(e.t+' | Ordres de grandeur').length<=62?e.t+' | Ordres de grandeur':e.t+' | ODG',description:short(e.o),canonical:SITE+URLP(e),image:SITE+M[e.id].og,type:'video.other',ld})+
`<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Sora:wght@700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/episode.css">
</head>
<body>
<header><a class="logo" href="/"><img src="/media/logo-odg-96.png" alt="" width="40" height="40">Ordres de grandeur</a><nav><a href="/#tous-les-episodes">Épisodes</a><a href="/newsletter/">Newsletter</a></nav></header>
<main>
<p class="crumb"><a href="/">Accueil</a> › <a href="/#tous-les-episodes">${esc(e.th)}</a></p>
<div class="vid" id="vb"><video id="v" controls playsinline preload="metadata" poster="${M[e.id].og}" src="${M[e.id].v}"></video></div>
<div class="fmt"><button id="f916">Format mobile 9:16</button><button id="f169" class="on">Format écran 16:9</button></div>
<span class="tag">ODG-${e.id}</span>
<h1>${esc(e.t)}</h1>
<div class="meta">${esc(e.th)} · ${e.d} secondes · Tous publics</div>
<p class="obj">${esc(e.o)}</p>
<p class="key">${esc(e.k)}</p>
${FICHE[e.id]?`<div class="more"><a class="bm" href="${URLP(e)}en-savoir-plus/">En savoir plus</a><span>Le cours complet, les repères, les activités et la fiche de cours à télécharger</span></div>`:''}
${SRC[e.id]?`<section class="calc"><h2>Le calcul, pas à pas</h2><ol>${SRC[e.id].x.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></section>
<section class="src"><h2>Sources scientifiques</h2><ul>${SRC[e.id].s.map(x=>`<li><a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a></li>`).join('')}</ul>${SRC[e.id].n?`<p class="note">${esc(SRC[e.id].n)}</p>`:''}<p class="note">Chaque chiffre du film vient de ces références. Les calculs sont arrondis ; en cas de doute, la série retient la valeur la plus prudente.</p></section>`:''}
<h2>${rel.length?'Dans le même thème':'À voir aussi'}</h2>
<ul class="rel">${more.map(x=>`<li><a href="${URLP(x)}">${esc(x.t)}</a> <span>${x.d} s</span></li>`).join('')}</ul>
<a class="back" href="/">Découvrir toute la chaîne</a>
</main>
<footer>ODG est une série originale de Michel Ruiz · <a href="https://michelruiz.fr/mr-consulting">MR Consulting</a> · © 2026</footer>
<script>
(function(){var v=document.getElementById('v'),b=document.getElementById('vb'),S={v:${JSON.stringify(M[e.id].v)},m:${JSON.stringify(M[e.id].m)}};
function set(f,keep){var t=keep?v.currentTime:0,p=keep&&!v.paused;v.src=S[f];b.classList.toggle('m',f==='m');v.poster=f==='m'?${JSON.stringify(M[e.id].p)}:${JSON.stringify(M[e.id].og)};
document.getElementById('f916').classList.toggle('on',f==='m');document.getElementById('f169').classList.toggle('on',f!=='m');if(keep){v.currentTime=t;if(p)v.play()}}
document.getElementById('f916').onclick=function(){set('m',true)};document.getElementById('f169').onclick=function(){set('v',true)};
if(matchMedia('(max-width:860px)').matches)set('m',false);})();
</script>
</body>
</html>
`;
 fs.mkdirSync(OUT+URLP(e),{recursive:true});fs.writeFileSync(OUT+URLP(e)+'index.html',html);
}

// ---------- pages « En savoir plus » (fiches de cours) ----------
const DLI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
for(const e of EP){const d=FICHE[e.id];if(!d)continue;const u=URLP(e)+'en-savoir-plus/';
 const ld={"@context":"https://schema.org","@graph":[{"@type":"LearningResource","name":`${d.titre} : fiche de cours`,"description":short(d.accroche),"inLanguage":"fr","learningResourceType":"fiche de cours","educationalLevel":d.public,"about":d.theme,"isPartOf":{"@id":SITE+"/#org"},"url":SITE+u,"encoding":{"@type":"MediaObject","contentUrl":SITE+PDFN(e.id),"encodingFormat":"application/pdf"},"citation":d.sources.map(x=>x[1])},ORG]};
 const btn=`<div class="dlb"><a class="dl" href="${PDFN(e.id)}" download>${DLI}Télécharger la fiche de cours</a><span>PDF imprimable, avec les activités et leur corrigé</span></div>`;
 const html=head({title:short(`En savoir plus : ${e.t} | ODG`,65),description:short('Fiche de cours ODG : '+d.accroche),canonical:SITE+u,image:SITE+M[e.id].og,type:'article',ld})+
`<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Sora:wght@700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/episode.css">
</head>
<body>
<header><a class="logo" href="/"><img src="/media/logo-odg-96.png" alt="" width="40" height="40">Ordres de grandeur</a><nav><a href="/#tous-les-episodes">Épisodes</a><a href="/newsletter/">Newsletter</a></nav></header>
<main>
<p class="crumb"><a href="/">Accueil</a> › <a href="${URLP(e)}">${esc(e.t)}</a> › En savoir plus</p>
<span class="tag">ODG-${e.id} · Fiche de cours</span>
<h1>En savoir plus : ${esc(d.titre)}</h1>
<div class="meta">${esc(d.theme)} · ${esc(d.disciplines)}<br>${esc(d.public)} · ${esc(d.duree)}</div>
${btn}
<p class="key">${esc(d.chiffre)}</p>
<p class="acc">${esc(d.accroche)}</p>
<h2>Objectifs</h2><ul class="obj2">${d.objectifs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
<section class="cours"><h2>Le cours</h2>${d.cours.map(c=>`<h3>${esc(c.t)}</h3><p>${esc(c.p)}</p>`).join('')}</section>
<h2>Les repères à retenir</h2><div class="rep">${d.reperes.map(r=>`<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div>
<section class="calc"><h2>Le calcul de l’épisode, pas à pas</h2><ol>${d.calcul.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></section>
<div class="lim"><b>Les limites du calcul.</b> ${esc(d.limites)}</div>
<h2>Activités</h2><ol class="act">${d.activites.map(a=>`<li>${esc(a.q)}<details><summary>Voir le corrigé</summary><p>${esc(a.r)}</p></details></li>`).join('')}</ol>
<h2>Vocabulaire</h2><table class="voc">${d.vocabulaire.map(v=>`<tr><td>${esc(v[0])}</td><td>${esc(v[1])}</td></tr>`).join('')}</table>
<section class="src"><h2>Sources</h2><ul>${d.sources.map(x=>`<li><a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a></li>`).join('')}</ul><p class="note">Les chiffres sont arrondis ; quand les sources divergent, la fiche retient la valeur la plus prudente.</p><p class="note"><b>Reproduction libre pour un usage pédagogique non commercial.</b></p></section>
${btn}
<a class="back" href="${URLP(e)}">Revoir l’épisode</a>
</main>
<footer>ODG est une série originale de Michel Ruiz · <a href="https://michelruiz.fr/mr-consulting">MR Consulting</a> · © 2026</footer>
</body>
</html>
`;
 fs.mkdirSync(OUT+u,{recursive:true});fs.writeFileSync(OUT+u+'index.html',html);
}

// ---------- robots, sitemap, .htaccess ----------
fs.writeFileSync(OUT+'/robots.txt',`User-agent: *\nAllow: /\nDisallow: /gestion-newsletter/\n\nSitemap: ${SITE}/sitemap.xml\n`);
// ---------- newsletter (PHP) ----------
fs.cpSync(path.join(__dirname,'..','..','outils','newsletter-odg','public'),OUT,{recursive:true});
const last=Object.values(DATES).sort().pop().slice(0,10);
const sm=`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
<url><loc>${SITE}/</loc><lastmod>${last}</lastmod></url>
<url><loc>${SITE}/newsletter/</loc><lastmod>2026-12-28</lastmod></url>
${EP.map(e=>`<url><loc>${SITE}${URLP(e)}</loc><lastmod>${DATES[e.id].slice(0,10)}</lastmod><video:video><video:thumbnail_loc>${SITE}${M[e.id].og}</video:thumbnail_loc><video:title>${esc(e.t)}</video:title><video:description>${esc(e.o)}</video:description><video:content_loc>${SITE}${M[e.id].v}</video:content_loc><video:duration>${e.d}</video:duration><video:publication_date>${DATES[e.id]}</video:publication_date><video:family_friendly>yes</video:family_friendly></video:video></url>`).join('\n')}
${EP.filter(e=>FICHE[e.id]).map(e=>`<url><loc>${SITE}${URLP(e)}en-savoir-plus/</loc><lastmod>${DATES[e.id].slice(0,10)}</lastmod></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(OUT+'/sitemap.xml',sm);
fs.writeFileSync(OUT+'/.htaccess',`Options -Indexes
DirectoryIndex index.html index.php
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\\.oscar-odg\\.fr$ [NC]
RewriteRule ^ https://oscar-odg.fr%{REQUEST_URI} [L,R=301]
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType video/mp4 "access plus 30 days"
ExpiresByType image/jpeg "access plus 30 days"
ExpiresByType image/webp "access plus 30 days"
ExpiresByType image/png "access plus 30 days"
ExpiresByType text/css "access plus 7 days"
ExpiresByType application/pdf "access plus 1 day"
</IfModule>
`);
console.log('ok',OUT,EP.length,'épisodes');
