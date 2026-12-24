<?php
/* Overzicht van alle aanvragen van de klant. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();

$filter = (string)($_GET['status'] ?? '');
$aanvragen = p_aanvragen_van($klant['id']);
usort($aanvragen, fn($a, $b) => strcmp($b['bijgewerkt'] ?? $b['aangemaakt'], $a['bijgewerkt'] ?? $a['aangemaakt']));
if (isset(P_STATUSSEN[$filter])) $aanvragen = array_filter($aanvragen, fn($a) => ($a['status'] ?? '') === $filter);
elseif ($filter === 'open') $aanvragen = array_filter($aanvragen, fn($a) => !in_array($a['status'] ?? '', P_STATUS_DICHT, true));

p_head('Mijn aanvragen', '', (int)$inst['timeout_minuten']);
p_nav('aanvragen', $klant);
p_flash_toon();

echo '<section class="card">';
echo '<div class="toolbar" style="justify-content:space-between"><h1 style="font-size:1.5rem">Mijn aanvragen</h1><a class="btn sm" href="aanvraag-nieuw.php">+ Nieuwe aanvraag</a></div>';
echo '<div class="toolbar" style="margin-top:14px">';
$tabs = ['' => 'Alles', 'open' => 'Lopend'] + array_map(fn($v) => $v[0], P_STATUSSEN);
foreach ($tabs as $k => $label) {
    $cur = $filter === $k ? ' style="background:var(--ink);color:#fff"' : '';
    echo '<a class="btn g sm"' . $cur . ' href="aanvragen.php' . ($k !== '' ? '?status=' . ow_h(rawurlencode($k)) : '') . '">' . ow_h($label) . '</a>';
}
echo '</div></section>';

echo '<section class="grid">';
if (!$aanvragen) {
    echo '<div class="leeg"><h3>Geen aanvragen gevonden</h3><p>Er zijn geen aanvragen in deze weergave.</p></div>';
} else {
    foreach ($aanvragen as $a) {
        $cat = P_CATEGORIEEN[$a['categorie']] ?? $a['categorie'];
        $prio = P_PRIORITEITEN[$a['prioriteit'] ?? 'normaal'] ?? '';
        echo '<a class="a-item" href="aanvraag.php?nr=' . ow_h(rawurlencode($a['nummer'])) . '">';
        echo '<div class="a-main"><h3>' . ow_h($a['onderwerp']) . '</h3>';
        echo '<div class="a-meta"><span class="mono">' . ow_h($a['nummer']) . '</span><span>' . ow_h($cat) . '</span><span>Prioriteit: ' . ow_h($prio) . '</span><span>Ingediend ' . ow_h(p_tijd_nl($a['aangemaakt'])) . '</span>';
        if (!empty($a['bijlagen'])) echo '<span>' . count($a['bijlagen']) . ' bijlage(n)</span>';
        echo '</div></div><div>' . p_status_pill($a['status'] ?? 'nieuw') . '</div></a>';
    }
}
echo '</section>';

p_voet();
