<?php
/* Beheerder inloggen met het bestaande eigenaarswachtwoord (OctoWebs-code). */
require __DIR__ . '/admin-lib.php';
p_boot();
if (p_is_admin()) { header('Location: index.php'); exit; }

$fout = '';
$hash = p_admin_hash();
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $blok = p_geblokkeerd('admin-login');
    if ($blok > 0) {
        $fout = "Te veel pogingen. Probeer het over {$blok} minuten opnieuw.";
    } elseif ($hash === '') {
        $fout = 'Er is nog geen eigenaarscode ingesteld. Stel die eerst in via beheer.php op de website.';
    } elseif (password_verify((string)($_POST['code'] ?? ''), $hash)) {
        p_poging('admin-login', true);
        session_regenerate_id(true);
        $_SESSION['beheer_in'] = true; $_SESSION['beheer_t'] = time();
        p_log('beheer', 'inloggen');
        header('Location: index.php'); exit;
    } else {
        p_poging('admin-login', false);
        $fout = 'Onjuiste code.';
    }
}

a_head('Beheer inloggen');
echo '<div class="gate"><form class="box" method="post" novalidate>';
echo '<div class="merk"><img src="../../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Beheer · klantenportaal</small></span></div>';
echo '<h1>Beheer inloggen<span class="dot">.</span></h1>';
echo '<p class="sub">Log in met je OctoWebs-eigenaarscode (dezelfde als op beheer.php).</p>';
if (($_GET['reden'] ?? '') === 'login') echo '<div class="flash bad">Log eerst in om verder te gaan.</div>';
if (($_GET['uit'] ?? '') === '1') echo '<div class="flash ok">Je bent uitgelogd.</div>';
if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';
echo p_csrf_veld();
echo '<div class="field"><label>Eigenaarscode</label><input name="code" type="password" autocomplete="current-password" required autofocus></div>';
echo '<button class="btn wide" type="submit">Inloggen</button>';
echo '</form></div><script src="../portaal.js"></script></body></html>';
