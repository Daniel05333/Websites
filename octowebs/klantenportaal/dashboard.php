<?php
/* Persoonlijk dashboard van de klant. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();

$aanvragen = p_aanvragen_van($klant['id']);
usort($aanvragen, fn($a, $b) => strcmp($b['bijgewerkt'] ?? $b['aangemaakt'], $a['bijgewerkt'] ?? $a['aangemaakt']));
$open = array_filter($aanvragen, fn($a) => !in_array($a['status'] ?? '', P_STATUS_DICHT, true));
$afgerond = array_filter($aanvragen, fn($a) => ($a['status'] ?? '') === 'afgerond');
$ongelezen = p_meldingen_ongelezen($klant['id']);
$voornaam = trim(explode(' ', $klant['naam'])[0]);

p_head('Dashboard', '', (int)$inst['timeout_minuten']);
p_nav('dashboard', $klant);
p_flash_toon();

echo '<section class="card pad-lg">';
echo '<h1>Hoi ' . ow_h($voornaam) . '<span class="dot">.</span></h1>';
echo '<p class="muted">Welkom in je persoonlijke klantenportaal. Hier dien je aanpassingen en aanvragen in, volg je de voortgang, bekijk je je documenten en houd je contact met ons — alles op één plek.</p>';
echo '<div class="row" style="margin-top:14px"><a class="btn" href="aanvraag-nieuw.php">+ Nieuwe aanvraag indienen</a><a class="btn g" href="aanvragen.php">Mijn aanvragen</a></div>';
echo '</section>';

echo '<div class="grid c4">';
foreach ([
    ['accent', count($open), 'Lopende aanvragen'],
    ['', count($afgerond), 'Afgerond'],
    ['', count($aanvragen), 'Totaal'],
    ['', $ongelezen, 'Nieuwe meldingen'],
] as [$cls, $n, $lbl]) {
    echo '<div class="stat ' . $cls . '"><b>' . (int)$n . '</b><span>' . ow_h($lbl) . '</span></div>';
}
echo '</div>';

echo '<section class="card">';
echo '<div class="toolbar" style="justify-content:space-between"><h2>Recente aanvragen</h2><a class="small" href="aanvragen.php">Alles bekijken →</a></div>';
echo '<div class="grid" style="margin-top:14px">';
if (!$aanvragen) {
    echo '<div class="leeg"><h3>Nog geen aanvragen</h3><p>Dien je eerste aanpassing of aanvraag in — wij pakken het op.</p><p style="margin-top:12px"><a class="btn" href="aanvraag-nieuw.php">+ Nieuwe aanvraag</a></p></div>';
} else {
    foreach (array_slice($aanvragen, 0, 5) as $a) {
        $cat = P_CATEGORIEEN[$a['categorie']] ?? $a['categorie'];
        echo '<a class="a-item" href="aanvraag.php?nr=' . ow_h(rawurlencode($a['nummer'])) . '">';
        echo '<div class="a-main"><h3>' . ow_h($a['onderwerp']) . '</h3>';
        echo '<div class="a-meta"><span class="mono">' . ow_h($a['nummer']) . '</span><span>' . ow_h($cat) . '</span><span>Bijgewerkt ' . ow_h(p_tijd_nl($a['bijgewerkt'] ?? $a['aangemaakt'])) . '</span></div></div>';
        echo '<div>' . p_status_pill($a['status'] ?? 'nieuw') . '</div>';
        echo '</a>';
    }
}
echo '</div></section>';

p_voet();
