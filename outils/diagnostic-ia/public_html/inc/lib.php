<?php
declare(strict_types=1);

// Configuration hors du dossier public : domains/<domaine>/config.php (jamais versionnée).
function cfg(): array {
    static $c = null;
    if ($c === null) {
        $f = dirname(__DIR__, 2) . '/config.php';
        if (!is_file($f)) { http_response_code(500); exit('Configuration manquante.'); }
        $c = require $f;
    }
    return $c;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $c = cfg();
        $pdo = new PDO('mysql:host=127.0.0.1;port=3306;dbname=' . $c['db_name'] . ';charset=utf8mb4',
            $c['db_user'], $c['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
        $pdo->exec("CREATE TABLE IF NOT EXISTS reponses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            questionnaire VARCHAR(32) NOT NULL,
            nom VARCHAR(120) NOT NULL,
            prenom VARCHAR(120) NOT NULL,
            email VARCHAR(190) NOT NULL,
            reponses JSON NOT NULL,
            cree_le DATETIME NOT NULL,
            modifie_le DATETIME NOT NULL,
            UNIQUE KEY uq (questionnaire, email)
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    }
    return $pdo;
}

function questionnaires(): array {
    static $q = null;
    if ($q === null) $q = json_decode(file_get_contents(__DIR__ . '/questions.json'), true);
    return $q;
}

function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

function start_session(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params(['httponly' => true, 'secure' => !empty($_SERVER['HTTPS']), 'samesite' => 'Lax', 'path' => '/']);
        session_name('diagia');
        session_start();
    }
}

function csrf(): string {
    start_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['csrf'];
}

function csrf_ok(): bool {
    start_session();
    return isset($_POST['csrf'], $_SESSION['csrf']) && hash_equals($_SESSION['csrf'], (string)$_POST['csrf']);
}

function is_other(string $label): bool { return in_array($label, ['Autre', 'Autres'], true); }

// Nettoie la saisie d'un questionnaire : ne garde que des valeurs prévues.
function clean_answers(array $def, array $in): array {
    $out = [];
    $txt = fn($v) => mb_substr(trim((string)$v), 0, 4000);
    foreach ($def['items'] as $it) {
        if (!isset($it['id'])) continue;
        $id = $it['id']; $v = $in[$id] ?? null;
        switch ($it['type']) {
            case 'single':
                if (is_string($v) && in_array($v, $it['o'], true)) $out[$id] = $v;
                break;
            case 'multi':
                $vals = array_values(array_intersect($it['o'], is_array($v) ? $v : []));
                if (!empty($it['max'])) $vals = array_slice($vals, 0, $it['max']);
                if ($vals) $out[$id] = $vals;
                break;
            case 'matrix_single':
                $m = [];
                foreach ($it['rows'] as $i => $r) {
                    $c = is_array($v) ? ($v[$i] ?? null) : null;
                    if (is_string($c) && in_array($c, $it['cols'], true)) $m[$r] = $c;
                }
                if ($m) $out[$id] = $m;
                break;
            case 'matrix_multi':
                $m = [];
                foreach ($it['rows'] as $i => $r) {
                    $c = is_array($v) ? ($v[$i] ?? []) : [];
                    $c = array_values(array_intersect($it['cols'], is_array($c) ? $c : []));
                    if ($c) $m[$r] = $c;
                }
                if ($m) $out[$id] = $m;
                if (!empty($it['nc']) && !empty($in[$id . '_nc'])) $out[$id . '_nc'] = true;
                break;
            case 'text':
                $t = $txt($v); if ($t !== '') $out[$id] = $t;
                break;
        }
        $o = $txt($in[$id . '_autre'] ?? '');
        if ($o !== '') $out[$id . '_autre'] = $o;
    }
    return $out;
}

function page_head(string $title, string $robots = 'noindex, nofollow'): void { ?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="<?= h($robots) ?>">
<title><?= h($title) ?></title>
<link rel="stylesheet" href="/assets/style.css?v=5">
</head>
<body>
<header class="top"><div class="wrap">
  <span class="brand"><img class="logo" src="/assets/logo-ugei-blanc.png" width="168" height="44" alt="UGEI, l’Union des Grandes Écoles privées"><span class="sep" aria-hidden="true"></span><span class="bt2">Efrei <i>/</i> Diagnostic IA</span></span>
  <span class="tag">Formation à l’intelligence artificielle</span>
</div></header>
<?php }

function page_foot(): void { ?>
<footer class="foot"><div class="wrap">
  Questionnaire préparé et analysé par <a href="https://michelruiz.fr/mr-consulting" target="_blank" rel="noopener">MR Consulting</a>, Michel Ruiz, formateur IA.
</div></footer>
<script src="/assets/form.js?v=3"></script>
</body></html>
<?php }
