<?php
/* Wachtwoord vergeten: stuurt een herstel-link per e-mail. */
require __DIR__ . '/portaal-lib.php';
p_boot();

$klaar = false; $fout = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $email = mb_strtolower(ow_clean($_POST['email'] ?? '', 160));
    $blok = p_geblokkeerd('reset');
    if ($blok > 0) {
        $fout = "Te veel verzoeken. Probeer het over {$blok} minuten opnieuw.";
    } else {
        p_poging('reset', false); // elk verzoek telt mee tegen misbruik
        $k = p_klant_bij_email($email);
        if ($k && !empty($k['actief'])) {
            $token = bin2hex(random_bytes(24));
            ow_update(P_RESET, function (&$d) use ($token, $k) {
                foreach ($d as $h => $r) if (($r['verloopt'] ?? 0) < time()) unset($d[$h]); // oude opruimen
                $d[hash('sha256', $token)] = ['klant_id' => $k['id'], 'verloopt' => time() + 3600];
                return true;
            }, []);
            $link = p_basis_url() . '/wachtwoord-herstellen.php?token=' . $token;
            $voornaam = trim(explode(' ', $k['naam'])[0]) ?: 'daar';
            ow_mail($k['email'], 'Wachtwoord opnieuw instellen — OctoWebs',
                "Hoi {$voornaam},\n\nJe hebt gevraagd om je wachtwoord opnieuw in te stellen. Klik op de onderstaande link (1 uur geldig):\n\n{$link}\n\nHeb je dit niet aangevraagd? Dan kun je deze e-mail negeren.\n\n— OctoWebs");
            p_log('klant:' . $k['id'], 'wachtwoord_reset_aangevraagd');
        }
        $klaar = true; // altijd dezelfde melding (geen adres-verklikking)
    }
}

p_head('Wachtwoord vergeten');
echo '<div class="gate"><form class="box" method="post" novalidate>';
echo '<div class="merk"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Klantenportaal</small></span></div>';
echo '<h1>Wachtwoord vergeten<span class="dot">?</span></h1>';
if ($klaar) {
    echo '<p class="sub">Als dit e-mailadres bij ons bekend is, ontvang je binnen enkele minuten een e-mail met een link om je wachtwoord opnieuw in te stellen.</p>';
    echo '<a class="btn g wide" href="inloggen.php">Terug naar inloggen</a>';
} else {
    echo '<p class="sub">Vul je e-mailadres in, dan sturen we je een link om een nieuw wachtwoord in te stellen.</p>';
    if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';
    echo p_csrf_veld();
    echo '<div class="field"><label>E-mailadres</label><input name="email" type="email" autocomplete="username" required></div>';
    echo '<button class="btn wide" type="submit">Stuur herstel-link</button>';
    echo '<div class="links"><a href="inloggen.php">Terug naar inloggen</a></div>';
}
echo '</form></div></body></html>';
