<?php
declare(strict_types=1);
require dirname(__DIR__) . '/inc/lib.php';
start_session();
$Q = questionnaires();
$self = '/admin/';

// --- Connexion ---------------------------------------------------------------
if (isset($_GET['logout'])) { $_SESSION = []; session_destroy(); header('Location: ' . $self); exit; }
if (empty($_SESSION['admin'])) {
    $err = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['password'])) {
        if (csrf_ok() && password_verify((string)$_POST['password'], cfg()['admin_hash'])) {
            session_regenerate_id(true); $_SESSION['admin'] = true; header('Location: ' . $self); exit;
        }
        sleep(2); $err = 'Mot de passe incorrect.';
    }
    page_head('Administration – Diagnostic IA'); ?>
    <main class="wrap narrow"><section class="card login">
      <h1>Relevé des réponses</h1>
      <?php if ($err) echo '<div class="alert">' . h($err) . '</div>'; ?>
      <form method="post"><input type="hidden" name="csrf" value="<?= h(csrf()) ?>">
        <label>Mot de passe<input type="password" name="password" autocomplete="current-password" required autofocus></label>
        <button class="btn" type="submit">Se connecter</button>
      </form>
    </section></main>
    <?php page_foot(); exit;
}

// --- Actions -----------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_ok()) { http_response_code(400); exit('Session expirée.'); }
    if (isset($_POST['delete'])) {
        db()->prepare('DELETE FROM reponses WHERE id = ?')->execute([(int)$_POST['delete']]);
        header('Location: ' . $self . '?f=' . urlencode((string)($_POST['f'] ?? ''))); exit;
    }
    if (isset($_POST['newpass'])) {
        $p = (string)$_POST['newpass'];
        $msg = 'Le mot de passe doit faire au moins 12 caractères.';
        if (mb_strlen($p) >= 12) {
            $f = dirname(__DIR__, 2) . '/config.php'; $c = cfg(); $c['admin_hash'] = password_hash($p, PASSWORD_DEFAULT);
            $msg = file_put_contents($f, "<?php\nreturn " . var_export($c, true) . ";\n") ? 'Mot de passe modifié.' : 'Impossible d’écrire la configuration.';
        }
        $_SESSION['flash'] = $msg; header('Location: ' . $self); exit;
    }
}

$key = (string)($_GET['f'] ?? '');
function rows(string $key): array {
    $st = db()->prepare('SELECT * FROM reponses WHERE questionnaire = ? ORDER BY cree_le');
    $st->execute([$key]);
    return array_map(function ($r) { $r['a'] = json_decode($r['reponses'], true) ?: []; return $r; }, $st->fetchAll());
}

// --- Exports -----------------------------------------------------------------
if (isset($Q[$key]) && (isset($_GET['csv']) || isset($_GET['json']))) {
    $def = $Q[$key]; $R = rows($key); $stamp = date('Y-m-d');
    if (isset($_GET['json'])) {
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="diagnostic-ia-' . $key . '-' . $stamp . '.json"');
        echo json_encode(['questionnaire' => $key, 'titre' => $def['titre'], 'exporte_le' => date('c'), 'definition' => $def,
            'reponses' => array_map(fn($r) => ['nom' => $r['nom'], 'prenom' => $r['prenom'], 'email' => $r['email'],
            'cree_le' => $r['cree_le'], 'modifie_le' => $r['modifie_le'], 'reponses' => $r['a']], $R)],
            JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        exit;
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="diagnostic-ia-' . $key . '-' . $stamp . '.csv"');
    $out = fopen('php://output', 'w'); fwrite($out, "\xEF\xBB\xBF");
    $head = ['Nom', 'Prénom', 'E-mail', 'Date'];
    foreach ($def['items'] as $it) {
        if (!isset($it['id'])) continue;
        if (isset($it['rows'])) foreach ($it['rows'] as $r) $head[] = 'Q' . $it['n'] . ' – ' . $r;
        else $head[] = 'Q' . $it['n'] . ' – ' . $it['t'];
        if (!empty($it['nc'])) $head[] = 'Q' . $it['n'] . ' – ' . $it['nc'];
        $head[] = 'Q' . $it['n'] . ' – précision « autre »';
    }
    fputcsv($out, $head, ';');
    foreach ($R as $r) {
        $a = $r['a']; $line = [$r['nom'], $r['prenom'], $r['email'], $r['modifie_le']];
        foreach ($def['items'] as $it) {
            if (!isset($it['id'])) continue; $v = $a[$it['id']] ?? null;
            if (isset($it['rows'])) foreach ($it['rows'] as $row) { $c = $v[$row] ?? ''; $line[] = is_array($c) ? implode(' | ', $c) : $c; }
            else $line[] = is_array($v) ? implode(' | ', $v) : (string)$v;
            if (!empty($it['nc'])) $line[] = !empty($a[$it['id'] . '_nc']) ? 'Oui' : '';
            $line[] = $a[$it['id'] . '_autre'] ?? '';
        }
        fputcsv($out, $line, ';');
    }
    exit;
}

// --- Pages -------------------------------------------------------------------
page_head('Administration – Diagnostic IA');
echo '<main class="wrap admin">';
echo '<nav class="anav"><a href="' . $self . '">Tableau de bord</a>';
foreach ($Q as $k => $d) echo '<a href="?f=' . h($k) . '"' . ($k === $key ? ' class="on"' : '') . '>' . h($d['titre']) . '</a>';
echo '<a href="?logout=1" class="out">Déconnexion</a></nav>';
if (!empty($_SESSION['flash'])) { echo '<div class="alert ok">' . h($_SESSION['flash']) . '</div>'; unset($_SESSION['flash']); }

if (!isset($Q[$key])) {
    echo '<h1>Relevé des réponses</h1><div class="choices">';
    foreach ($Q as $k => $d) {
        $n = (int)db()->query('SELECT COUNT(*) FROM reponses WHERE questionnaire = ' . db()->quote($k))->fetchColumn();
        echo '<a class="card choice" href="?f=' . h($k) . '"><h2>' . h($d['titre']) . '</h2><p class="big">' . $n . '</p><p class="meta">participant' . ($n > 1 ? 's' : '') . '</p></a>';
    }
    echo '</div><section class="card"><h2>Liens à envoyer</h2><ul class="links">';
    foreach ($Q as $k => $d) { $u = 'https://' . $_SERVER['HTTP_HOST'] . '/' . $k; echo '<li>' . h($d['titre']) . ' : <a href="' . h($u) . '" target="_blank">' . h($u) . '</a></li>'; }
    echo '</ul></section><section class="card"><h2>Changer le mot de passe</h2><form method="post" class="inline"><input type="hidden" name="csrf" value="' . h(csrf()) . '"><input type="password" name="newpass" minlength="12" placeholder="Nouveau mot de passe (12 caractères minimum)" required autocomplete="new-password"><button class="btn" type="submit">Enregistrer</button></form></section>';
    echo '</main>'; page_foot(); exit;
}

$def = $Q[$key]; $R = rows($key); $N = count($R);

// Fiche d'un participant
if (isset($_GET['id'])) {
    $r = null; foreach ($R as $x) if ((int)$x['id'] === (int)$_GET['id']) $r = $x;
    if (!$r) { echo '<p>Réponse introuvable.</p></main>'; page_foot(); exit; }
    $a = $r['a'];
    echo '<p><a href="?f=' . h($key) . '">← Retour au relevé</a></p><h1>' . h($r['prenom'] . ' ' . $r['nom']) . '</h1><p class="meta">' . h($r['email']) . ' · envoyé le ' . h($r['modifie_le']) . '</p>';
    foreach ($def['items'] as $it) {
        if (isset($it['sec'])) { echo '<h2 class="sec">' . h($it['sec']) . '</h2>'; continue; }
        $v = $a[$it['id']] ?? null;
        echo '<div class="card ans"><h3>' . h($it['n'] . '. ' . $it['t']) . '</h3>';
        if ($v === null && empty($a[$it['id'] . '_nc'])) echo '<p class="muted">Sans réponse</p>';
        elseif (isset($it['rows'])) { echo '<ul>'; foreach ((array)$v as $row => $c) echo '<li><b>' . h($row) . '</b> : ' . h(is_array($c) ? implode(', ', $c) : $c) . '</li>'; echo '</ul>'; if (!empty($a[$it['id'] . '_nc'])) echo '<p>' . h($it['nc']) . '</p>'; }
        elseif (is_array($v)) { echo '<ul>'; foreach ($v as $x) echo '<li>' . h($x) . '</li>'; echo '</ul>'; }
        else echo '<p class="free">' . nl2br(h($v)) . '</p>';
        if (!empty($a[$it['id'] . '_autre'])) echo '<p><i>Autre : ' . h($a[$it['id'] . '_autre']) . '</i></p>';
        echo '</div>';
    }
    echo '<form method="post" onsubmit="return confirm(\'Supprimer définitivement cette réponse ?\')"><input type="hidden" name="csrf" value="' . h(csrf()) . '"><input type="hidden" name="f" value="' . h($key) . '"><button class="btn danger" name="delete" value="' . (int)$r['id'] . '">Supprimer cette réponse</button></form>';
    echo '</main>'; page_foot(); exit;
}

// Relevé et synthèse
function pct(int $n, int $N): string { return $N ? round(100 * $n / $N) . ' %' : '–'; }
function bar(string $label, int $n, int $N): string {
    $p = $N ? round(100 * $n / $N) : 0;
    return '<div class="bar"><span class="bl">' . h($label) . '</span><span class="bt"><i style="width:' . $p . '%"></i></span><span class="bn">' . $n . ' · ' . $p . ' %</span></div>';
}
echo '<h1>' . h($def['titre']) . '</h1>';
echo '<p class="meta"><b>' . $N . '</b> participant' . ($N > 1 ? 's' : '') . ' · <a href="?f=' . h($key) . '&csv=1">Exporter en CSV (Excel)</a> · <a href="?f=' . h($key) . '&json=1">Exporter en JSON</a> · <a href="#" onclick="window.print();return false">Imprimer / PDF</a></p>';

echo '<section class="card"><h2>Participants</h2>';
if (!$N) echo '<p class="muted">Aucune réponse pour le moment.</p>';
else { echo '<div class="mx-wrap"><table class="list"><thead><tr><th>Nom</th><th>Prénom</th><th>E-mail</th><th>Date</th><th></th></tr></thead><tbody>';
    foreach ($R as $r) echo '<tr><td>' . h($r['nom']) . '</td><td>' . h($r['prenom']) . '</td><td>' . h($r['email']) . '</td><td>' . h($r['modifie_le']) . '</td><td><a href="?f=' . h($key) . '&id=' . (int)$r['id'] . '">Voir</a></td></tr>';
    echo '</tbody></table></div>'; }
echo '</section>';

foreach ($def['items'] as $it) {
    if (isset($it['sec'])) { echo '<h2 class="sec">' . h($it['sec']) . '</h2>'; continue; }
    $id = $it['id']; $ans = array_filter(array_map(fn($r) => $r['a'][$id] ?? null, $R), fn($x) => $x !== null);
    $nr = count($ans);
    echo '<section class="card res"><h3>' . h($it['n'] . '. ' . $it['t']) . '</h3><p class="meta">' . $nr . ' répondant' . ($nr > 1 ? 's' : '') . ' sur ' . $N . '</p>';
    if ($it['type'] === 'single' || $it['type'] === 'multi') {
        $cnt = array_fill_keys($it['o'], 0);
        foreach ($ans as $v) foreach ((array)$v as $x) if (isset($cnt[$x])) $cnt[$x]++;
        if ($it['type'] === 'multi') arsort($cnt);
        foreach ($cnt as $o => $n) echo bar($o, $n, $N);
    } elseif ($it['type'] === 'matrix_single' || $it['type'] === 'matrix_multi') {
        echo '<div class="mx-wrap"><table class="mx res"><thead><tr><th></th>';
        foreach ($it['cols'] as $c) echo '<th>' . h($c) . '</th>';
        echo '</tr></thead><tbody>';
        foreach ($it['rows'] as $row) {
            echo '<tr><th scope="row">' . h($row) . '</th>';
            foreach ($it['cols'] as $c) {
                $n = 0; foreach ($ans as $v) { $x = $v[$row] ?? null; if ($x === $c || (is_array($x) && in_array($c, $x, true))) $n++; }
                $p = $N ? round(100 * $n / $N) : 0;
                echo '<td style="--p:' . $p . '%"><b>' . $n . '</b> <small>' . $p . ' %</small></td>';
            }
            echo '</tr>';
        }
        echo '</tbody></table></div>';
        if (!empty($it['nc'])) { $n = count(array_filter($R, fn($r) => !empty($r['a'][$id . '_nc']))); echo bar($it['nc'], $n, $N); }
    } else {
        if (!$nr) echo '<p class="muted">Aucune réponse.</p>';
        echo '<ul class="free">';
        foreach ($R as $r) if (!empty($r['a'][$id])) echo '<li><p>' . nl2br(h($r['a'][$id])) . '</p><cite>' . h($r['prenom'] . ' ' . $r['nom']) . '</cite></li>';
        echo '</ul>';
    }
    $oth = array_filter($R, fn($r) => !empty($r['a'][$id . '_autre']));
    if ($oth) { echo '<p class="hint">Précisions « autre » :</p><ul class="free small">'; foreach ($oth as $r) echo '<li>' . h($r['a'][$id . '_autre']) . ' <cite>' . h($r['prenom'] . ' ' . $r['nom']) . '</cite></li>'; echo '</ul>'; }
    echo '</section>';
}
echo '</main>'; page_foot();
