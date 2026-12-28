<?php
declare(strict_types=1);
require dirname(__DIR__) . '/inc/lib.php';
// La confirmation Brevo vient d'avoir lieu : on laisse 2 s à Brevo puis on notifie les nouveaux inscrits.
sleep(2);
try { notify_new(); } catch (Throwable $e) { error_log('notify ' . $e->getMessage()); }
page_head('Inscription confirmée | Ordres de grandeur', 'noindex, follow');
?>
<main class="nl">
<h1>Inscription confirmée</h1>
<div class="box ok"><p>Merci ! Vous recevrez les prochains épisodes d’Ordres de grandeur et leurs fiches de cours par e-mail.</p>
<p class="meta">Vous pourrez vous désinscrire à tout moment grâce au lien présent en bas de chaque envoi.</p></div>
<a class="back" href="/">Voir les épisodes</a>
</main>
<?php page_foot();
