<?php
/* ============================================================================
   OctoWebs Klantenportaal — gedeelde kern (auth, opslag, meldingen, layout).
   Dit is een UITBREIDING op de bestaande website. Het wijzigt geen bestaand
   bestand: het hergebruikt alleen beheer-lib.php (mail, opslag, CSRF, bcrypt).
   Dit bestand doet niets als je het rechtstreeks opent.
   ========================================================================== */
if (count(get_included_files()) === 1) { http_response_code(404); exit; }

require_once __DIR__ . '/../beheer-lib.php';   // hergebruik: ow_mail, ow_read/ow_update, ow_clean, ow_h, OW_* ...

/* ── Opslag (losse "tabellen" als beveiligde JSON-bestanden) ──────────────── */
const P_DIR        = OW_DATA_DIR . '/portaal';
const P_KLANTEN    = P_DIR . '/klanten.php';
const P_AANVRAGEN  = P_DIR . '/aanvragen.php';
const P_BERICHTEN  = P_DIR . '/berichten.php';
const P_MELDINGEN  = P_DIR . '/meldingen.php';
const P_DOCUMENTEN = P_DIR . '/documenten.php';
const P_STATUSLOG  = P_DIR . '/status-log.php';
const P_ACTIVITEIT = P_DIR . '/activiteit.php';
const P_RESET      = P_DIR . '/wachtwoord-reset.php';
const P_INSTELL    = P_DIR . '/instellingen.php';
const P_POGINGEN   = P_DIR . '/inlog-pogingen.php';
const P_TELLER     = P_DIR . '/teller.php';
const P_UPLOADS    = P_DIR . '/uploads';

/* ── Vaste keuzelijsten ───────────────────────────────────────────────────── */
const P_CATEGORIEEN = [
    'aanpassing' => 'Aanpassing doorgeven',
    'wijziging'  => 'Wijziging aanvragen',
    'probleem'   => 'Probleem melden',
    'vraag'      => 'Vraag stellen',
    'extra'      => 'Extra werkzaamheden aanvragen',
    'overig'     => 'Overige aanvraag',
];
const P_PRIORITEITEN = ['laag' => 'Laag', 'normaal' => 'Normaal', 'hoog' => 'Hoog', 'urgent' => 'Urgent'];

/* status => [label, bericht voor de klant]. De volgorde is tevens de voortgang. */
const P_STATUSSEN = [
    'nieuw'       => ['Nieuw ontvangen',        'We hebben je aanvraag ontvangen. Je hoort snel van ons.'],
    'behandeling' => ['In behandeling',          'Goed nieuws! We hebben je aanvraag ontvangen en zijn deze momenteel aan het beoordelen.'],
    'bezig'       => ['We zijn ermee bezig',     'We zijn gestart met het verwerken van je aanvraag. Je ontvangt automatisch een update zodra er meer informatie beschikbaar is.'],
    'wachten'     => ['Wachten op informatie',   'We hebben nog wat informatie van je nodig om verder te kunnen. Laat het ons weten via de berichten bij deze aanvraag.'],
    'ingepland'   => ['Ingepland',               'Je aanvraag is ingepland. Je ziet de details in je klantenportaal.'],
    'afgerond'    => ['Afgerond',                'Je aanvraag is afgerond! Je kunt de details en eventuele bijlagen bekijken in je klantenportaal.'],
    'geannuleerd' => ['Geannuleerd',             'Deze aanvraag is geannuleerd. Heb je nog vragen? Stuur ons gerust een bericht.'],
];
/* Statussen die als "afgehandeld" tellen (tellen niet mee als open). */
const P_STATUS_DICHT = ['afgerond', 'geannuleerd'];

/* Toegestane bijlagen bij uploads. */
const P_UPLOAD_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'csv'];
const P_UPLOAD_MAX = 10485760; // 10 MB per bestand
const P_UPLOAD_MIME = [
    'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif',
    'pdf' => 'application/pdf', 'txt' => 'text/plain', 'csv' => 'text/plain',
    'doc' => 'application/msword', 'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls' => 'application/vnd.ms-excel', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

/* ── Bootstrap: beveiligingsheaders + veilige sessie ──────────────────────── */
function p_boot(): void {
    header('X-Robots-Tag: noindex, nofollow');
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store');
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    if (session_status() !== PHP_SESSION_ACTIVE) {
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        session_name('owportaal');
        session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
        session_start();
    }
    p_init_dir();
}

function p_init_dir(): void {
    ow_init_dir();
    foreach ([P_DIR, P_UPLOADS] as $d) {
        if (!is_dir($d)) @mkdir($d, 0750, true);
        if (!file_exists("$d/.htaccess")) @file_put_contents("$d/.htaccess", "Require all denied\nDeny from all\n");
        if (!file_exists("$d/index.html")) @file_put_contents("$d/index.html", '');
    }
}

/* ── CSRF ─────────────────────────────────────────────────────────────────── */
function p_csrf(): string { if (empty($_SESSION['p_csrf'])) $_SESSION['p_csrf'] = bin2hex(random_bytes(16)); return $_SESSION['p_csrf']; }
function p_csrf_veld(): string { return '<input type="hidden" name="csrf" value="' . ow_h(p_csrf()) . '">'; }
function p_check_csrf(): void {
    if (!hash_equals($_SESSION['p_csrf'] ?? '', (string)($_POST['csrf'] ?? ''))) { http_response_code(400); exit('Verlopen of ongeldig formulier. Ga terug en probeer het opnieuw.'); }
}

/* ── Instellingen (configureerbaar vanuit de beheerdersomgeving) ───────────── */
function p_instellingen(): array {
    $std = [
        'registratie_open' => false,  // mogen klanten zichzelf registreren?
        'email_meldingen'  => true,   // e-mails versturen bij gebeurtenissen?
        'timeout_minuten'  => 30,     // automatisch uitloggen na inactiviteit
        'portaal_aan'      => true,    // portaal tijdelijk sluiten
    ];
    return array_replace($std, ow_read(P_INSTELL, []));
}
function p_instelling_zet(array $nieuw): void {
    ow_update(P_INSTELL, function (&$d) use ($nieuw) { $d = array_replace(p_instellingen(), $d, $nieuw); return true; }, []);
}

/* ── Hulp: id's en aanvraagnummers ────────────────────────────────────────── */
function p_id(string $prefix = ''): string { return $prefix . bin2hex(random_bytes(9)); }
function p_nu(): string { return date('c'); }

/* Oplopend aanvraagnummer per jaar: AANV-2026-0001 */
function p_nieuw_nummer(): string {
    $jaar = date('Y');
    $n = ow_update(P_TELLER, function (&$d) use ($jaar) { $d[$jaar] = ($d[$jaar] ?? 0) + 1; return $d[$jaar]; }, []);
    return sprintf('AANV-%s-%04d', $jaar, (int)$n);
}

/* ── Klanten ──────────────────────────────────────────────────────────────── */
function p_klanten(): array { return ow_read(P_KLANTEN, []); }
function p_klant_bij_id(string $id): ?array { foreach (p_klanten() as $k) if (($k['id'] ?? '') === $id) return $k; return null; }
function p_klant_bij_email(string $email): ?array {
    $e = mb_strtolower(trim($email));
    foreach (p_klanten() as $k) if (mb_strtolower($k['email'] ?? '') === $e) return $k;
    return null;
}

/* ── Huidige ingelogde klant (met inactiviteits-timeout) ──────────────────── */
function p_klant(): ?array {
    if (empty($_SESSION['klant_id'])) return null;
    $timeout = max(5, (int)p_instellingen()['timeout_minuten']) * 60;
    if (($_SESSION['klant_t'] ?? 0) < time() - $timeout) { p_klant_uitloggen(); return null; }
    $k = p_klant_bij_id($_SESSION['klant_id']);
    if (!$k || empty($k['actief'])) { p_klant_uitloggen(); return null; }
    $_SESSION['klant_t'] = time();
    return $k;
}
function p_klant_inloggen(array $k): void { session_regenerate_id(true); $_SESSION['klant_id'] = $k['id']; $_SESSION['klant_t'] = time(); }
function p_klant_uitloggen(): void { unset($_SESSION['klant_id'], $_SESSION['klant_t']); }

function p_vereis_klant(): array {
    $k = p_klant();
    if (!$k) { header('Location: inloggen.php?reden=login'); exit; }
    if (empty(p_instellingen()['portaal_aan'])) {
        p_head('Portaal tijdelijk gesloten');
        echo '<div class="gate"><div class="box"><div class="merk"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Klantenportaal</small></span></div>';
        echo '<h1>Even geduld<span class="dot">.</span></h1><p class="sub">Het klantenportaal is tijdelijk gesloten voor onderhoud. Probeer het later opnieuw of neem contact met ons op.</p>';
        echo '<a class="btn g wide" href="uitloggen.php">Uitloggen</a></div></div></body></html>';
        exit;
    }
    return $k;
}

/* ── Beheerder (hergebruikt het bestaande eigenaarswachtwoord) ────────────── */
function p_admin_hash(): string {
    $config = ow_read(OW_CONFIG, []);
    if (empty($config['hash']) && OW_CODE_HASH !== '') return OW_CODE_HASH;
    return (string)($config['hash'] ?? '');
}
function p_is_admin(): bool {
    if (empty($_SESSION['beheer_in'])) return false;
    if (($_SESSION['beheer_t'] ?? 0) < time() - 12 * 3600) { unset($_SESSION['beheer_in'], $_SESSION['beheer_t']); return false; }
    $_SESSION['beheer_t'] = time();
    return true;
}
function p_vereis_admin(): void {
    if (!p_is_admin()) { header('Location: inloggen.php?reden=login'); exit; }
}

/* ── Inlog-throttling (klant en beheerder) ────────────────────────────────── */
function p_geblokkeerd(string $sleutel): int {
    $d = ow_read(P_POGINGEN, []);
    $r = $d[hash('sha256', $sleutel . '|' . ow_ip())] ?? null;
    if ($r && $r['n'] >= 6 && $r['t'] > time() - 15 * 60) return (int)ceil(($r['t'] + 15 * 60 - time()) / 60);
    return 0;
}
function p_poging(string $sleutel, bool $gelukt): void {
    $key = hash('sha256', $sleutel . '|' . ow_ip());
    ow_update(P_POGINGEN, function (&$d) use ($key, $gelukt) {
        foreach ($d as $k => $r) if (($r['t'] ?? 0) < time() - 86400) unset($d[$k]);
        if ($gelukt) { unset($d[$key]); return; }
        $r = $d[$key] ?? ['n' => 0, 't' => time()];
        if ($r['t'] < time() - 15 * 60) $r['n'] = 0;
        $r['n']++; $r['t'] = time(); $d[$key] = $r;
    }, []);
}

/* ── Activiteitenlog / audittrail ─────────────────────────────────────────── */
function p_log(string $wie, string $wat, array $extra = []): void {
    ow_update(P_ACTIVITEIT, function (&$d) use ($wie, $wat, $extra) {
        array_unshift($d, ['id' => p_id(), 'wie' => $wie, 'wat' => $wat, 'extra' => $extra, 'ip' => hash('sha256', ow_ip()), 'tijd' => p_nu()]);
        if (count($d) > 5000) $d = array_slice($d, 0, 5000);
        return true;
    }, []);
}

/* ── Meldingen (in-portaal + optioneel e-mail) ────────────────────────────── */
function p_meld(string $klant_id, string $type, string $tekst, string $aanvraag_id = '', ?array $klant = null): void {
    ow_update(P_MELDINGEN, function (&$d) use ($klant_id, $type, $tekst, $aanvraag_id) {
        array_unshift($d, ['id' => p_id(), 'klant_id' => $klant_id, 'type' => $type, 'tekst' => $tekst, 'aanvraag_id' => $aanvraag_id, 'gelezen' => false, 'tijd' => p_nu()]);
        if (count($d) > 5000) $d = array_slice($d, 0, 5000);
        return true;
    }, []);
    // E-mail (best-effort; als de mailservice niet is geconfigureerd, mislukt mail() stil).
    $inst = p_instellingen();
    if (!empty($inst['email_meldingen'])) {
        $klant = $klant ?? p_klant_bij_id($klant_id);
        if ($klant && filter_var($klant['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
            p_mail_melding($klant, $type, $tekst, $aanvraag_id);
        }
    }
}
function p_meldingen_ongelezen(string $klant_id): int {
    $n = 0; foreach (ow_read(P_MELDINGEN, []) as $m) if (($m['klant_id'] ?? '') === $klant_id && empty($m['gelezen'])) $n++;
    return $n;
}

/* ── Aanvragen / berichten / status ───────────────────────────────────────── */
function p_aanvragen(): array { return ow_read(P_AANVRAGEN, []); }
function p_aanvraag_bij_id(string $id): ?array { foreach (p_aanvragen() as $a) if (($a['id'] ?? '') === $id) return $a; return null; }
function p_aanvraag_bij_nummer(string $nr): ?array { foreach (p_aanvragen() as $a) if (($a['nummer'] ?? '') === $nr) return $a; return null; }
function p_aanvragen_van(string $klant_id): array { return array_values(array_filter(p_aanvragen(), fn($a) => ($a['klant_id'] ?? '') === $klant_id)); }

function p_status_geschiedenis(string $aanvraag_id): array {
    return array_values(array_filter(ow_read(P_STATUSLOG, []), fn($r) => ($r['aanvraag_id'] ?? '') === $aanvraag_id));
}
function p_berichten_van_aanvraag(string $aanvraag_id, bool $incl_intern): array {
    $uit = [];
    foreach (ow_read(P_BERICHTEN, []) as $b) {
        if (($b['aanvraag_id'] ?? '') !== $aanvraag_id) continue;
        if (!$incl_intern && !empty($b['intern'])) continue;
        $uit[] = $b;
    }
    usort($uit, fn($x, $y) => strcmp($x['tijd'] ?? '', $y['tijd'] ?? ''));
    return $uit;
}

/* Statuswijziging + logregel + melding naar de klant. */
function p_status_wijzig(string $aanvraag_id, string $nieuw, string $door, string $extra_tekst = ''): bool {
    if (!isset(P_STATUSSEN[$nieuw])) return false;
    $klant_id = '';
    $ok = ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag_id, $nieuw, &$klant_id) {
        foreach ($d as &$a) if (($a['id'] ?? '') === $aanvraag_id) { $a['status'] = $nieuw; $a['bijgewerkt'] = p_nu(); $klant_id = $a['klant_id']; return true; }
        return false;
    }, []);
    if ($ok !== true) return false;
    ow_update(P_STATUSLOG, function (&$d) use ($aanvraag_id, $nieuw, $door, $extra_tekst) {
        array_unshift($d, ['id' => p_id(), 'aanvraag_id' => $aanvraag_id, 'status' => $nieuw, 'door' => $door, 'notitie' => $extra_tekst, 'tijd' => p_nu()]);
        return true;
    }, []);
    $a = p_aanvraag_bij_id($aanvraag_id);
    [$label, $bericht] = P_STATUSSEN[$nieuw];
    p_meld($klant_id, 'status', "Status van {$a['nummer']} is nu: {$label}. " . ($extra_tekst ?: $bericht), $aanvraag_id);
    p_log($door, 'status_wijziging', ['aanvraag' => $aanvraag_id, 'status' => $nieuw]);
    return true;
}

/* ── Bijlagen / uploads ───────────────────────────────────────────────────── */
/* Verwerkt één geüpload bestand veilig. Geeft een bijlage-record terug of null. */
function p_upload_verwerk(array $f, string $eigenaar_klant_id, string $aanvraag_id = ''): ?array {
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) return null;
    if (($f['size'] ?? 0) <= 0 || $f['size'] > P_UPLOAD_MAX) return null;
    if (!is_uploaded_file($f['tmp_name'])) return null;
    $orig = ow_clean($f['name'] ?? 'bestand', 180);
    $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
    if (!in_array($ext, P_UPLOAD_EXT, true)) return null;
    // MIME controleren tegen de extensie.
    $mime = function_exists('finfo_open') ? (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) : (P_UPLOAD_MIME[$ext] ?? '');
    $verw = P_UPLOAD_MIME[$ext] ?? '';
    $mime_ok = $mime === $verw || ($ext === 'csv' && in_array($mime, ['text/plain', 'text/csv', 'application/csv'], true))
        || (in_array($ext, ['doc', 'xls'], true) && in_array($mime, ['application/msword', 'application/vnd.ms-excel', 'application/x-ole-storage', 'application/octet-stream'], true));
    if (!$mime_ok) return null;
    p_init_dir();
    $id = p_id('f_');
    $opslag = $id . '.' . $ext;
    if (!@move_uploaded_file($f['tmp_name'], P_UPLOADS . '/' . $opslag)) return null;
    @chmod(P_UPLOADS . '/' . $opslag, 0640);
    return [
        'id' => $id, 'naam' => $orig, 'opslag' => $opslag, 'ext' => $ext, 'mime' => $verw ?: 'application/octet-stream',
        'grootte' => (int)$f['size'], 'klant_id' => $eigenaar_klant_id, 'aanvraag_id' => $aanvraag_id, 'tijd' => p_nu(),
    ];
}
/* Zoekt een bijlage op id door alle opslagplekken (aanvragen, berichten, documenten). */
function p_vind_bijlage(string $id): ?array {
    foreach (p_aanvragen() as $a) foreach (($a['bijlagen'] ?? []) as $b) if (($b['id'] ?? '') === $id) { $b['aanvraag_id'] = $b['aanvraag_id'] ?: $a['id']; $b['klant_id'] = $b['klant_id'] ?: $a['klant_id']; return $b; }
    foreach (ow_read(P_BERICHTEN, []) as $m) foreach (($m['bijlagen'] ?? []) as $b) if (($b['id'] ?? '') === $id) { $b['aanvraag_id'] = $b['aanvraag_id'] ?: ($m['aanvraag_id'] ?? ''); return $b; }
    foreach (ow_read(P_DOCUMENTEN, []) as $doc) if (($doc['id'] ?? '') === $id) return $doc;
    return null;
}
/* Mag deze klant dit bestand ophalen? */
function p_mag_bijlage(array $b, string $klant_id): bool {
    if (($b['klant_id'] ?? '') === $klant_id) return true;
    $aid = $b['aanvraag_id'] ?? '';
    if ($aid) { $a = p_aanvraag_bij_id($aid); if ($a && ($a['klant_id'] ?? '') === $klant_id) return true; }
    return false;
}
function p_bestand_grootte(int $b): string {
    if ($b < 1024) return $b . ' B';
    if ($b < 1048576) return round($b / 1024) . ' KB';
    return round($b / 1048576, 1) . ' MB';
}

/* ── E-mailsjablonen (huisstijl, platte tekst) ────────────────────────────── */
function p_basis_url(): string {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $host = $_SERVER['HTTP_HOST'] ?? 'octowebs.nl';
    $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/klantenportaal/x.php')), '/');
    $dir = preg_replace('#/beheer$#', '', $dir); // admin-map weg zodat links naar het klantdeel wijzen
    return ($https ? 'https' : 'http') . '://' . $host . $dir;
}
function p_mail_melding(array $klant, string $type, string $tekst, string $aanvraag_id): void {
    $naam = $klant['naam'] ?: 'klant';
    $voornaam = trim(explode(' ', $naam)[0]);
    $link = p_basis_url() . '/dashboard.php';
    if ($aanvraag_id && ($a = p_aanvraag_bij_id($aanvraag_id))) $link = p_basis_url() . '/aanvraag.php?nr=' . rawurlencode($a['nummer']);
    $onderwerp = 'OctoWebs klantenportaal — update';
    if ($aanvraag_id && isset($a)) $onderwerp = "OctoWebs — update over {$a['nummer']}";
    $body = "Hoi {$voornaam},\n\n{$tekst}\n\nBekijk het in je klantenportaal:\n{$link}\n\n— OctoWebs\nDit is een automatisch bericht. Reageren kan rechtstreeks in je klantenportaal.";
    ow_mail($klant['email'], $onderwerp, $body);
}

/* ── Layout / HTML-chrome (huisstijl) ─────────────────────────────────────── */
function p_head(string $titel, string $body_class = '', int $timeout_min = 0, string $css_pad = 'portaal.css', string $img_pad = '../img', string $fav_pad = '..'): void {
    $t = ow_h($titel . ' · OctoWebs klantenportaal');
    echo "<!doctype html><html lang=\"nl\"><head><meta charset=\"utf-8\">";
    echo "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">";
    echo "<meta name=\"robots\" content=\"noindex, nofollow\"><title>$t</title>";
    echo '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>';
    echo '<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">';
    echo '<link rel="stylesheet" href="' . ow_h($css_pad) . '">';
    echo '<link rel="icon" href="' . ow_h($fav_pad) . '/favicon-48.png" sizes="48x48"><link rel="icon" href="' . ow_h($fav_pad) . '/favicon-192.png" sizes="192x192">';
    $attr = $body_class ? ' class="' . ow_h($body_class) . '"' : '';
    if ($timeout_min > 0) $attr .= ' data-timeout="' . (int)$timeout_min . '"';
    echo '</head><body' . $attr . '>';
}
function p_flash_toon(): void {
    foreach (['ok' => 'ok', 'fout' => 'bad'] as $sleutel => $kleur) {
        if (!empty($_SESSION['flash_' . $sleutel])) {
            echo '<div class="flash ' . $kleur . '" role="status">' . ow_h($_SESSION['flash_' . $sleutel]) . '</div>';
            unset($_SESSION['flash_' . $sleutel]);
        }
    }
}
function p_flash(string $sleutel, string $tekst): void { $_SESSION['flash_' . $sleutel] = $tekst; }

/* Klant-navigatie. */
function p_nav(string $actief, array $klant): void {
    $n = p_meldingen_ongelezen($klant['id']);
    $items = [
        'dashboard'   => ['dashboard.php', 'Dashboard'],
        'aanvragen'   => ['aanvragen.php', 'Mijn aanvragen'],
        'nieuw'       => ['aanvraag-nieuw.php', 'Nieuwe aanvraag'],
        'documenten'  => ['documenten.php', 'Documenten'],
        'meldingen'   => ['meldingen.php', 'Meldingen'],
        'profiel'     => ['profiel.php', 'Profiel'],
    ];
    echo '<header class="p-top"><div class="p-wrap p-bar">';
    echo '<a class="p-logo" href="dashboard.php"><img src="../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>klantenportaal</small></span></a>';
    echo '<button class="p-burger" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>';
    echo '<nav class="p-nav" id="pnav">';
    foreach ($items as $k => [$href, $label]) {
        $cur = $k === $actief ? ' aria-current="page"' : '';
        $badge = ($k === 'meldingen' && $n > 0) ? '<b class="p-badge">' . $n . '</b>' : '';
        echo "<a href=\"$href\"$cur>" . ow_h($label) . "$badge</a>";
    }
    echo '<a class="p-uit" href="uitloggen.php">Uitloggen</a>';
    echo '</nav></div></header>';
    echo '<main class="p-wrap p-main">';
}
function p_voet(): void {
    echo '</main><footer class="p-foot"><div class="p-wrap">OctoWebs — een handelsnaam van Wealth by Ecom · <a href="../privacy.html">Privacy</a> · <a href="../voorwaarden.html">Voorwaarden</a> · <a href="../">Naar de website</a></div></footer>';
    echo '<script src="portaal.js"></script></body></html>';
}

/* Statuslabel als gekleurde pill. */
function p_status_pill(string $status): string {
    $label = P_STATUSSEN[$status][0] ?? $status;
    $klasse = match ($status) {
        'afgerond' => 'ok', 'geannuleerd' => 'grijs', 'wachten' => 'warn', 'nieuw' => 'blauw', default => 'bezig',
    };
    return '<span class="p-status ' . $klasse . '">' . ow_h($label) . '</span>';
}
function p_tijd_nl(string $iso): string {
    $t = strtotime($iso); if (!$t) return '';
    return date('j-n-Y H:i', $t);
}
