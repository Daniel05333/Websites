<?php
/* Nieuw wachtwoord instellen via de herstel-link. */
require __DIR__ . '/portaal-lib.php';
p_boot();

function reset_record(string $token): ?array {
    if (!preg_match('/^[a-f0-9]{48}$/', $token)) return null;
    $d = ow_read(P_RESET, []);
    $r = $d[hash('sha256', $token)] ?? null;
    if (!$r || ($r['verloopt'] ?? 0) < time()) return null;
    return $r;
}

$token = ow_clean($_GET['token'] ?? ($_POST['token'] ?? ''), 60);
$rec = reset_record($token);
$fout = '';

if ($rec && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $ww = (string)($_POST['wachtwoord'] ?? '');
    $ww2 = (string)($_POST['wachtwoord2'] ?? '');
    if (strlen($ww) < 8) $fout = 'Kies een wachtwoord van minimaal 8 tekens.';
    elseif ($ww !== $ww2) $fout = 'De twee wachtwoorden zijn niet gelijk.';
    else {
        ow_update(P_KLANTEN, function (&$d) use ($rec, $ww) {
            foreach ($d as &$k) if (($k['id'] ?? '') === $rec['klant_id']) { $k['wachtwoord'] = password_hash($ww, PASSWORD_DEFAULT); return true; }
            return false;
        }, []);
        ow_update(P_RESET, function (&$d) use ($token) { unset($d[hash('sha256', $token)]); return true; }, []);
        p_log('klant:' . $rec['klant_id'], 'wachtwoord_hersteld');
        header('Location: inloggen.php?hersteld=1'); exit;
    }
}

p_head('Wachtwoord opnieuw instellen');
echo '<div class="gate"><form class="box" method="post" novalidate>';
echo '<div class="merk"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Klantenportaal</small></span></div>';
echo '<h1>Nieuw wachtwoord<span class="dot">.</span></h1>';
if (!$rec) {
    echo '<p class="sub">Deze link is verlopen of ongeldig. Vraag een nieuwe herstel-link aan.</p>';
    echo '<a class="btn g wide" href="wachtwoord-vergeten.php">Nieuwe link aanvragen</a>';
} else {
    echo '<p class="sub">Kies een nieuw wachtwoord voor je account.</p>';
    if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';
    echo p_csrf_veld();
    echo '<input type="hidden" name="token" value="' . ow_h($token) . '">';
    echo '<div class="field"><label>Nieuw wachtwoord</label><input name="wachtwoord" type="password" autocomplete="new-password" required></div>';
    echo '<div class="field"><label>Herhaal wachtwoord</label><input name="wachtwoord2" type="password" autocomplete="new-password" required></div>';
    echo '<button class="btn wide" type="submit">Wachtwoord opslaan</button>';
}
echo '</form></div></body></html>';
