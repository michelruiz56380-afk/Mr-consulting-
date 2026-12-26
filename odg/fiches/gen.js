// Génère les fiches pédagogiques ODG (HTML -> PDF A4) : node gen.js 045 [045 ...]
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const OUTDIR='/home/user/Mr-consulting-/public/odg-media';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const logo='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'logo-odg.png')).toString('base64');
function slug(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'-').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function html(d){const url=d.url||'https://oscar-odg.fr/';return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiche pédagogique ODG-${d.id} : ${esc(d.titre)}</title><style>
@page{size:A4;margin:14mm 14mm 16mm}
*{box-sizing:border-box}body{margin:0;font:10.2pt/1.45 "Inter","Segoe UI",Arial,sans-serif;color:#1d2230}
.band{background:#0b0f1a;color:#f3f5fb;border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:14px}
.band img{height:66px;width:66px}.band .brand{font-weight:800;font-size:10pt;letter-spacing:.18em;color:#f3f5fb;text-transform:uppercase}.band .brand i{font-style:normal;color:#f2b33d}.band .k{font-size:8.5pt;letter-spacing:.12em;text-transform:uppercase;color:#ffd27a;font-weight:700}
.band h1{margin:2px 0 0;font-size:17pt;line-height:1.15}.band .m{font-size:8.5pt;color:#c4cad8;margin-top:3px}
.chiffre{margin:12px 0 8px;border-left:4px solid #f2b33d;background:#fff7e6;padding:8px 12px;font-weight:700;color:#5a3d00}
.acc{font-style:italic;color:#3b4252;margin:6px 0 10px}
h2{font-size:12pt;color:#0b0f1a;margin:14px 0 6px;padding-bottom:3px;border-bottom:2px solid #f2b33d;break-after:avoid}
h3{font-size:10.5pt;margin:9px 0 3px;color:#7a5200;break-after:avoid}p{margin:0 0 6px}
ul,ol{margin:0 0 6px;padding-left:18px}li{margin:2px 0}
.rep{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.rep div{border:1px solid #e3e6ee;border-radius:8px;padding:6px 8px;break-inside:avoid}
.rep b{display:block;font-size:12.5pt;color:#0b0f1a}.rep span{font-size:8.8pt;color:#4a5263}
.kp{break-inside:avoid}.lim{background:#f2f4f8;border-radius:8px;padding:8px 11px;margin-top:6px;break-inside:avoid}
.act li{margin-bottom:6px;break-inside:avoid}
table{border-collapse:collapse;width:100%;font-size:9.3pt}td{border-top:1px solid #e3e6ee;padding:4px 6px;vertical-align:top}td:first-child{font-weight:700;width:30%}
.cor{break-before:page}.cor li{margin-bottom:5px}
.src li{font-size:8.6pt;overflow-wrap:anywhere}.src a{color:#7a5200}
.foot{margin-top:12px;font-size:8pt;color:#6b7385;border-top:1px solid #e3e6ee;padding-top:6px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}
</style></head><body>
<div class="band"><img src="${logo}" alt="ODG"><div><div class="brand"><i>ODG</i> · Ordres de grandeur</div><div class="k">Fiche de cours · Épisode ${d.id} · ${esc(d.theme)}</div><h1>${esc(d.titre)}</h1><div class="m">${esc(d.public)} · ${esc(d.duree)} · ${esc(d.disciplines)}</div></div></div>
<div class="chiffre">Le chiffre de l’épisode : ${esc(d.chiffre)}</div>
<p class="acc">${esc(d.accroche)}</p>
<h2>Objectifs</h2><ul>${d.objectifs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
<h2>Le cours</h2>${d.cours.map(c=>`<h3>${esc(c.t)}</h3><p>${esc(c.p)}</p>`).join('')}
<section class="kp"><h2>Les repères à retenir</h2><div class="rep">${d.reperes.map(r=>`<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div></section>
<h2>Le calcul de l’épisode, pas à pas</h2><ol>${d.calcul.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
<div class="lim"><b>Les limites du calcul.</b> ${esc(d.limites)}</div>
<h2>Activités</h2><ol class="act">${d.activites.map(a=>`<li>${esc(a.q)}</li>`).join('')}</ol>
<h2>Vocabulaire</h2><table>${d.vocabulaire.map(v=>`<tr><td>${esc(v[0])}</td><td>${esc(v[1])}</td></tr>`).join('')}</table>
<div class="cor"><h2>Corrigé des activités</h2><ol>${d.activites.map(a=>`<li>${esc(a.r)}</li>`).join('')}</ol>
<h2>Sources</h2><ul class="src">${d.sources.map(s=>`<li>${esc(s[0])}<br><a href="${esc(s[1])}">${esc(s[1])}</a></li>`).join('')}</ul>
<div class="foot">Regarder l’épisode : ${esc(url)}<br>ODG, Ordres de grandeur, est une série originale de Michel Ruiz, MR Consulting. Avec Oscar, l’explorateur du réel. Les chiffres sont arrondis ; quand les sources divergent, la fiche retient la valeur la plus prudente.<br><b>Reproduction libre pour un usage pédagogique non commercial.</b></div></div>
</body></html>`;}
(async()=>{const b=await chromium.launch();
for(const id of process.argv.slice(2)){const d=JSON.parse(fs.readFileSync(path.join(__dirname,id+'.json')));
 fs.writeFileSync(path.join(__dirname,id+'.html'),html(d));
 const p=await b.newPage();await p.setContent(html(d),{waitUntil:'load'});
 await p.pdf({path:path.join(OUTDIR,'fiche-'+id+'.pdf'),format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:`<div style="font-size:7pt;color:#8a90a0;width:100%;text-align:center">ODG-${id} · Ordres de grandeur · Fiche de cours · page <span class="pageNumber"></span>/<span class="totalPages"></span></div>`});
 console.log('fiche-'+id+'.pdf');}
await b.close();})();
