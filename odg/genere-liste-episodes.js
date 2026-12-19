// Régénère odg/liste-episodes.md et public/odg-media/liste-episodes.txt depuis odg/catalogue.html :
// node odg/genere-liste-episodes.js odg/catalogue.html odg/liste-episodes.md public/odg-media/liste-episodes.txt
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const m=html.match(/const FILMS\s*=\s*(\[[\s\S]*?\n\]);/);
const FILMS=eval(m[1]);
const B='https://mrconsulting.netlify.app/odg-media/';
let md=`# ODG — Ordres de grandeur : liste des épisodes\n\nSérie originale MR Consulting, créée par Michel Ruiz. Avec Oscar, l'explorateur du réel.\n\n- Catalogue : https://michelruiz.fr/mr-consulting/odg\n- Lien direct d'un épisode : https://michelruiz.fr/mr-consulting/odg#film-XXX\n- Formats : 9:16 (Reels, Stories, Shorts) et 16:9 (vidéo classique)\n- ${FILMS.length} épisodes. Liste mise à jour à chaque nouvel épisode.\n`;
let txt=`ODG — Ordres de grandeur : liste des épisodes (${FILMS.length})\nSérie originale MR Consulting, créée par Michel Ruiz. Avec Oscar, l'explorateur du réel.\nCatalogue : https://michelruiz.fr/mr-consulting/odg\n`;
for(const f of FILMS){
 md+=`\n## ${f.id} — ${f.titre}\n\n- Thème : ${f.theme} · Durée : ${f.duree} s\n- Chiffre clé : ${f.cle}\n- Résumé : ${f.objectif}\n- Vidéo 9:16 : ${B}ODG-${f.id}-9x16.mp4\n- Vidéo 16:9 : ${B}ODG-${f.id}-16x9.mp4\n- Affiche : ${B}poster-${f.id}.jpg\n- Page de l'épisode : https://michelruiz.fr/mr-consulting/odg#film-${f.id}\n`;
 txt+=`\n=== ${f.id} — ${f.titre}\nThème : ${f.theme} | Durée : ${f.duree} s\nChiffre clé : ${f.cle}\nRésumé : ${f.objectif}\nVidéo 9:16 : ${B}ODG-${f.id}-9x16.mp4\nVidéo 16:9 : ${B}ODG-${f.id}-16x9.mp4\nAffiche : ${B}poster-${f.id}.jpg\nPage : https://michelruiz.fr/mr-consulting/odg#film-${f.id}\n`;
}
fs.writeFileSync(process.argv[3],md); fs.writeFileSync(process.argv[4],txt);
console.log(FILMS.length, FILMS.map(f=>f.id).join(','));
