<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';

$key = (string)($_GET['f'] ?? '');
$Q = questionnaires();
if (!isset($Q[$key])) { http_response_code(404); page_head('Questionnaire introuvable'); echo '<main class="wrap"><h1>Questionnaire introuvable</h1></main>'; page_foot(); exit; }
$def = $Q[$key];
$errors = []; $done = false; $old = $_POST;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_ok()) $errors[] = 'La session a expiré. Rechargez la page puis renvoyez le questionnaire.';
    if (!empty($_POST['site'])) $errors[] = 'Envoi refusé.'; // champ piège anti-robots
    $nom = trim((string)($_POST['nom'] ?? '')); $prenom = trim((string)($_POST['prenom'] ?? ''));
    $email = mb_strtolower(trim((string)($_POST['email'] ?? '')));
    if ($nom === '' || mb_strlen($nom) > 120) $errors[] = 'Indiquez votre nom.';
    if ($prenom === '' || mb_strlen($prenom) > 120) $errors[] = 'Indiquez votre prénom.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) $errors[] = 'Indiquez une adresse e-mail valide.';
    $ans = clean_answers($def, $_POST);
    foreach ($def['items'] as $it) {
        if (!empty($it['req']) && empty($ans[$it['id']])) $errors[] = 'Répondez à la question ' . $it['n'] . '.';
    }
    if (!$errors) {
        $now = date('Y-m-d H:i:s');
        $st = db()->prepare('INSERT INTO reponses (questionnaire, nom, prenom, email, reponses, cree_le, modifie_le)
            VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE nom=VALUES(nom), prenom=VALUES(prenom),
            reponses=VALUES(reponses), modifie_le=VALUES(modifie_le)');
        $st->execute([$key, $nom, $prenom, $email, json_encode($ans, JSON_UNESCAPED_UNICODE), $now, $now]);
        $done = true;
    }
}

page_head('Diagnostic IA – ' . $def['titre']);

function checked($cond): string { return $cond ? ' checked' : ''; }

if ($done) { ?>
<main class="wrap narrow">
  <section class="card thanks">
    <h1>Merci, <?= h($_POST['prenom']) ?> !</h1>
    <p>Vos réponses ont bien été enregistrées. Elles serviront à préparer des séances adaptées à vos pratiques et à vos besoins.</p>
    <p class="muted">Si vous renvoyez le questionnaire avec la même adresse e-mail, vos nouvelles réponses remplaceront les précédentes.</p>
  </section>
</main>
<?php page_foot(); exit; } ?>
<main class="wrap narrow">
  <section class="hero">
    <p class="kicker">Efrei / Diagnostic IA</p>
    <h1><?= h($def['titre']) ?></h1>
    <p class="meta"><?= h($def['meta']) ?></p>
    <p><?= h($def['intro']) ?></p>
  </section>

  <?php if ($errors) { ?><div class="alert" role="alert"><b>Le questionnaire n’a pas pu être envoyé :</b><ul><?php foreach (array_unique($errors) as $e) echo '<li>' . h($e) . '</li>'; ?></ul></div><?php } ?>

  <form method="post" class="qform" novalidate>
    <input type="hidden" name="csrf" value="<?= h(csrf()) ?>">
    <div class="hp" aria-hidden="true"><label>Site <input name="site" tabindex="-1" autocomplete="off"></label></div>

    <section class="card ident">
      <h2>Vos coordonnées</h2>
      <div class="grid3">
        <label>Nom <span class="req">*</span><input name="nom" required maxlength="120" autocomplete="family-name" value="<?= h($old['nom'] ?? '') ?>"></label>
        <label>Prénom <span class="req">*</span><input name="prenom" required maxlength="120" autocomplete="given-name" value="<?= h($old['prenom'] ?? '') ?>"></label>
        <label>Adresse e-mail <span class="req">*</span><input type="email" name="email" required maxlength="190" autocomplete="email" value="<?= h($old['email'] ?? '') ?>"></label>
      </div>
    </section>

<?php
$open = false;
foreach ($def['items'] as $it) {
    if (isset($it['sec'])) { if ($open) echo "</section>\n"; echo '<section class="card"><h2 class="sec">' . h($it['sec']) . "</h2>\n"; $open = true; continue; }
    $id = $it['id']; $v = $old[$id] ?? null;
    echo '<fieldset class="q" id="' . h($id) . '"' . (!empty($it['max']) ? ' data-max="' . (int)$it['max'] . '"' : '') . '>';
    echo '<legend><span class="num">' . h($it['n']) . '.</span> ' . h($it['t']) . (!empty($it['req']) ? ' <span class="req">*</span>' : '') . '</legend>';
    $hint = $it['h'] ?? ['single' => 'Choix unique.', 'multi' => 'Choix multiples.', 'text' => 'Réponse libre.'][$it['type']] ?? '';
    if ($hint) echo '<p class="hint">' . h($hint) . '</p>';
    switch ($it['type']) {
        case 'single':
        case 'multi':
            $multi = $it['type'] === 'multi';
            echo '<div class="opts' . (count($it['o']) > 7 ? ' cols2' : '') . '">';
            foreach ($it['o'] as $o) {
                $is = $multi ? (is_array($v) && in_array($o, $v, true)) : ($v === $o);
                echo '<label class="opt"><input type="' . ($multi ? 'checkbox' : 'radio') . '" name="' . h($id) . ($multi ? '[]' : '') . '" value="' . h($o) . '"' . checked($is) . (is_other($o) ? ' data-other' : '') . '> <span>' . h($o) . '</span></label>';
            }
            echo '</div>';
            break;
        case 'matrix_single':
        case 'matrix_multi':
            $multi = $it['type'] === 'matrix_multi';
            echo '<div class="mx-wrap"><table class="mx"><thead><tr><th></th>';
            foreach ($it['cols'] as $c) echo '<th scope="col">' . h($c) . '</th>';
            echo '</tr></thead><tbody>';
            foreach ($it['rows'] as $i => $r) {
                echo '<tr><th scope="row">' . h($r) . '</th>';
                $cur = is_array($v) ? ($v[$i] ?? null) : null;
                foreach ($it['cols'] as $c) {
                    $is = $multi ? (is_array($cur) && in_array($c, $cur, true)) : ($cur === $c);
                    $nm = $id . '[' . $i . ']' . ($multi ? '[]' : '');
                    $excl = $multi && in_array($c, ['Aucun usage'], true) ? ' data-excl' : '';
                    echo '<td><label class="cell" data-label="' . h($c) . '"><input type="' . ($multi ? 'checkbox' : 'radio') . '" name="' . h($nm) . '" value="' . h($c) . '"' . checked($is) . $excl . ' aria-label="' . h($r . ' – ' . $c) . '"></label></td>';
                }
                echo '</tr>';
            }
            echo '</tbody></table></div>';
            if (!empty($it['nc'])) echo '<label class="opt nc"><input type="checkbox" name="' . h($id) . '_nc" value="1"' . checked(!empty($old[$id . '_nc'])) . '> <span>' . h($it['nc']) . '</span></label>';
            break;
        case 'text':
            echo '<textarea name="' . h($id) . '" rows="4" maxlength="4000">' . h(is_string($v) ? $v : '') . '</textarea>';
            break;
    }
    $hasOther = ($it['type'] === 'single' || $it['type'] === 'multi') ? count(array_filter($it['o'], 'is_other')) > 0 : (isset($it['rows']) && count(array_filter($it['rows'], 'is_other')) > 0);
    if ($hasOther) echo '<label class="autre">Précisez « autre » :<input name="' . h($id) . '_autre" maxlength="400" value="' . h($old[$id . '_autre'] ?? '') . '"></label>';
    echo "</fieldset>\n";
}
if ($open) echo "</section>\n";
?>
    <section class="card rgpd">
      <p><b>Protection de vos données.</b> Vos nom, prénom, adresse e-mail et réponses sont collectés par MR Consulting (Michel Ruiz), uniquement pour préparer et adapter les séances de formation à l’IA de l’Efrei. Ils ne sont ni vendus ni utilisés à d’autres fins, et sont supprimés au plus tard 12 mois après la fin de la formation. Les résultats peuvent être communiqués à l’Efrei sous forme de synthèse. Vous pouvez demander l’accès, la rectification ou la suppression de vos réponses en écrivant via <a href="https://michelruiz.fr/#contact" target="_blank" rel="noopener">michelruiz.fr</a>.</p>
    </section>
    <div class="actions"><button type="submit" class="btn">Envoyer mes réponses</button></div>
  </form>
</main>
<?php page_foot();
