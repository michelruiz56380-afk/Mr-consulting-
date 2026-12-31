<?php
declare(strict_types=1);

// Configuration hors du dossier public : domains/oscar-odg.fr/newsletter-config.php (jamais versionnée).
const CFG_DEFAULT = ['brevo_key' => '', 'list_id' => 3, 'doi_template_id' => 1, 'admin_hash' => '', 'notify_email' => '', 'hook_token' => '', 'sender_email' => 'newsletter@oscar-odg.fr'];

function cfg_path(): string { return dirname(__DIR__, 3) . '/newsletter-config.php'; }

function cfg(): array {
    static $c = null;
    if ($c === null) {
        $f = cfg_path();
        $c = CFG_DEFAULT;
        if (is_file($f)) { $x = require $f; if (is_array($x)) $c = array_merge($c, $x); }
    }
    return $c;
}

function cfg_save(array $c): bool {
    $ok = file_put_contents(cfg_path(), "<?php\nreturn " . var_export($c, true) . ";\n", LOCK_EX) !== false;
    if ($ok) @chmod(cfg_path(), 0600);
    if ($ok && function_exists('opcache_invalidate')) @opcache_invalidate(cfg_path(), true);
    return $ok;
}

function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

// Appel à l'API Brevo v3. Renvoie [code HTTP, corps décodé].
function brevo(string $method, string $path, ?array $body = null): array {
    $key = cfg()['brevo_key'];
    if ($key === '') return [0, ['message' => 'Clé API Brevo absente : renseignez-la dans les réglages.']];
    $ch = curl_init('https://api.brevo.com/v3' . $path);
    $hd = ['accept: application/json', 'api-key: ' . $key];
    if ($body !== null) { $hd[] = 'content-type: application/json'; curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_UNICODE)); }
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $hd, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20]);
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return [$code, $raw ? (json_decode((string)$raw, true) ?? []) : []];
}

function start_session(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params(['httponly' => true, 'secure' => true, 'samesite' => 'Lax', 'path' => '/']);
        session_name('odgnl');
        session_start();
    }
}

function csrf(): string { start_session(); if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16)); return $_SESSION['csrf']; }
function csrf_ok(): bool { start_session(); return isset($_POST['csrf'], $_SESSION['csrf']) && hash_equals($_SESSION['csrf'], (string)$_POST['csrf']); }

// Limite simple par adresse IP : $max tentatives par heure.
function rate_ok(string $what, int $max): bool {
    $f = sys_get_temp_dir() . '/odgnl-' . $what . '-' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . 'odg');
    $t = time(); $list = is_file($f) ? array_filter(array_map('intval', explode(',', (string)file_get_contents($f))), fn($x) => $x > $t - 3600) : [];
    if (count($list) >= $max) return false;
    $list[] = $t; file_put_contents($f, implode(',', $list), LOCK_EX);
    return true;
}

function page_head(string $title, string $robots = 'index, follow', string $desc = ''): void { ?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="<?= h($robots) ?>">
<title><?= h($title) ?></title>
<?php if ($desc) echo '<meta name="description" content="' . h($desc) . '">'; ?>
<link rel="icon" href="/media/logo-odg-96.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Sora:wght@700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/episode.css">
<link rel="stylesheet" href="/assets/newsletter.css?v=1">
</head>
<body>
<header><a class="logo" href="/"><img src="/media/logo-odg-96.png" alt="" width="40" height="40">Ordres de grandeur</a><nav><a href="/#tous-les-episodes">Épisodes</a> <a href="/newsletter/">Newsletter</a></nav></header>
<?php }

function page_foot(): void { ?>
<footer>ODG est une série originale de Michel Ruiz · <a href="https://michelruiz.fr/mr-consulting">MR Consulting</a> · © 2026</footer>
</body>
</html>
<?php }

// --- Notifications de nouveaux inscrits (sans doublon) -----------------------
function state_path(): string { return dirname(__DIR__, 3) . '/newsletter-state.json'; }

function send_notification(string $email, string $prenom, string $nom): bool {
    $c = cfg(); $to = (string)($c['notify_email'] ?? '');
    if ($to === '') return false;
    [, $l] = brevo('GET', '/contacts/lists/' . (int)$c['list_id']);
    $total = (int)($l['uniqueSubscribers'] ?? $l['totalSubscribers'] ?? 0);
    $qui = trim($prenom . ' ' . $nom);
    $html = '<p>Nouvelle inscription confirmée à la newsletter <b>Ordres de grandeur</b> :</p><ul><li>Prénom : ' . h($prenom) . '</li><li>Nom : ' . h($nom) . '</li><li>E-mail : ' . h($email) . '</li></ul>'
          . ($total ? '<p>Nombre d’inscrits dans la liste : ' . $total . '</p>' : '')
          . '<p><a href="https://oscar-odg.fr/gestion-newsletter/">Ouvrir la gestion des inscrits</a></p>';
    [$s] = brevo('POST', '/smtp/email', [
        'sender' => ['name' => 'Ordres de grandeur', 'email' => (string)($c['sender_email'] ?? 'newsletter@oscar-odg.fr')],
        'to' => [['email' => $to]],
        'subject' => 'Nouvel inscrit à la newsletter ODG' . ($qui !== '' ? ' : ' . $qui : ''),
        'htmlContent' => $html, 'tags' => ['notif-inscription'],
    ]);
    return $s >= 200 && $s < 300;
}

// Compare la liste Brevo aux inscrits déjà signalés et notifie les nouveaux.
function notify_new(?string $only = null): int {
    $c = cfg(); $f = state_path();
    $fh = fopen($f, 'c+'); if (!$fh || !flock($fh, LOCK_EX)) return 0;
    $st = json_decode((string)stream_get_contents($fh), true) ?: [];
    $first = !isset($st['seen']); $seen = $st['seen'] ?? [];
    [$code, $r] = brevo('GET', '/contacts/lists/' . (int)$c['list_id'] . '/contacts?limit=50&sort=desc');
    $n = 0;
    if ($code === 200) foreach ($r['contacts'] ?? [] as $x) {
        $em = mb_strtolower((string)($x['email'] ?? '')); $k = hash('sha256', $em);
        if ($em === '' || isset($seen[$k]) || ($only !== null && $em !== mb_strtolower($only))) continue;
        $recent = (time() - strtotime((string)($x['createdAt'] ?? 'now'))) < 1800;
        if (!$first || $recent) { if (send_notification((string)$x['email'], (string)($x['attributes']['PRENOM'] ?? ''), (string)($x['attributes']['NOM'] ?? ''))) $n++; else continue; }
        $seen[$k] = time();
    }
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode(['seen' => $seen])); fflush($fh); flock($fh, LOCK_UN); fclose($fh); @chmod($f, 0600);
    return $n;
}
