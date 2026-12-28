<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
start_session();

$state = 'form'; $err = ''; $v = ['prenom' => '', 'nom' => '', 'email' => ''];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($v as $k => $_) $v[$k] = trim(mb_substr((string)($_POST[$k] ?? ''), 0, 120));
    $email = mb_strtolower($v['email']);
    $tooFast = (time() - (int)($_SESSION['nl_t'] ?? 0)) < 3;
    if (!csrf_ok()) $err = 'La page a expiré. Merci de réessayer.';
    elseif (($_POST['site'] ?? '') !== '' || $tooFast) $state = 'sent'; // robot : on fait comme si
    elseif ($v['prenom'] === '' || $v['nom'] === '') $err = 'Merci d’indiquer votre prénom et votre nom.';
    elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) $err = 'Cette adresse e-mail ne semble pas valide.';
    elseif (empty($_POST['consent'])) $err = 'Merci de cocher la case de consentement.';
    elseif (!rate_ok('sub', 5)) $err = 'Trop de tentatives depuis votre connexion. Réessayez dans une heure.';
    else {
        $c = cfg();
        [$code, $res] = brevo('POST', '/contacts/doubleOptinConfirmation', [
            'email' => $email,
            'attributes' => ['PRENOM' => $v['prenom'], 'NOM' => $v['nom']],
            'includeListIds' => [(int)$c['list_id']],
            'templateId' => (int)$c['doi_template_id'],
            'redirectionUrl' => 'https://oscar-odg.fr/newsletter/confirmee/',
        ]);
        if ($code >= 200 && $code < 300) $state = 'sent';
        else { error_log('Brevo DOI ' . $code . ' ' . json_encode($res)); $err = 'L’inscription n’a pas pu aboutir pour le moment. Merci de réessayer un peu plus tard.'; }
    }
}
$_SESSION['nl_t'] = time();

page_head('Newsletter | Ordres de grandeur', 'index, follow', 'Recevez les nouveaux épisodes d’Ordres de grandeur et leurs fiches de cours par e-mail. Inscription gratuite, désinscription en un clic.');
?>
<main class="nl">
<p class="crumb"><a href="/">Ordres de grandeur</a> › Newsletter</p>
<h1>La newsletter Ordres de grandeur</h1>
<?php if ($state === 'sent'): ?>
  <div class="box ok"><h2>Plus qu’une étape</h2>
  <p>Nous venons de vous envoyer un e-mail. Cliquez sur le lien qu’il contient pour confirmer votre inscription.</p>
  <p class="meta">Rien reçu d’ici quelques minutes ? Regardez dans les courriers indésirables.</p></div>
<?php else: ?>
  <p class="obj">Recevez les nouveaux épisodes d’Oscar, l’explorateur du réel, et leurs fiches de cours. Des chiffres qui nous dépassent, remis à notre échelle, avec leurs sources.</p>
  <?php if ($err) echo '<div class="box err" role="alert">' . h($err) . '</div>'; ?>
  <form method="post" class="box" novalidate>
    <input type="hidden" name="csrf" value="<?= h(csrf()) ?>">
    <div class="row">
      <label>Prénom<input name="prenom" autocomplete="given-name" required maxlength="120" value="<?= h($v['prenom']) ?>"></label>
      <label>Nom<input name="nom" autocomplete="family-name" required maxlength="120" value="<?= h($v['nom']) ?>"></label>
    </div>
    <label>Adresse e-mail<input type="email" name="email" autocomplete="email" required maxlength="120" value="<?= h($v['email']) ?>"></label>
    <label class="hp" aria-hidden="true">Ne pas remplir<input name="site" tabindex="-1" autocomplete="off"></label>
    <label class="ck"><input type="checkbox" name="consent" value="1" required> J’accepte de recevoir la newsletter Ordres de grandeur par e-mail. Je peux me désinscrire à tout moment grâce au lien présent dans chaque envoi.</label>
    <button class="bm" type="submit">Je m’inscris</button>
    <p class="note">Vos prénom, nom et adresse e-mail servent uniquement à l’envoi de la newsletter. Ils sont confiés à notre prestataire d’envoi, Brevo, et ne sont jamais revendus. Vous pouvez demander leur suppression à tout moment en écrivant à Michel Ruiz via <a href="https://michelruiz.fr/mr-consulting">michelruiz.fr</a>.</p>
  </form>
<?php endif; ?>
</main>
<?php page_foot();
