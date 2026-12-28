<?php
declare(strict_types=1);
// Appelé par Brevo (webhook « ajout à une liste ») quand un inscrit confirme son adresse.
// Envoie une notification à l'adresse définie dans les réglages.
require __DIR__ . '/inc/lib.php';
header('Content-Type: text/plain; charset=utf-8');
$c = cfg();
if (($c['hook_token'] ?? '') === '' || !hash_equals((string)$c['hook_token'], (string)($_GET['k'] ?? ''))) { http_response_code(403); exit('non'); }
$in = json_decode((string)file_get_contents('php://input'), true) ?: [];
$email = (string)($in['email'] ?? '');
$lists = array_map('intval', (array)($in['list_id'] ?? $in['listId'] ?? []));
if ($email === '' || ($lists && !in_array((int)$c['list_id'], $lists, true))) exit('ignoré');
$to = (string)($c['notify_email'] ?? '');
if ($to === '') exit('pas de destinataire');
[$code, $ct] = brevo('GET', '/contacts/' . rawurlencode($email) . '?identifierType=email_id');
$prenom = (string)($ct['attributes']['PRENOM'] ?? ''); $nom = (string)($ct['attributes']['NOM'] ?? '');
[$code2, $l] = brevo('GET', '/contacts/lists/' . (int)$c['list_id']);
$total = (int)($l['uniqueSubscribers'] ?? $l['totalSubscribers'] ?? 0);
$qui = trim($prenom . ' ' . $nom);
$html = '<p>Nouvelle inscription confirmée à la newsletter <b>Ordres de grandeur</b> :</p><ul><li>Prénom : ' . h($prenom) . '</li><li>Nom : ' . h($nom) . '</li><li>E-mail : ' . h($email) . '</li></ul>'
      . ($total ? '<p>Nombre d’inscrits dans la liste : ' . $total . '</p>' : '')
      . '<p><a href="https://oscar-odg.fr/gestion-newsletter/">Ouvrir la gestion des inscrits</a></p>';
[$s] = brevo('POST', '/smtp/email', [
    'sender' => ['name' => 'Ordres de grandeur', 'email' => (string)($c['sender_email'] ?? 'newsletter@oscar-odg.fr')],
    'to' => [['email' => $to]],
    'subject' => 'Nouvel inscrit à la newsletter ODG' . ($qui !== '' ? ' : ' . $qui : ''),
    'htmlContent' => $html,
    'tags' => ['notif-inscription'],
]);
echo $s;
