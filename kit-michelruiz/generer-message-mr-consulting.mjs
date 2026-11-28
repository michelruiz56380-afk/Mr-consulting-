// Génère le message Horizons qui intègre MR Consulting dans michelruiz.fr,
// à partir des textes du site MR Consulting (lib/content.ts) : aucune recopie à la main.
// Usage : node --experimental-strip-types kit-michelruiz/generer-message-mr-consulting.mjs
import { writeFileSync } from "node:fs";

const { hero, about, pillars, why, proofs, cta } = await import("../lib/content.ts");

const FORMATION = { accompagnement: 2, audit: 3, "intelligence-artificielle": 4, "ideation-creation": 5 };
const nb = (s) => s.replace(/ /g, " ");
const L = [];
const p = (s = "") => L.push(nb(s));

p("Intègre le cabinet MR Consulting DANS ce site, sous l'adresse /mr-consulting, avec 4 sous-pages. MR Consulting est le cabinet de conseil de Michel Ruiz : ce n'est pas un site séparé, c'est une rubrique du site michelruiz.fr.");
p();
p("RÈGLES");
p("- Utilise EXACTEMENT les textes ci-dessous, sans les reformuler ni les traduire.");
p("- Même header, même footer, même charte et même fond de particules (ImmersiveBackground) que le reste du site. Mets les attributs data-formation / data-canvas-x indiqués sur chaque section.");
p("- Ajoute « MR Consulting » dans le menu principal (lien interne vers /mr-consulting, même onglet).");
p("- Remplace TOUS les liens vers https://mrconsulting.netlify.app (encart du footer, encart de l'accueil…) par des liens internes vers /mr-consulting, qui s'ouvrent dans le même onglet (pas de target=_blank).");
p("- Les boutons de contact (WhatsApp, E-mail, Téléphone) réutilisent ceux de la section contact du site, avec les mêmes liens.");
p("- Ne modifie aucune autre page, aucun texte existant, aucune balise SEO, ni le script Google tag.");
p("- Pour chaque nouvelle page, ajoute un title et une meta description (indiqués ci-dessous) avec le même système que les autres pages (HeadMeta / react-helmet), et ajoute les 5 nouvelles adresses au sitemap.xml.");
p("- Version EN : laisse ces pages en français pour l'instant.");
p();
p("════════ PAGE /mr-consulting ════════");
p("Title : MR Consulting — Conseil indépendant : accompagnement, audit, IA et création");
p(`Meta description : ${about.lead} ${about.manifesto.split(".")[0]}.`);
p();
p("Section 1 — Hero (data-formation=\"0\" data-canvas-x=\"0.72\", texte à gauche)");
p(`Surtitre : ${hero.eyebrow}`);
p(`Titre H1 : ${hero.titleLines.join(" ")} [en Instrument Serif italique bleu :] ${hero.titleAccent}`);
p(`Sous-titre : ${hero.subtitle}`);
p(`Bouton principal : ${hero.ctaPrimary} (ancre vers la section contact de cette page)`);
p(`Bouton secondaire : ${hero.ctaSecondary} (même ancre)`);
p();
p("Section 2 — Qui sommes-nous (data-formation=\"1\" data-canvas-x=\"0.74\", texte à gauche)");
p(`Surtitre : 00 ${about.label}`);
p(`Titre H2 : ${about.lead}`);
p(`Texte (grand, en manifeste) : ${about.manifesto}`);
p(`Conclusion (en bleu) : ${about.conclusion}`);
p();
p("Section 3 — Index des expertises (data-formation=\"1\" data-canvas-x=\"0.74\")");
p("Surtitre : Quatre expertises, une même exigence");
p("Liste de 4 grands liens séparés par des filets (numéro mono + nom), chacun vers sa sous-page :");
for (const x of pillars) p(`  ${x.index} ${x.name} → /mr-consulting/${x.slug}`);
p();
pillars.forEach((x, i) => {
  p(`Section ${4 + i} — ${x.name} (data-formation="${FORMATION[x.slug]}" data-canvas-x="${i % 2 ? 0.28 : 0.72}", texte ${i % 2 ? "à droite" : "à gauche"}, grand numéro ${x.index} en contour très discret)`);
  p(`Surtitre : ${x.index} ${x.name} · ${x.short}`);
  p(`Titre H2 : ${x.headline}`);
  p(`Texte : ${x.intro}`);
  p(`Pastilles : ${x.points.join(" · ")}`);
  p(`Lien : Découvrir l'offre ${x.name.toLowerCase()} → /mr-consulting/${x.slug}`);
  p();
});
p("Section 8 — Pourquoi MR Consulting (data-formation=\"6\" data-canvas-x=\"0.7\")");
p(`Surtitre : 05 ${why.label}`);
p(`Titre (très grand) : ${why.title}`);
p("Liste en colonnes séparées par des filets (numéro mono 01…05, titre, texte) :");
why.items.forEach((it, i) => p(`  0${i + 1} ${it.title} — ${it.text}`));
p();
p("Section 9 — Preuves (data-formation=\"6\")");
p(`Surtitre : 06 ${proofs.label}`);
p(`Très grand chiffre en bleu, animé de 0 à ${proofs.stat.value} : « ${proofs.stat.value}${proofs.stat.suffix} » avec la légende « ${proofs.stat.label} »`);
p("À côté, liste à puces bleues séparée par des filets :");
proofs.items.forEach((it) => p(`  • ${it}`));
p();
p("Section 10 — Notre approche (data-formation=\"6\")");
p("Surtitre : Notre approche");
p("Titre H2 : De la complexité à la [Instrument Serif italique bleu :] clarté, en cinq temps.");
p("5 étapes sur une piste horizontale qui défile au scroll sur ordinateur (liste verticale sur mobile), chaque étape avec un filet en haut :");
proofs.approach.forEach((s) => p(`  ${s.step} ${s.title} — ${s.text}`));
p();
p("Section 11 — Contact (data-formation=\"7\" data-canvas-x=\"0.5\", id=\"contact\")");
p(`Surtitre : 07 ${cta.label}`);
p(`Titre H2 : ${cta.title}`);
p(`Sous-titre (Instrument Serif italique bleu) : ${cta.subtitle}`);
p("Panneau à droite : surtitre mono « Premier échange sans engagement », texte « Choisissez le moyen qui vous convient le mieux pour échanger directement avec moi. », puis les 3 boutons WhatsApp / Téléphone / E-mail.");
p();
for (const [i, x] of pillars.entries()) {
  const next = pillars[(i + 1) % pillars.length];
  const f = FORMATION[x.slug];
  p(`════════ PAGE /mr-consulting/${x.slug} ════════`);
  p(`Title : ${x.detail.title} — MR Consulting`);
  p(`Meta description : ${x.headline} ${x.intro}`);
  p(`Toute la page : data-formation="${f}" data-canvas-x="0.75".`);
  p(`Fil d'Ariane : Accueil / MR Consulting / ${x.name}`);
  p(`Surtitre : ${x.index} ${x.short}`);
  p(`Titre H1 : ${x.detail.title}`);
  p(`Chapeau : ${x.detail.lead}`);
  p("4 blocs séparés par des filets (numéro mono, titre, texte) :");
  x.detail.blocks.forEach((b, j) => p(`  0${j + 1} ${b.title} — ${b.text}`));
  p(`Surtitre « Pour qui », puis pastilles : ${x.detail.forWho.join(" · ")}`);
  p(`Phrase signature (très grande, Instrument Serif italique bleu) : ${x.signature}`);
  p(`Panneau final : titre « ${cta.subtitle} », les 3 boutons de contact, puis le lien « Expertise suivante : ${next.name} → » vers /mr-consulting/${next.slug}`);
  p();
}

const out = new URL("./message-3-horizons-mr-consulting.txt", import.meta.url);
writeFileSync(out, L.join("\n"));
console.log("écrit :", out.pathname, L.join("\n").length, "caractères");
