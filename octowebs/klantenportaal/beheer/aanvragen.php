<?php
/* Centraal aanvragenoverzicht in beheer. */
require __DIR__ . '/admin-lib.php';
p_boot();
p_vereis_admin();

$filter = (string)($_GET['status'] ?? '');
$zoek = mb_strtolower(ow_clean($_GET['q'] ?? '', 80));
$aanvragen = p_aanvragen();
usort($aanvragen, fn($a, $b) => strcmp($b['bijgewerkt'] ?? $b['aangemaakt'], $a['bijgewerkt'] ?? $a['aangemaakt']));

$klant_naam = [];
foreach (p_klanten() as $k) $klant_naam[$k['id']] = $k['naam'] . ' ' . ($k['bedrijf'] ?? '');

$aanvragen = array_filter($aanvragen, function ($a) use ($filter, $zoek, $klant_naam) {
    if (isset(P_STATUSSEN[$filter]) && ($a['status'] ?? '') !== $filter) return false;
    if ($filter === 'open' && in_array($a['status'] ?? '', P_STATUS_DICHT, true)) return false;
    if ($filter === 'bericht' && empty($a['beheer_ongelezen'])) return false;
    if ($zoek !== '') {
        $hooi = mb_strtolower(($a['nummer'] ?? '') . ' ' . ($a['onderwerp'] ?? '') . ' ' . ($klant_naam[$a['klant_id']] ?? ''));
        if (!str_contains($hooi, $zoek)) return false;
    }
    return true;
});

a_head('Aanvragen');
a_nav('aanvragen');
p_flash_toon();

echo '<section class="card"><h1 style="font-size:1.5rem">Aanvragen</h1>';
echo '<form method="get" class="toolbar" style="margin-top:12px"><input class="grow" name="q" type="search" placeholder="Zoek op nummer, onderwerp of klant" value="' . ow_h($zoek) . '">';
echo '<select name="status" onchange="this.form.submit()">';
$opts = ['' => 'Alle statussen', 'open' => '— Alleen lopend', 'bericht' => '— Nieuw bericht'] + array_map(fn($v) => $v[0], P_STATUSSEN);
foreach ($opts as $k => $label) echo '<option value="' . ow_h($k) . '"' . ($filter === $k ? ' selected' : '') . '>' . ow_h($label) . '</option>';
echo '</select><button class="btn g sm">Filter</button></form></section>';

echo '<section class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Nummer</th><th>Onderwerp</th><th>Klant</th><th>Prioriteit</th><th>Ingediend</th><th>Status</th></tr></thead><tbody>';
if (!$aanvragen) echo '<tr><td colspan="6" class="muted">Geen aanvragen gevonden.</td></tr>';
foreach ($aanvragen as $a) {
    $k = p_klant_bij_id($a['klant_id']);
    $onge = !empty($a['beheer_ongelezen']) ? ' <span class="p-status bad">bericht</span>' : '';
    echo '<tr><td class="mono"><a href="aanvraag.php?nr=' . ow_h(rawurlencode($a['nummer'])) . '">' . ow_h($a['nummer']) . '</a></td>';
    echo '<td>' . ow_h($a['onderwerp']) . $onge . '</td><td>' . ow_h($k['naam'] ?? 'onbekend') . '</td><td>' . ow_h(P_PRIORITEITEN[$a['prioriteit'] ?? 'normaal'] ?? '') . '</td><td>' . ow_h(date('j-n-Y', strtotime($a['aangemaakt']))) . '</td><td>' . p_status_pill($a['status'] ?? 'nieuw') . '</td></tr>';
}
echo '</tbody></table></div></section>';

a_voet();
