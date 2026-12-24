# Diagnostic IA (Efrei) : questionnaires d'audit amont

En ligne sur https://diagnostic.michelruiz.fr, hébergé sur Hostinger (PHP et MySQL).

- `/enseignants` : enseignants, enseignants-chercheurs et doctorants (20 questions)
- `/support` : fonctions support et personnels administratifs (15 questions)
- `/admin/` : relevé des réponses, synthèse par question, exports CSV et JSON (protégé par mot de passe)

Les questions sont dans `public_html/inc/questions.json`, recopiées des PDF fournis.

La configuration (accès à la base, empreinte du mot de passe administrateur) se trouve sur le serveur
dans `domains/diagnostic.michelruiz.fr/config.php`, hors du dossier public. Elle n'est pas versionnée.

Pour déployer : zipper le contenu de `public_html`, l'envoyer avec `hosting_files_start-upload`,
puis lancer `hosting_websites_deploy-static-site-archive`.
