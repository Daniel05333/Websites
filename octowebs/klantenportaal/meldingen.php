<?php
/* Notificatiecentrum van de klant. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    if (($_POST['actie'] ?? '') === 'alles_gelezen') {
        ow_update(P_MELDINGEN, function (&$d) use ($klant) { foreach ($d as &$m) if (($m['klant_id'] ?? '') === $klant['id']) $m['gelezen'] = true; return true; }, []);
    }
    header('Location: meldingen.php'); exit;
}

$meldingen = array_values(array_filter(ow_read(P_MELDINGEN, []), fn($m) => ($m['klant_id'] ?? '') === $klant['id']));
usort($meldingen, fn($a, $b) => strcmp($b['tijd'], $a['tijd']));

p_head('Meldingen', '', (int)$inst['timeout_minuten']);
p_nav('meldingen', $klant);
p_flash_toon();

echo '<section class="card"><div class="toolbar" style="justify-content:space-between"><h1 style="font-size:1.5rem">Meldingen</h1>';
if ($meldingen) echo '<form method="post">' . p_csrf_veld() . '<button class="btn g sm" name="actie" value="alles_gelezen">Alles als gelezen markeren</button></form>';
echo '</div></section>';

echo '<section class="grid">';
if (!$meldingen) {
    echo '<div class="leeg"><h3>Geen meldingen</h3><p>Hier verschijnen updates over je aanvragen en berichten.</p></div>';
} else {
    foreach ($meldingen as $m) {
        $nieuw = empty($m['gelezen']);
        $a = !empty($m['aanvraag_id']) ? p_aanvraag_bij_id($m['aanvraag_id']) : null;
        $href = $a ? 'aanvraag.php?nr=' . rawurlencode($a['nummer']) : '#';
        $style = $nieuw ? ' style="box-shadow:0 0 0 1.5px var(--accent),0 10px 30px -24px rgba(16,40,90,.4)"' : '';
        echo '<a class="a-item" href="' . ow_h($href) . '"' . $style . '><div class="a-main">';
        echo '<h3>' . ($nieuw ? '<span class="p-status blauw" style="margin-right:6px">Nieuw</span>' : '') . ow_h($m['tekst']) . '</h3>';
        echo '<div class="a-meta"><span>' . ow_h(p_tijd_nl($m['tijd'])) . '</span>' . ($a ? '<span class="mono">' . ow_h($a['nummer']) . '</span>' : '') . '</div>';
        echo '</div></a>';
    }
}
echo '</section>';

p_voet();
