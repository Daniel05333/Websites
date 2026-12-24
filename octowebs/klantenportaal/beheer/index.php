<?php
/* Beheeroverzicht. */
require __DIR__ . '/admin-lib.php';
p_boot();
p_vereis_admin();

$klanten = p_klanten();
$aanvragen = p_aanvragen();
$tel = ['nieuw' => 0, 'bezig' => 0, 'wachten' => 0, 'afgerond' => 0, 'ongelezen' => 0];
foreach ($aanvragen as $a) {
    $s = $a['status'] ?? 'nieuw';
    if ($s === 'nieuw') $tel['nieuw']++;
    elseif (in_array($s, ['behandeling', 'bezig', 'ingepland'], true)) $tel['bezig']++;
    elseif ($s === 'wachten') $tel['wachten']++;
    elseif ($s === 'afgerond') $tel['afgerond']++;
    if (!empty($a['beheer_ongelezen'])) $tel['ongelezen']++;
}
usort($aanvragen, fn($a, $b) => strcmp($b['bijgewerkt'] ?? $b['aangemaakt'], $a['bijgewerkt'] ?? $a['aangemaakt']));

a_head('Overzicht');
a_nav('index');
p_flash_toon();

echo '<section class="card pad-lg"><h1 style="font-size:1.6rem">Overzicht</h1><p class="muted">Alle klanten en aanvragen van het klantenportaal op één plek.</p></section>';

echo '<div class="grid c3">';
foreach ([
    ['accent', count($klanten), 'Klanten'],
    ['accent', $tel['nieuw'], 'Nieuwe aanvragen'],
    ['', $tel['bezig'], 'In behandeling'],
    ['', $tel['wachten'], 'Wacht op reactie'],
    ['', $tel['ongelezen'], 'Ongelezen berichten'],
    ['', $tel['afgerond'], 'Afgerond'],
] as [$cls, $n, $lbl]) echo '<div class="stat ' . $cls . '"><b>' . (int)$n . '</b><span>' . ow_h($lbl) . '</span></div>';
echo '</div>';

echo '<section class="card"><div class="toolbar" style="justify-content:space-between"><h2>Recente aanvragen</h2><a class="small" href="aanvragen.php">Alle aanvragen →</a></div><div class="grid" style="margin-top:14px">';
if (!$aanvragen) echo '<div class="leeg"><h3>Nog geen aanvragen</h3></div>';
foreach (array_slice($aanvragen, 0, 8) as $a) {
    $k = p_klant_bij_id($a['klant_id']);
    $onge = !empty($a['beheer_ongelezen']) ? '<span class="p-status bad" style="margin-left:6px">nieuw bericht</span>' : '';
    echo '<a class="a-item" href="aanvraag.php?nr=' . ow_h(rawurlencode($a['nummer'])) . '"><div class="a-main"><h3>' . ow_h($a['onderwerp']) . $onge . '</h3>';
    echo '<div class="a-meta"><span class="mono">' . ow_h($a['nummer']) . '</span><span>' . ow_h($k['naam'] ?? 'onbekend') . '</span><span>' . ow_h(p_tijd_nl($a['bijgewerkt'] ?? $a['aangemaakt'])) . '</span></div></div>' . p_status_pill($a['status'] ?? 'nieuw') . '</a>';
}
echo '</div></section>';

a_voet();
