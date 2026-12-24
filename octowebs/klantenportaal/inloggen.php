<?php
/* Klant inloggen met e-mailadres en wachtwoord. */
require __DIR__ . '/portaal-lib.php';
p_boot();
if (p_klant()) { header('Location: dashboard.php'); exit; }

$inst = p_instellingen();
$fout = '';
$email = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $email = ow_clean($_POST['email'] ?? '', 160);
    $wachtwoord = (string)($_POST['wachtwoord'] ?? '');
    $blok = p_geblokkeerd('klant-login');
    if ($blok > 0) {
        $fout = "Te veel inlogpogingen. Probeer het over {$blok} minuten opnieuw.";
    } else {
        $k = p_klant_bij_email($email);
        if ($k && !empty($k['actief']) && !empty($k['wachtwoord']) && password_verify($wachtwoord, $k['wachtwoord'])) {
            p_poging('klant-login', true);
            p_klant_inloggen($k);
            p_log('klant:' . $k['id'], 'inloggen');
            $next = preg_match('/^[a-z0-9_\-]+\.php$/i', $_GET['next'] ?? '') ? $_GET['next'] : 'dashboard.php';
            header('Location: ' . $next);
            exit;
        }
        p_poging('klant-login', false);
        $fout = 'E-mailadres of wachtwoord klopt niet.';
    }
}

p_head('Inloggen');
echo '<div class="gate"><form class="box" method="post" novalidate>';
echo '<div class="merk"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Klantenportaal</small></span></div>';
echo '<h1>Welkom terug<span class="dot">.</span></h1>';
echo '<p class="sub">Log in om je aanvragen, berichten en bestanden te bekijken.</p>';
if (($_GET['reden'] ?? '') === 'login') echo '<div class="flash bad">Log eerst in om verder te gaan.</div>';
if (($_GET['uit'] ?? '') === '1') echo '<div class="flash ok">Je bent uitgelogd.</div>';
if (($_GET['hersteld'] ?? '') === '1') echo '<div class="flash ok">Je wachtwoord is aangepast. Log in met je nieuwe wachtwoord.</div>';
if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';
echo p_csrf_veld();
echo '<div class="field"><label for="email">E-mailadres</label><input id="email" name="email" type="email" autocomplete="username" required value="' . ow_h($email) . '"></div>';
echo '<div class="field"><label for="ww">Wachtwoord</label><input id="ww" name="wachtwoord" type="password" autocomplete="current-password" required></div>';
echo '<button class="btn wide" type="submit">Inloggen</button>';
echo '<div class="links"><a href="wachtwoord-vergeten.php">Wachtwoord vergeten?</a>';
if (!empty($inst['registratie_open'])) echo '<a href="registreren.php">Account aanmaken</a>';
echo '</div>';
echo '</form></div>';
echo '<script src="portaal.js"></script></body></html>';
