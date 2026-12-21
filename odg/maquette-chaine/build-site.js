// Construit la version autonome pour oscar-odg.fr (sans les adresses /_blob de l'artefact)
const fs=require('fs'),path=require('path');
const OUT=process.argv[2]||'/tmp/claude-0/s/651700981193/scratchpad/site-oscar';
const MED='/home/user/Mr-consulting-/public/odg-media';
const F=JSON.parse(fs.readFileSync('/tmp/claude-0/s/651700981193/scratchpad/films.json'));
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT+'/media',{recursive:true});
const M={};
for(const f of F){M[f.id]={p:`media/poster-${f.id}.jpg`,v:`media/ODG-${f.id}-16x9.mp4`,m:`media/ODG-${f.id}-9x16.mp4`};
 for(const k of ['p','v','m']){const src=path.join(MED,path.basename(M[f.id][k]));if(!fs.existsSync(src))throw new Error('manque '+src);fs.copyFileSync(src,path.join(OUT,M[f.id][k]));}}
fs.copyFileSync('logo-odg.webp',OUT+'/media/logo-odg.webp');fs.copyFileSync('logo-odg-96.png',OUT+'/media/logo-odg-96.png');
let t=fs.readFileSync('tpl.html','utf8');
t=t.replace(/^<title>[^<]*<\/title>\n?/,'').replace(/<meta name="claude:[^>]*>/g,'');
t=t.replace('/_blob/0fe067ee1110d5c5b5e675e572f748f4','media/logo-odg-96.png').replace('/_blob/92e92294c7edffce426e66d0f92b56bc','media/logo-odg.webp');
t=t.replace(/\s*<div class="note">[^<]*<\/div>/,'');
if(/_blob/.test(t))throw new Error('reste un /_blob');
const data=fs.readFileSync('/tmp/claude-0/s/651700981193/scratchpad/data.js','utf8')+'\nconst M='+JSON.stringify(M)+';';
t=t.replace('/*DATA*/',data);
const desc="Ordres de grandeur : des vidéos de moins d’une minute pour comprendre les chiffres qui nous dépassent, en changeant d’échelle. Avec Oscar, l’explorateur du réel. Chaque chiffre vérifié et sourcé.";
const head=`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Ordres de grandeur, avec Oscar l’explorateur du réel</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#06080e">
<meta property="og:title" content="Ordres de grandeur">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://oscar-odg.fr/media/logo-odg.webp">
<meta property="og:url" content="https://oscar-odg.fr/">
<link rel="icon" href="media/logo-odg-96.png">
`;
const i=t.indexOf('<style>');const j=t.indexOf('</style>')+8;
const html=head+t.slice(0,j).trimStart()+'\n</head>\n<body>\n'+t.slice(j).trim()+'\n</body>\n</html>\n';
fs.writeFileSync(OUT+'/index.html',html);
fs.writeFileSync(OUT+'/robots.txt','User-agent: *\nDisallow: /\n');
fs.writeFileSync(OUT+'/.htaccess',`Options -Indexes
RewriteEngine On
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} ^www\\. [NC]
RewriteRule ^ https://oscar-odg.fr%{REQUEST_URI} [L,R=301]
Header set X-Robots-Tag "noindex, nofollow"
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType video/mp4 "access plus 30 days"
ExpiresByType image/jpeg "access plus 30 days"
ExpiresByType image/webp "access plus 30 days"
ExpiresByType image/png "access plus 30 days"
</IfModule>
`);
console.log('ok',OUT);
