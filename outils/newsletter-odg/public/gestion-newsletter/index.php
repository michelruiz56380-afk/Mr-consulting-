<?php
declare(strict_types=1);
require dirname(__DIR__) . '/newsletter/inc/lib.php';
header('X-Robots-Tag: noindex, nofollow');
start_session();
$self = '/gestion-newsletter/';
const SETUP_HASH = 'f40d5888ff4f6b7af08b9caae254f5ac0713852ae2d3bb74366aa05b25675c5e';
$c = cfg();

if (isset($_GET['logout'])) { $_SESSION = []; session_destroy(); header('Location: ' . $self); exit; }

// --- Connexion ---------------------------------------------------------------
if (empty($_SESSION['admin'])) {
    $err = '';
    if ($c['admin_hash'] === '') {
        // Première mise en service : crée la configuration hors du dossier public, avec un jeton à usage unique.
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['setup_token'], $_POST['newpass'])
            && hash_equals(SETUP_HASH, hash('sha256', (string)$_POST['setup_token'])) && mb_strlen((string)$_POST['newpass']) >= 12) {
            $n = $c; $n['admin_hash'] = password_hash((string)$_POST['newpass'], PASSWORD_DEFAULT);
            exit(cfg_save($n) ? 'OK' : 'ECHEC');
        }
        $err = 'L’espace de gestion n’est pas encore configuré sur le serveur.';
    }
    elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['password'])) {
        if (csrf_ok() && rate_ok('login', 10) && password_verify((string)$_POST['password'], $c['admin_hash'])) {
            session_regenerate_id(true); $_SESSION['admin'] = true; header('Location: ' . $self); exit;
        }
        sleep(2); $err = 'Mot de passe incorrect.';
    }
    page_head('Gestion de la newsletter', 'noindex, nofollow'); ?>
    <main class="nl"><h1>Gestion de la newsletter</h1>
    <?php if ($err) echo '<div class="box err">' . h($err) . '</div>'; ?>
    <form method="post" class="box"><input type="hidden" name="csrf" value="<?= h(csrf()) ?>">
      <label>Mot de passe<input type="password" name="password" autocomplete="current-password" required autofocus></label>
      <button class="bm" type="submit">Se connecter</button>
    </form></main>
    <?php page_foot(); exit;
}

// --- Actions -----------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_ok()) { http_response_code(400); exit('Session expirée.'); }
    $flash = '';
    if (isset($_POST['delete'])) {
        $em = (string)$_POST['delete'];
        [$code, $res] = brevo('DELETE', '/contacts/' . rawurlencode($em) . '?identifierType=email_id');
        $flash = ($code === 204) ? $em . ' a été supprimé de Brevo.' : 'Suppression impossible (' . $code . ') : ' . ($res['message'] ?? '');
        header('Location: ' . $self); $_SESSION['flash'] = $flash; exit;
    }
    if (isset($_POST['settings'])) {
        $n = $c;
        $k = trim((string)($_POST['brevo_key'] ?? ''));
        if ($k !== '') $n['brevo_key'] = $k;
        $n['list_id'] = max(1, (int)($_POST['list_id'] ?? $c['list_id']));
        $n['doi_template_id'] = max(0, (int)($_POST['doi_template_id'] ?? $c['doi_template_id']));
        if (isset($_POST['notify_email'])) { $ne = trim((string)$_POST['notify_email']); $n['notify_email'] = filter_var($ne, FILTER_VALIDATE_EMAIL) ? $ne : ''; }
        $ht = trim((string)($_POST['hook_token'] ?? '')); if ($ht !== '') $n['hook_token'] = $ht;
        if (($n['hook_token'] ?? '') === '') $n['hook_token'] = bin2hex(random_bytes(24));
        $p = (string)($_POST['newpass'] ?? '');
        if ($p !== '' && mb_strlen($p) < 12) $flash = 'Le mot de passe doit faire au moins 12 caractères. Rien n’a été modifié.';
        else {
            if ($p !== '') $n['admin_hash'] = password_hash($p, PASSWORD_DEFAULT);
            $flash = cfg_save($n) ? 'Réglages enregistrés.' : 'Impossible d’écrire la configuration sur le serveur.';
        }
        $_SESSION['flash'] = $flash; header('Location: ' . $self . '?p=reglages'); exit;
    }
}

// --- Lecture des inscrits ----------------------------------------------------
function contacts(int $list): array {
    $all = []; $off = 0;
    do {
        [$code, $r] = brevo('GET', '/contacts/lists/' . $list . '/contacts?limit=500&offset=' . $off . '&sort=desc');
        if ($code !== 200) return ['error' => 'Brevo répond ' . $code . ' : ' . ($r['message'] ?? 'erreur inconnue')];
        foreach ($r['contacts'] ?? [] as $x) $all[] = [
            'prenom' => $x['attributes']['PRENOM'] ?? '', 'nom' => $x['attributes']['NOM'] ?? '', 'email' => $x['email'] ?? '',
            'date' => substr((string)($x['createdAt'] ?? ''), 0, 10), 'actif' => empty($x['emailBlacklisted']) && !in_array($list, $x['listUnsubscribed'] ?? [], true)];
        $off += 500;
    } while ($off < (int)($r['count'] ?? 0));
    return $all;
}

$page = (string)($_GET['p'] ?? '');
if ($page === 'csv') {
    $R = contacts((int)$c['list_id']);
    if (isset($R['error'])) exit(h($R['error']));
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="inscrits-newsletter-odg-' . date('Y-m-d') . '.csv"');
    $o = fopen('php://output', 'w'); fwrite($o, "\xEF\xBB\xBF");
    fputcsv($o, ['Prénom', 'Nom', 'E-mail', 'Inscrit le', 'Statut'], ';');
    foreach ($R as $r) fputcsv($o, [$r['prenom'], $r['nom'], $r['email'], $r['date'], $r['actif'] ? 'Actif' : 'Désinscrit'], ';');
    exit;
}

page_head('Gestion de la newsletter', 'noindex, nofollow');
echo '<main class="nl ad"><p class="bar"><a class="sm" href="' . $self . '">Inscrits</a><a class="sm" href="?p=reglages">Réglages</a><a class="sm" href="?logout=1">Déconnexion</a></p>';
if (!empty($_SESSION['flash'])) { echo '<div class="box ok">' . h($_SESSION['flash']) . '</div>'; unset($_SESSION['flash']); }

if ($page === 'reglages') {
    [$code, $acc] = brevo('GET', '/account');
    $etat = $code === 200 ? 'Connexion à Brevo réussie (compte « ' . h($acc['companyName'] ?? '') . ' »).' : 'Connexion à Brevo impossible (' . $code . ') : ' . h($acc['message'] ?? 'clé absente ou refusée');
    $kk = $c['brevo_key'] !== '' ? 'Une clé est enregistrée (se termine par « ' . h(substr($c['brevo_key'], -4)) . ' »). Laissez vide pour la garder.' : 'Aucune clé enregistrée.';
    echo '<h1>Réglages</h1><div class="box ' . ($code === 200 ? 'ok' : 'err') . '">' . $etat . '</div>';
    echo '<form method="post" class="box"><input type="hidden" name="csrf" value="' . h(csrf()) . '"><input type="hidden" name="settings" value="1">
      <label>Clé API Brevo (v3, commence par « xkeysib- »)<input type="password" name="brevo_key" autocomplete="off" placeholder="Coller la clé ici"></label><p class="note">' . $kk . '</p>
      <div class="row"><label>Numéro de la liste Brevo<input name="list_id" inputmode="numeric" value="' . (int)$c['list_id'] . '"></label>
      <label>Numéro du modèle d’e-mail de confirmation<input name="doi_template_id" inputmode="numeric" value="' . (int)$c['doi_template_id'] . '"></label></div>
      <label>Adresse qui reçoit une notification à chaque nouvel inscrit (vide = aucune notification)<input type="email" name="notify_email" autocomplete="email" value="' . h($c['notify_email'] ?? '') . '"></label>
      <label>Nouveau mot de passe de cet espace (facultatif, 12 caractères minimum)<input type="password" name="newpass" minlength="12" autocomplete="new-password"></label>
      <button class="bm" type="submit">Enregistrer</button></form></main>';
    page_foot(); exit;
}

$R = contacts((int)$c['list_id']);
echo '<h1>Inscrits à la newsletter</h1>';
if (isset($R['error'])) { echo '<div class="box err">' . h($R['error']) . '</div></main>'; page_foot(); exit; }
$q = mb_strtolower(trim((string)($_GET['q'] ?? '')));
$act = count(array_filter($R, fn($r) => $r['actif']));
$S = $q === '' ? $R : array_values(array_filter($R, fn($r) => str_contains(mb_strtolower($r['prenom'] . ' ' . $r['nom'] . ' ' . $r['email']), $q)));
echo '<div class="stat"><div><b>' . $act . '</b>inscrits actifs</div><div><b>' . (count($R) - $act) . '</b>désinscrits</div></div>';
echo '<form class="bar" method="get" style="margin:18px 0"><input type="search" name="q" value="' . h($q) . '" placeholder="Rechercher un nom ou une adresse" style="max-width:360px"><button class="sm" type="submit">Rechercher</button><a class="sm" href="?p=csv">Exporter en CSV (Excel)</a></form>';
echo '<p class="note">Les personnes inscrites n’apparaissent ici qu’après avoir cliqué sur le lien de confirmation reçu par e-mail.</p>';
if (!$S) echo '<p class="meta">' . ($q === '' ? 'Aucun inscrit pour le moment.' : 'Aucun résultat.') . '</p>';
else {
    echo '<div class="tw"><table><thead><tr><th>Prénom</th><th>Nom</th><th>E-mail</th><th>Inscrit le</th><th>Statut</th><th></th></tr></thead><tbody>';
    foreach ($S as $r) echo '<tr><td>' . h($r['prenom']) . '</td><td>' . h($r['nom']) . '</td><td>' . h($r['email']) . '</td><td>' . h($r['date']) . '</td><td><span class="pill ' . ($r['actif'] ? 'on">Actif' : 'off">Désinscrit') . '</span></td><td><form method="post" onsubmit="return confirm(\'Supprimer définitivement ' . h($r['email']) . ' de Brevo ?\')"><input type="hidden" name="csrf" value="' . h(csrf()) . '"><button class="sm del" name="delete" value="' . h($r['email']) . '">Supprimer</button></form></td></tr>';
    echo '</tbody></table></div>';
}
echo '</main>'; page_foot();
