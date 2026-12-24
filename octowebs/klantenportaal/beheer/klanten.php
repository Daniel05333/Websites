<?php
/* Klantenbeheer: overzicht + nieuwe klant aanmaken en uitnodigen. */
require __DIR__ . '/admin-lib.php';
p_boot();
p_vereis_admin();

$fout = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && ($_POST['actie'] ?? '') === 'nieuw') {
    p_check_csrf();
    $naam = ow_clean($_POST['naam'] ?? '', 120);
    $email = mb_strtolower(ow_clean($_POST['email'] ?? '', 160));
    $bedrijf = ow_clean($_POST['bedrijf'] ?? '', 120);
    $tel = ow_clean($_POST['tel'] ?? '', 40);
    if ($naam === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $fout = 'Vul een naam en een geldig e-mailadres in.';
    elseif (p_klant_bij_email($email)) $fout = 'Er bestaat al een klant met dit e-mailadres.';
    else {
        $klant = ['id' => p_id('k_'), 'naam' => $naam, 'email' => $email, 'bedrijf' => $bedrijf, 'tel' => $tel, 'adres' => '', 'notitie' => '', 'wachtwoord' => '', 'actief' => true, 'aangemaakt' => p_nu(), 'door' => 'beheer'];
        ow_update(P_KLANTEN, function (&$d) use ($klant) { array_unshift($d, $klant); return true; }, []);
        // Uitnodiging: herstel-/activatielink (7 dagen geldig).
        $token = bin2hex(random_bytes(24));
        ow_update(P_RESET, function (&$d) use ($token, $klant) { $d[hash('sha256', $token)] = ['klant_id' => $klant['id'], 'verloopt' => time() + 7 * 86400]; return true; }, []);
        $link = p_basis_url() . '/wachtwoord-herstellen.php?token=' . $token;
        $voornaam = trim(explode(' ', $naam)[0]) ?: 'daar';
        ow_mail($email, 'Welkom bij het OctoWebs klantenportaal', "Hoi {$voornaam},\n\nWe hebben een persoonlijk klantenportaal voor je aangemaakt. Hierin regel je aanpassingen, volg je de voortgang en houd je contact met ons.\n\nStel je wachtwoord in via deze link (7 dagen geldig):\n{$link}\n\nDaarna log je in op: " . p_basis_url() . "/inloggen.php\n\n— OctoWebs");
        p_log('beheer', 'klant_aangemaakt', ['klant' => $klant['id']]);
        p_flash('ok', "Klant {$naam} is aangemaakt. Er is een uitnodiging met activatielink gestuurd naar {$email}.");
        header('Location: klant.php?id=' . rawurlencode($klant['id'])); exit;
    }
}

$klanten = p_klanten();
$alle = p_aanvragen();
$zoek = mb_strtolower(ow_clean($_GET['q'] ?? '', 80));
if ($zoek !== '') $klanten = array_filter($klanten, fn($k) => str_contains(mb_strtolower($k['naam'] . ' ' . $k['email'] . ' ' . ($k['bedrijf'] ?? '')), $zoek));

a_head('Klanten');
a_nav('klanten');
p_flash_toon();
if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';

echo '<section class="card"><h2>Nieuwe klant</h2>';
echo '<form method="post" style="margin-top:12px">' . p_csrf_veld() . '<input type="hidden" name="actie" value="nieuw">';
echo '<div class="row"><div class="field"><label>Naam</label><input name="naam" type="text" required></div><div class="field"><label>E-mailadres</label><input name="email" type="email" required></div></div>';
echo '<div class="row"><div class="field"><label>Bedrijfsnaam</label><input name="bedrijf" type="text"></div><div class="field"><label>Telefoon</label><input name="tel" type="tel"></div></div>';
echo '<button class="btn" type="submit">Klant aanmaken &amp; uitnodigen</button>';
echo '<p class="hint">De klant ontvangt automatisch een e-mail met een link om een wachtwoord in te stellen.</p></form></section>';

echo '<section class="card"><div class="toolbar" style="justify-content:space-between"><h2>Alle klanten (' . count(p_klanten()) . ')</h2>';
echo '<form method="get" class="toolbar"><input class="grow" name="q" type="search" placeholder="Zoek op naam, e-mail of bedrijf" value="' . ow_h($zoek) . '"><button class="btn g sm">Zoeken</button></form></div>';
echo '<div style="overflow-x:auto;margin-top:12px"><table class="tbl"><thead><tr><th>Naam</th><th>Bedrijf</th><th>E-mail</th><th>Aanvragen</th><th>Status</th></tr></thead><tbody>';
if (!$klanten) echo '<tr><td colspan="5" class="muted">Geen klanten gevonden.</td></tr>';
foreach ($klanten as $k) {
    $n = count(array_filter($alle, fn($a) => ($a['klant_id'] ?? '') === $k['id']));
    $act = empty($k['actief']) ? '<span class="p-status grijs">Inactief</span>' : (empty($k['wachtwoord']) ? '<span class="p-status warn">Uitgenodigd</span>' : '<span class="p-status ok">Actief</span>');
    echo '<tr><td><a href="klant.php?id=' . ow_h(rawurlencode($k['id'])) . '"><b>' . ow_h($k['naam']) . '</b></a></td><td>' . ow_h($k['bedrijf'] ?? '') . '</td><td>' . ow_h($k['email']) . '</td><td>' . $n . '</td><td>' . $act . '</td></tr>';
}
echo '</tbody></table></div></section>';

a_voet();
