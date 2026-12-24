<?php
/* Klantprofiel en accountinstellingen. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();
$fout = '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $actie = $_POST['actie'] ?? '';
    if ($actie === 'gegevens') {
        $naam = ow_clean($_POST['naam'] ?? '', 120);
        $bedrijf = ow_clean($_POST['bedrijf'] ?? '', 120);
        $tel = ow_clean($_POST['tel'] ?? '', 40);
        $adres = ow_clean($_POST['adres'] ?? '', 200);
        if ($naam === '') $fout = 'Vul je naam in.';
        else {
            ow_update(P_KLANTEN, function (&$d) use ($klant, $naam, $bedrijf, $tel, $adres) {
                foreach ($d as &$k) if ($k['id'] === $klant['id']) { $k['naam'] = $naam; $k['bedrijf'] = $bedrijf; $k['tel'] = $tel; $k['adres'] = $adres; }
                return true;
            }, []);
            p_log('klant:' . $klant['id'], 'profiel_bijgewerkt');
            p_flash('ok', 'Je gegevens zijn opgeslagen.');
            header('Location: profiel.php'); exit;
        }
    } elseif ($actie === 'email') {
        $nieuw = mb_strtolower(ow_clean($_POST['email'] ?? '', 160));
        $ww = (string)($_POST['huidig'] ?? '');
        if (!filter_var($nieuw, FILTER_VALIDATE_EMAIL)) $fout = 'Vul een geldig e-mailadres in.';
        elseif (!password_verify($ww, $klant['wachtwoord'] ?? '')) $fout = 'Je huidige wachtwoord klopt niet.';
        elseif (($bestaat = p_klant_bij_email($nieuw)) && $bestaat['id'] !== $klant['id']) $fout = 'Dit e-mailadres is al in gebruik.';
        else {
            ow_update(P_KLANTEN, function (&$d) use ($klant, $nieuw) { foreach ($d as &$k) if ($k['id'] === $klant['id']) $k['email'] = $nieuw; return true; }, []);
            p_log('klant:' . $klant['id'], 'email_gewijzigd');
            p_flash('ok', 'Je e-mailadres is gewijzigd.');
            header('Location: profiel.php'); exit;
        }
    } elseif ($actie === 'wachtwoord') {
        $oud = (string)($_POST['huidig'] ?? '');
        $n1 = (string)($_POST['nieuw'] ?? '');
        $n2 = (string)($_POST['nieuw2'] ?? '');
        if (!password_verify($oud, $klant['wachtwoord'] ?? '')) $fout = 'Je huidige wachtwoord klopt niet.';
        elseif (strlen($n1) < 8) $fout = 'Kies een nieuw wachtwoord van minimaal 8 tekens.';
        elseif ($n1 !== $n2) $fout = 'De nieuwe wachtwoorden zijn niet gelijk.';
        else {
            ow_update(P_KLANTEN, function (&$d) use ($klant, $n1) { foreach ($d as &$k) if ($k['id'] === $klant['id']) $k['wachtwoord'] = password_hash($n1, PASSWORD_DEFAULT); return true; }, []);
            p_log('klant:' . $klant['id'], 'wachtwoord_gewijzigd');
            p_flash('ok', 'Je wachtwoord is gewijzigd.');
            header('Location: profiel.php'); exit;
        }
    }
}

$klant = p_klant_bij_id($klant['id']); // vers ophalen
p_head('Profiel', '', (int)$inst['timeout_minuten']);
p_nav('profiel', $klant);
p_flash_toon();
if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';

echo '<section class="card pad-lg"><h1 style="font-size:1.5rem">Mijn gegevens</h1>';
echo '<form method="post" style="margin-top:14px">' . p_csrf_veld() . '<input type="hidden" name="actie" value="gegevens">';
echo '<div class="row"><div class="field"><label>Naam</label><input name="naam" type="text" required value="' . ow_h($klant['naam']) . '"></div>';
echo '<div class="field"><label>Bedrijfsnaam</label><input name="bedrijf" type="text" value="' . ow_h($klant['bedrijf'] ?? '') . '"></div></div>';
echo '<div class="row"><div class="field"><label>Telefoon</label><input name="tel" type="tel" value="' . ow_h($klant['tel'] ?? '') . '"></div>';
echo '<div class="field"><label>Adres</label><input name="adres" type="text" value="' . ow_h($klant['adres'] ?? '') . '"></div></div>';
echo '<button class="btn" type="submit">Gegevens opslaan</button></form></section>';

echo '<section class="card"><h2>E-mailadres</h2>';
echo '<p class="muted small">Huidig: <b>' . ow_h($klant['email']) . '</b></p>';
echo '<form method="post" style="margin-top:10px">' . p_csrf_veld() . '<input type="hidden" name="actie" value="email">';
echo '<div class="row"><div class="field"><label>Nieuw e-mailadres</label><input name="email" type="email" required></div>';
echo '<div class="field"><label>Huidig wachtwoord</label><input name="huidig" type="password" autocomplete="current-password" required></div></div>';
echo '<button class="btn g" type="submit">E-mailadres wijzigen</button></form></section>';

echo '<section class="card"><h2>Wachtwoord wijzigen</h2>';
echo '<form method="post" style="margin-top:10px">' . p_csrf_veld() . '<input type="hidden" name="actie" value="wachtwoord">';
echo '<div class="field"><label>Huidig wachtwoord</label><input name="huidig" type="password" autocomplete="current-password" required></div>';
echo '<div class="row"><div class="field"><label>Nieuw wachtwoord</label><input name="nieuw" type="password" autocomplete="new-password" required></div>';
echo '<div class="field"><label>Herhaal nieuw wachtwoord</label><input name="nieuw2" type="password" autocomplete="new-password" required></div></div>';
echo '<button class="btn g" type="submit">Wachtwoord wijzigen</button></form></section>';

p_voet();
