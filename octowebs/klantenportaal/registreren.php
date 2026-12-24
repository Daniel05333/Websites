<?php
/* Account aanmaken — alleen als de beheerder dit heeft toegestaan. */
require __DIR__ . '/portaal-lib.php';
p_boot();
if (p_klant()) { header('Location: dashboard.php'); exit; }

$inst = p_instellingen();
if (empty($inst['registratie_open'])) {
    p_head('Registreren');
    echo '<div class="gate"><div class="box">';
    echo '<div class="merk"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Klantenportaal</small></span></div>';
    echo '<h1>Registreren<span class="dot">.</span></h1>';
    echo '<p class="sub">Zelf registreren is momenteel niet mogelijk. Je ontvangt van ons een uitnodiging om je account te activeren. Neem gerust contact op als je nog geen uitnodiging hebt.</p>';
    echo '<a class="btn g wide" href="inloggen.php">Terug naar inloggen</a>';
    echo '</div></div></body></html>';
    exit;
}

$fout = ''; $naam = ''; $email = ''; $bedrijf = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $naam = ow_clean($_POST['naam'] ?? '', 120);
    $email = mb_strtolower(ow_clean($_POST['email'] ?? '', 160));
    $bedrijf = ow_clean($_POST['bedrijf'] ?? '', 120);
    $tel = ow_clean($_POST['tel'] ?? '', 40);
    $ww = (string)($_POST['wachtwoord'] ?? '');
    $ww2 = (string)($_POST['wachtwoord2'] ?? '');
    if ($naam === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $fout = 'Vul een naam en een geldig e-mailadres in.';
    elseif (strlen($ww) < 8) $fout = 'Kies een wachtwoord van minimaal 8 tekens.';
    elseif ($ww !== $ww2) $fout = 'De twee wachtwoorden zijn niet gelijk.';
    elseif (p_klant_bij_email($email)) $fout = 'Er bestaat al een account met dit e-mailadres.';
    else {
        $klant = [
            'id' => p_id('k_'), 'naam' => $naam, 'email' => $email, 'bedrijf' => $bedrijf, 'tel' => $tel,
            'adres' => '', 'notitie' => '', 'wachtwoord' => password_hash($ww, PASSWORD_DEFAULT),
            'actief' => true, 'aangemaakt' => p_nu(), 'door' => 'zelfregistratie',
        ];
        ow_update(P_KLANTEN, function (&$d) use ($klant) { array_unshift($d, $klant); return true; }, []);
        p_log('klant:' . $klant['id'], 'account_aangemaakt', ['door' => 'zelfregistratie']);
        p_klant_inloggen($klant);
        // Beheerder op de hoogte stellen.
        if (filter_var(ow_melding_email(), FILTER_VALIDATE_EMAIL))
            ow_mail(ow_melding_email(), 'Nieuw klantaccount: ' . $naam, "Nieuw account in het klantenportaal:\n\nNaam: {$naam}\nE-mail: {$email}\nBedrijf: {$bedrijf}\n");
        header('Location: dashboard.php'); exit;
    }
}

p_head('Registreren');
echo '<div class="gate"><form class="box" method="post" novalidate>';
echo '<div class="merk"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Klantenportaal</small></span></div>';
echo '<h1>Account aanmaken<span class="dot">.</span></h1>';
echo '<p class="sub">Maak je persoonlijke omgeving aan.</p>';
if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';
echo p_csrf_veld();
echo '<div class="field"><label>Naam</label><input name="naam" type="text" required value="' . ow_h($naam) . '"></div>';
echo '<div class="field"><label>Bedrijfsnaam <span class="muted">(optioneel)</span></label><input name="bedrijf" type="text" value="' . ow_h($bedrijf) . '"></div>';
echo '<div class="field"><label>E-mailadres</label><input name="email" type="email" autocomplete="username" required value="' . ow_h($email) . '"></div>';
echo '<div class="field"><label>Telefoon <span class="muted">(optioneel)</span></label><input name="tel" type="tel"></div>';
echo '<div class="row"><div class="field"><label>Wachtwoord</label><input name="wachtwoord" type="password" autocomplete="new-password" required></div>';
echo '<div class="field"><label>Herhaal wachtwoord</label><input name="wachtwoord2" type="password" autocomplete="new-password" required></div></div>';
echo '<button class="btn wide" type="submit">Account aanmaken</button>';
echo '<div class="links"><a href="inloggen.php">Ik heb al een account</a></div>';
echo '</form></div></body></html>';
