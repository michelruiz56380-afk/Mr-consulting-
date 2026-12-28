<?php
declare(strict_types=1);
// Appelé par Brevo (webhook) : déclenche la vérification des nouveaux inscrits.
require __DIR__ . '/inc/lib.php';
header('Content-Type: text/plain; charset=utf-8');
$c = cfg();
if (($c['hook_token'] ?? '') === '' || !hash_equals((string)$c['hook_token'], (string)($_GET['k'] ?? ''))) { http_response_code(403); exit('non'); }
echo notify_new();
