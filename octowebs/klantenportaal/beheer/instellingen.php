<?php
/* Instellingen van het klantenportaal. */
require __DIR__ . '/admin-lib.php';
p_boot();
p_vereis_admin();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    p_instelling_zet([
        'registratie_open' => !empty($_POST['registratie_open']),
        'email_meldingen'  => !empty($_POST['email_meldingen']),
        'portaal_aan'      => !empty($_POST['portaal_aan']),
        'timeout_minuten'  => max(5, min(240, (int)($_POST['timeout_minuten'] ?? 30))),
    ]);
    p_log('beheer', 'instellingen_gewijzigd');
    p_flash('ok', 'Instellingen opgeslagen.');
    header('Location: instellingen.php'); exit;
}

$i = p_instellingen();
$log = array_slice(ow_read(P_ACTIVITEIT, []), 0, 40);

a_head('Instellingen');
a_nav('instellingen');
p_flash_toon();

echo '<section class="card pad-lg"><h1 style="font-size:1.5rem">Instellingen</h1>';
echo '<form method="post" style="margin-top:14px">' . p_csrf_veld();
$rij = function (string $naam, bool $aan, string $titel, string $uitleg) {
    echo '<label class="tile" style="display:flex;gap:12px;align-items:flex-start;margin-bottom:10px"><input type="checkbox" name="' . ow_h($naam) . '"' . ($aan ? ' checked' : '') . ' style="position:static;opacity:1;width:auto;height:auto;margin-top:3px"><span style="font-weight:600">' . ow_h($titel) . '<small style="font-weight:400">' . ow_h($uitleg) . '</small></span></label>';
};
$rij('registratie_open', !empty($i['registratie_open']), 'Zelfregistratie toestaan', 'Laat klanten zelf een account aanmaken via /registreren. Standaard uit: jij nodigt klanten uit.');
$rij('email_meldingen', !empty($i['email_meldingen']), 'E-mailmeldingen versturen', 'Stuur automatisch e-mails bij statuswijzigingen en nieuwe reacties.');
$rij('portaal_aan', !empty($i['portaal_aan']), 'Portaal actief', 'Zet uit om het portaal tijdelijk te sluiten (bestaande data blijft bewaard).');
echo '<div class="field" style="max-width:280px"><label>Automatisch uitloggen na (minuten inactiviteit)</label><input name="timeout_minuten" type="number" min="5" max="240" value="' . (int)$i['timeout_minuten'] . '"></div>';
echo '<button class="btn" type="submit">Instellingen opslaan</button></form></section>';

echo '<section class="card"><h2>Recente activiteit (audittrail)</h2><div style="overflow-x:auto;margin-top:10px"><table class="tbl"><thead><tr><th>Tijd</th><th>Wie</th><th>Actie</th></tr></thead><tbody>';
if (!$log) echo '<tr><td colspan="3" class="muted">Nog geen activiteit.</td></tr>';
foreach ($log as $r) echo '<tr><td class="mono">' . ow_h(p_tijd_nl($r['tijd'] ?? '')) . '</td><td>' . ow_h($r['wie'] ?? '') . '</td><td>' . ow_h($r['wat'] ?? '') . '</td></tr>';
echo '</tbody></table></div></section>';

a_voet();
