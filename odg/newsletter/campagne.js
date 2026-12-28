// Prépare une newsletter ODG (brouillon de campagne Brevo) avec les épisodes pas encore envoyés.
// usage : node campagne.js [--html-seulement] [--min 5]
// Le brouillon n'est jamais envoyé automatiquement : l'envoi se fait après relecture (envoyer.js).
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const SCR='/tmp/claude-0/s/651700981193/scratchpad';
const SITE='https://oscar-odg.fr';
const EP=JSON.parse(fs.readFileSync(SCR+'/data.js','utf8').replace(/^const EP=/,'').replace(/;\s*$/,''));
const DATES=JSON.parse(fs.readFileSync(SCR+'/dates.json'));
const ETAT=path.join(__dirname,'envois.json');
const etat=fs.existsSync(ETAT)?JSON.parse(fs.readFileSync(ETAT)):{envoyes:[],campagnes:[]};
const FDIR=path.join(__dirname,'..','fiches');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'-').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const URLP=e=>`/episodes/${e.id}-${slug(e.t)}/`;
const short=(s,n=190)=>{s=s.replace(/\s+/g,' ').trim();if(s.length<=n)return s;const c=s.slice(0,n-1);return c.slice(0,c.lastIndexOf(' '))+'…';};
const args=process.argv.slice(2);const MIN=+(args[args.indexOf('--min')+1]||5)||5;
const now=Date.now();
const nouveaux=EP.filter(e=>!etat.envoyes.includes(e.id)&&Date.parse(DATES[e.id])<=now).sort((a,b)=>DATES[a.id]<DATES[b.id]?-1:1);
// Premier envoi : on ne reprend que les 5 plus récents, pas tout le catalogue.
const lot=(etat.envoyes.length?nouveaux:nouveaux.slice(-MIN));
if(lot.length<MIN){console.log(`Seulement ${lot.length} épisode(s) nouveau(x) depuis le dernier envoi : il en faut ${MIN}. Rien à préparer.`);process.exit(0);}
const utm=(u,c)=>`${u}?utm_source=newsletter&utm_medium=email&utm_campaign=${c}`;
const camp='odg-'+lot[lot.length-1].id;
const carte=e=>{const u=utm(SITE+URLP(e),camp);const fiche=fs.existsSync(path.join(FDIR,e.id+'.json'));return `
<tr><td style="padding:0 28px 26px">
 <a href="${u}" style="text-decoration:none"><img src="${SITE}/media/og-${e.id}.jpg" width="504" alt="${esc(e.t)}" style="display:block;width:100%;max-width:504px;height:auto;border-radius:12px;border:0"></a>
 <p style="margin:12px 0 0;font-size:12px;font-weight:bold;color:#f2b33d;text-transform:uppercase;letter-spacing:.04em">${esc(e.th)} · ${e.d} s</p>
 <h2 style="margin:4px 0 6px;font-size:20px;line-height:1.3;color:#f3f5fb">${esc(e.t)}</h2>
 <p style="margin:0 0 12px;font-size:15px;line-height:1.55;color:#dbe0ee">${esc(short(e.o))}</p>
 <a href="${u}" style="display:inline-block;background:#f2b33d;color:#1a1200;font-weight:bold;text-decoration:none;padding:10px 20px;border-radius:999px;font-size:15px">▶ Regarder l’épisode</a>${fiche?`&nbsp; <a href="${utm(SITE+URLP(e)+'en-savoir-plus/',camp)}" style="color:#ffd27a;font-size:14px">Fiche de cours</a>`:''}
</td></tr>`;};
const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>Ordres de grandeur</title></head>
<body style="margin:0;background:#06080e;font-family:Arial,Helvetica,sans-serif;color:#f3f5fb">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#06080e"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#10141f;border-radius:16px">
<tr><td style="padding:26px 28px 6px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td><img src="${SITE}/media/logo-odg-96.png" width="48" height="48" alt="" style="display:block;border-radius:50%"></td><td style="padding-left:12px;font-size:18px;font-weight:bold;color:#f3f5fb">Ordres de grandeur</td></tr></table></td></tr>
<tr><td style="padding:14px 28px 4px"><h1 style="margin:0;font-size:24px;line-height:1.25;color:#f3f5fb">Bonjour {{ contact.PRENOM | default : "" }},</h1></td></tr>
<tr><td style="padding:8px 28px 24px;font-size:16px;line-height:1.6;color:#dbe0ee">Voici les ${lot.length} derniers épisodes d’Oscar, l’explorateur du réel. Chacun dure moins d’une minute et remet à notre échelle un chiffre qui nous dépasse, avec ses sources.</td></tr>
${lot.slice().reverse().map(carte).join('')}
<tr><td style="padding:4px 28px 28px"><a href="${utm(SITE+'/',camp)}" style="color:#ffd27a;font-size:15px">Voir tous les épisodes sur oscar-odg.fr</a></td></tr>
<tr><td style="padding:18px 28px 26px;border-top:1px solid #ffffff1f;font-size:12px;line-height:1.6;color:#a3abbf">Vous recevez cet e-mail car vous vous êtes inscrit à la newsletter Ordres de grandeur sur oscar-odg.fr. Une question ? Répondez simplement à ce message.<br><a href="{{ unsubscribe }}" style="color:#a3abbf">Se désinscrire</a> · Ordres de grandeur, une série originale de Michel Ruiz</td></tr>
</table></td></tr></table></body></html>`;
const out=path.join(SCR,camp+'.html');fs.writeFileSync(out,html);
console.log('HTML :',out,'·',lot.map(e=>e.id).join(', '));
if(args.includes('--html-seulement'))process.exit(0);
const sujet=lot.length===1?`Nouvel épisode : ${lot[0].t}`:`${lot.length} nouveaux épisodes d’Ordres de grandeur`;
const body={name:`ODG – épisodes ${lot[0].id} à ${lot[lot.length-1].id}`,subject:sujet,previewText:lot.slice().reverse().map(e=>e.t).join(' · ').slice(0,140),
 sender:{name:'Ordres de grandeur',email:'newsletter@oscar-odg.fr'},replyTo:'contact@oscar-odg.fr',recipients:{listIds:[3]},htmlContent:html};
fs.writeFileSync(SCR+'/camp.json',JSON.stringify(body));
const r=execFileSync('curl',['-s','-X','POST','https://api.brevo.com/v3/emailCampaigns','-H','Content-Type: application/json','--data-binary','@'+SCR+'/camp.json']).toString();
const id=JSON.parse(r).id;if(!id){console.error('Brevo a refusé :',r);process.exit(1);}
etat.campagnes.push({id,episodes:lot.map(e=>e.id),cree:new Date().toISOString(),envoye:false});
fs.writeFileSync(ETAT,JSON.stringify(etat,null,1)+'\n');
console.log('Brouillon Brevo créé : campagne',id,'·',sujet);
