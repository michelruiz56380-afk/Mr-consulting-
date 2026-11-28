# Aligner michelruiz.fr sur MR Consulting (charte + fond immersif)

Le kit contient :

- `immersive-background.js` : le fond de particules de MR Consulting (le même code, en JavaScript pur).
- `ImmersiveBackground.jsx` : le composant React qui l'affiche.
- `maquette/index.html` : la page d'accueil de michelruiz.fr refaite avec la charte et le fond immersif. C'est la cible visuelle.
- `apercus/` : captures de la maquette, à joindre dans Horizons comme modèles.

## Où travailler

Dans Horizons, ouvrez **la copie** de michelruiz.fr, pas le site en ligne :
https://ai-builder.hostinger.com/d170a2ca-1ad2-494b-8d55-6c2ac949c54d

Attention : la copie date du 6 novembre. Si vous avez modifié le site original depuis, ces modifications n'y sont pas. Dans ce cas, refaites une copie du site original et travaillez dessus.

Les deux messages sont prêts à copier-coller dans `message-1-horizons.txt` (code inclus) et `message-2-horizons.txt`. Envoyez-les **un par un**, et attendez qu'Horizons ait fini chaque étape avant d'envoyer la suivante. Joignez les captures du dossier `apercus/` au message 2.

---

## Message 1 — le fond immersif

> Ajoute un fond animé de particules sur tout le site. NE CHANGE AUCUN TEXTE, aucun lien, aucune route, aucune balise SEO.
>
> 1. Crée le fichier `src/lib/immersive-background.js` avec EXACTEMENT le code ci-dessous (ne le réécris pas, ne le simplifie pas).
> 2. Crée le composant `src/components/ImmersiveBackground.jsx` avec EXACTEMENT le code ci-dessous.
> 3. Monte `<ImmersiveBackground />` une seule fois dans le layout principal, avant le contenu, pour qu'il soit présent sur toutes les pages. Retire les fonds opaques (bg-…) du `body`, du layout et des sections pour que les particules soient visibles derrière le contenu ; garde seulement des fonds semi-transparents là où la lisibilité l'exige (cartes, panneau de contact).
>
> (coller ici le contenu de `immersive-background.js`, puis celui de `ImmersiveBackground.jsx`)

## Message 2 — la charte MR Consulting et la mise en scène

> Applique la charte graphique de MR Consulting à tout le site, comme sur les captures jointes. NE CHANGE AUCUN TEXTE, aucun lien, aucune route, aucune balise SEO, ni le script Google tag. Garde la version EN.
>
> **Couleurs** : fond #0b0c0f, texte ivoire #f3f1ec, texte secondaire #a6a39b, filets rgba(243,241,236,0.10). Un seul accent : bleu #4d7cff (et #7a9cff pour le texte en accent sur fond sombre). Aucun dégradé de couleur dans les textes ou les boutons.
>
> **Typographie** : Geist (titres et texte), Instrument Serif italique pour les mots mis en valeur (en bleu #7a9cff), Geist Mono en majuscules espacées pour les surtitres. Titres très grands et serrés (letter-spacing -0.04em, interligne ~1). Logo « Michel *Ruiz* » avec « Ruiz » en Instrument Serif italique.
>
> **Mise en page** : surtitre numéroté devant chaque section (« 01 CHIFFRES CLÉS », « 02 UNE PAROLE RARE »…), précédé d'un trait bleu de 28 px. Titres alignés à gauche. Remplace les cartes grises par des listes séparées par des filets fins (numéro mono à gauche, titre, texte). Le texte d'une section occupe une moitié de l'écran ; l'autre moitié est laissée libre pour les particules.
>
> **Fond immersif, page d'accueil** : ajoute ces attributs sur les sections (le texte se place du côté opposé à data-canvas-x) :
> - Hero : `data-formation="0" data-canvas-x="0.72"`, texte à gauche. Garde la photo, mais plus petite et sans cadre, sous les boutons ou dans la section Biographie.
> - Chiffres clés : `data-formation="1" data-canvas-x="0.74"` (chiffres en bleu #7a9cff, séparés par des filets verticaux, sans fond).
> - « Une parole rare sur la technologie » : `data-formation="2" data-canvas-x="0.28"`, texte à droite.
> - Thèmes d'intervention : `data-formation="4" data-canvas-x="0.72"`, texte à gauche.
> - Conférences & interventions (vidéos) : `data-formation="6" data-canvas-x="0.5"`.
> - Formats d'intervention + Interventions & formations : `data-formation="3" data-canvas-x="0.28"`, texte à droite.
> - Presse : `data-formation="6" data-canvas-x="0.5"`.
> - Encart MR Consulting : en faire une section à part entière avec `data-formation="5" data-canvas-x="0.72"` (les particules dessinent « MR »), texte à gauche.
> - Contact : `data-formation="7" data-canvas-x="0.5"`.
> - Sur les autres pages, mets `data-formation="1" data-canvas-x="0.74"` sur le premier bloc et `data-formation="7"` sur le dernier.
>
> **Boutons** : principal = pilule fond ivoire, texte #0b0c0f, fond bleu #4d7cff au survol. Secondaire = pilule bordure fine ivoire 22 %, fond transparent flouté. Boutons WhatsApp / E-mail / Téléphone : même style sobre (bordure fine, icône bleue), plus de vert/orange.
>
> **Header** : fond #0b0c0f à 55 % flouté, filet fin en bas. **Animations** : apparition en fondu + montée de 28 px au défilement, une seule fois ; respecter prefers-reduced-motion.
>
> **Contraintes** : aucun défilement horizontal sur mobile, marges de 16 px minimum, contrastes AA, focus visibles.

---

## Avant de publier

Vérifiez sur ordinateur et sur téléphone : la page d'accueil, une page conférence, le blog et la version EN. Contrôlez en particulier que les textes n'ont pas changé et que les particules restent derrière le contenu.
