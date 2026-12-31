<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
page_head('Diagnostic IA – Efrei');
$Q = questionnaires(); ?>
<main class="wrap narrow">
  <section class="hero">
    <p class="kicker">Efrei / Diagnostic IA</p>
    <h1>Diagnostic des usages et besoins en intelligence artificielle</h1>
    <p>Choisissez le questionnaire qui correspond à votre fonction.</p>
  </section>
  <div class="choices">
  <?php foreach (['enseignants', 'support'] as $k) { $d = $Q[$k]; ?>
    <a class="card choice" href="/<?= h($k) ?>">
      <h2><?= h($d['titre']) ?></h2>
      <p class="meta"><?= h($d['meta']) ?></p>
      <span class="btn">Répondre au questionnaire</span>
    </a>
  <?php } ?>
  </div>
</main>
<?php page_foot();
