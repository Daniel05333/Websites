<?php
/* OctoWebs beheer: alleen voor de eigenaar. Inloggen met je eigen code.
   De eerste keer dat je deze pagina opent, stel je de code in. */
require __DIR__ . '/beheer-lib.php';

header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('owbeheer');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();

const STATUSSEN = ['nieuw' => 'Nieuw', 'contact' => 'Contact gehad', 'concept' => 'Concept gemaakt', 'klant' => 'Klant', 'afgewezen' => 'Geen interesse'];
const MAX_POGINGEN = 5;
const MAX_TOTAAL = 30; // verkeerde codes van alle bezoekers samen binnen 1 uur
const BLOKKEER_MIN = 15;
const SESSIE_UUR = 12;

$config = ow_read(OW_CONFIG, []);
if (empty($config['hash']) && OW_CODE_HASH !== '') $config['hash'] = OW_CODE_HASH;
$heeftCode = !empty($config['hash']);
$melding = ''; $fout = '';

function csrf(): string { if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16)); return $_SESSION['csrf']; }
function check_csrf(): void { if (!hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'] ?? '')) { http_response_code(400); exit('Verlopen formulier. Ga terug en probeer opnieuw.'); } }
function ingelogd(): bool {
    if (empty($_SESSION['in'])) return false;
    if (($_SESSION['t'] ?? 0) < time() - SESSIE_UUR * 3600) { $_SESSION = []; return false; }
    $_SESSION['t'] = time(); return true;
}
function terug(string $q = ''): void { header('Location: beheer.php' . $q); exit; }

/* Pogingen bijhouden tegen raden van de code */
function geblokkeerd(): int {
    $d = ow_read(OW_DATA_DIR . '/pogingen.php', []);
    $r = $d[hash('sha256', ow_ip())] ?? null;
    if ($r && $r['n'] >= MAX_POGINGEN && $r['t'] > time() - BLOKKEER_MIN * 60) return (int)ceil(($r['t'] + BLOKKEER_MIN * 60 - time()) / 60);
    $g = array_filter($d['_alle'] ?? [], fn($t) => $t > time() - 3600);
    if (count($g) >= MAX_TOTAAL) return (int)ceil((min($g) + 3600 - time()) / 60);
    return 0;
}
function poging(bool $gelukt): void {
    $ip = hash('sha256', ow_ip());
    ow_update(OW_DATA_DIR . '/pogingen.php', function (&$d) use ($ip, $gelukt) {
        $d['_alle'] = array_values(array_filter($d['_alle'] ?? [], fn($t) => $t > time() - 3600));
        foreach ($d as $k => $r) if ($k !== '_alle' && $r['t'] < time() - 86400) unset($d[$k]);
        if ($gelukt) { unset($d[$ip]); return; }
        $d['_alle'][] = time();
        $r = $d[$ip] ?? ['n' => 0, 't' => time()];
        if ($r['t'] < time() - BLOKKEER_MIN * 60) $r['n'] = 0;
        $r['n']++; $r['t'] = time(); $d[$ip] = $r;
    }, []);
}

$actie = $_POST['actie'] ?? '';

/* ── Code instellen (alleen de allereerste keer) ── */
if (!$heeftCode && $actie === 'instellen') {
    check_csrf();
    $c1 = (string)($_POST['code'] ?? ''); $c2 = (string)($_POST['code2'] ?? '');
    if (mb_strlen($c1) < 4) $fout = 'Kies een code van minimaal 4 tekens.';
    elseif ($c1 !== $c2) $fout = 'De twee codes zijn niet hetzelfde.';
    else {
        $gelukt = ow_update(OW_CONFIG, function (&$d) use ($c1) { if (!empty($d['hash'])) return false; $d['hash'] = password_hash($c1, PASSWORD_DEFAULT); return true; }, []);
        if ($gelukt === true) { session_regenerate_id(true); $_SESSION['in'] = true; $_SESSION['t'] = time(); terug('?welkom=1'); }
        $fout = 'Er is al een code ingesteld. Log in met die code.';
        $heeftCode = true;
    }
}

/* ── Inloggen ── */
if ($heeftCode && $actie === 'inloggen') {
    check_csrf();
    if ($min = geblokkeerd()) $fout = "Te vaak een verkeerde code. Probeer het over $min minuten opnieuw.";
    elseif (password_verify((string)($_POST['code'] ?? ''), $config['hash'])) {
        poging(true); session_regenerate_id(true); $_SESSION['in'] = true; $_SESSION['t'] = time(); terug();
    } else { poging(false); usleep(400000); $fout = ($m = geblokkeerd()) ? "Te vaak een verkeerde code. Probeer het over $m minuten opnieuw." : 'Deze code klopt niet.'; }
}

$in = $heeftCode && ingelogd();

/* ── Acties als je bent ingelogd ── */
if ($in && $actie !== '') {
    check_csrf();
    $id = (string)($_POST['id'] ?? '');
    if ($actie === 'uitloggen') { $_SESSION = []; session_destroy(); terug(); }
    if ($actie === 'status' && isset(STATUSSEN[$_POST['status'] ?? ''])) {
        ow_update(OW_LEADS, function (&$d) use ($id) { foreach ($d as &$l) if ($l['id'] === $id) $l['status'] = $_POST['status']; }, []);
        terug('#l-' . rawurlencode($id));
    }
    if ($actie === 'notitie') {
        $n = ow_clean($_POST['notitie'] ?? '', 2000);
        ow_update(OW_LEADS, function (&$d) use ($id, $n) { foreach ($d as &$l) if ($l['id'] === $id) $l['notitie'] = $n; }, []);
        terug('?opgeslagen=1#l-' . rawurlencode($id));
    }
    if ($actie === 'verwijder') {
        ow_update(OW_LEADS, function (&$d) use ($id) { $d = array_values(array_filter($d, fn($l) => $l['id'] !== $id)); }, []);
        terug('?verwijderd=1');
    }
    if ($actie === 'code') {
        $oud = (string)($_POST['oud'] ?? ''); $c1 = (string)($_POST['code'] ?? ''); $c2 = (string)($_POST['code2'] ?? '');
        if (!password_verify($oud, $config['hash'])) $fout = 'Je huidige code klopt niet.';
        elseif (mb_strlen($c1) < 4) $fout = 'Kies een nieuwe code van minimaal 4 tekens.';
        elseif ($c1 !== $c2) $fout = 'De twee nieuwe codes zijn niet hetzelfde.';
        else { ow_update(OW_CONFIG, function (&$d) use ($c1) { $d['hash'] = password_hash($c1, PASSWORD_DEFAULT); }, []); terug('?codeok=1'); }
    }

    /* ── Agenda ── */
    if ($actie === 'agenda_opslaan') {
        $dagen = [];
        foreach (OW_DAGEN as $n => $_) {
            $p = $_POST['dag'][$n] ?? [];
            $tijd = fn($k) => ow_min((string)($p[$k] ?? '')) !== null ? (string)$p[$k] : '';
            $dagen[$n] = ['aan' => !empty($p['aan']), 'van' => $tijd('van') ?: '09:00', 'tot' => $tijd('tot') ?: '17:00', 'pv' => $tijd('pv'), 'pt' => $tijd('pt')];
            if (ow_min($dagen[$n]['tot']) <= ow_min($dagen[$n]['van'])) $fout = OW_DAGEN[$n] . ': de eindtijd moet na de begintijd liggen.';
        }
        $email = trim((string)($_POST['email'] ?? ''));
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $fout = 'Dit e-mailadres klopt niet.';
        if (!$fout) {
            $kies = fn($k, $lijst, $std) => in_array((int)($_POST[$k] ?? -1), $lijst, true) ? (int)$_POST[$k] : $std;
            ow_update(OW_AGENDA, function (&$d) use ($dagen, $email, $kies) {
                $d['dagen'] = $dagen; $d['email'] = $email;
                $d['duur'] = $kies('duur', [15, 20, 30, 45, 60], 30);
                $d['buffer'] = $kies('buffer', [0, 5, 10, 15, 30], 10);
                $d['vooraf'] = $kies('vooraf', [1, 2, 4, 12, 24, 48], 12);
                $d['vooruit'] = $kies('vooruit', [7, 14, 21, 30, 60, 90], 21);
            }, []);
            if (!empty($_POST['test'])) {
                $aan = ow_melding_email();
                if ($aan === '') terug('?p=agenda&agendaok=1&geenmail=1#tijden');
                terug('?p=agenda&' . (ow_mail($aan, 'Testmail van je OctoWebs-agenda', "Het werkt! Op dit adres krijg je een mail als iemand een gesprek inplant of een aanvraag doet.\n") ? 'testok=1' : 'testfout=1') . '#tijden');
            }
            terug('?p=agenda&agendaok=1#tijden');
        }
    }
    if ($actie === 'vrij_erbij') {
        $van = (string)($_POST['van'] ?? ''); $tot = (string)($_POST['tot'] ?? '') ?: $van;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $van) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $tot) || $tot < $van) $fout = 'Kies een geldige datum.';
        else {
            ow_update(OW_AGENDA, function (&$d) use ($van, $tot) {
                $v = $d['vrij'] ?? [];
                for ($t = strtotime($van), $i = 0; $t <= strtotime($tot) && $i < 366; $t = strtotime('+1 day', $t), $i++) $v[] = date('Y-m-d', $t);
                $v = array_values(array_unique(array_filter($v, fn($x) => $x >= date('Y-m-d')))); sort($v); $d['vrij'] = $v;
            }, []);
            terug('?p=agenda&vrijok=1#vrij');
        }
    }
    if ($actie === 'vrij_weg') {
        $dag = (string)($_POST['dag'] ?? '');
        ow_update(OW_AGENDA, function (&$d) use ($dag) { $d['vrij'] = array_values(array_filter($d['vrij'] ?? [], fn($x) => $x !== $dag)); }, []);
        terug('?p=agenda#vrij');
    }
    if ($actie === 'gesprek_annuleer') {
        $a = ow_update(OW_AFSPRAKEN, function (&$d) use ($id) { foreach ($d as &$x) if ($x['id'] === $id) { $x['status'] = 'geannuleerd'; return $x; } return null; }, []);
        if ($a && !empty($_POST['mail']) && $a['email'] !== '') {
            ow_mail($a['email'], 'Je gesprek met OctoWebs is geannuleerd',
                'Hoi ' . explode(' ', $a['naam'])[0] . ",\n\nHelaas kan je gesprek van " . ow_datum_nl($a['datum']) . ' om ' . $a['tijd'] . " niet doorgaan. Sorry daarvoor!\n\nPlan gerust een nieuw moment in op onze website, of stuur ons een WhatsApp: https://wa.me/31648377004\n\nGroet,\nDaniel Tastekin\nOctoWebs\n", ow_melding_email());
        }
        terug('?p=agenda&geannuleerd=1#g-' . rawurlencode($id));
    }
    if ($actie === 'gesprek_terug') {
        ow_update(OW_AFSPRAKEN, function (&$d) use ($id) { foreach ($d as &$x) if ($x['id'] === $id) $x['status'] = 'gepland'; }, []);
        terug('?p=agenda#g-' . rawurlencode($id));
    }
    if ($actie === 'gesprek_notitie') {
        $n = ow_clean($_POST['notitie'] ?? '', 2000);
        ow_update(OW_AFSPRAKEN, function (&$d) use ($id, $n) { foreach ($d as &$x) if ($x['id'] === $id) $x['notitie'] = $n; }, []);
        terug('?p=agenda&opgeslagen=1#g-' . rawurlencode($id));
    }
    if ($actie === 'gesprek_weg') {
        ow_update(OW_AFSPRAKEN, function (&$d) use ($id) { $d = array_values(array_filter($d, fn($x) => $x['id'] !== $id)); }, []);
        terug('?p=agenda&verwijderd=2');
    }
}
$pag = ($_GET['p'] ?? $_POST['p'] ?? '') === 'agenda' ? 'agenda' : 'aanvragen';
if (in_array($actie, ['agenda_opslaan', 'vrij_erbij'], true)) $pag = 'agenda';

$leads = $in ? ow_read(OW_LEADS, []) : [];

/* ── Exporteren naar Excel (CSV) ── */
if ($in && ($_GET['export'] ?? '') === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="aanvragen-' . date('Y-m-d') . '.csv"');
    $o = fopen('php://output', 'w'); fwrite($o, "\xEF\xBB\xBF");
    fputcsv($o, ['Ontvangen', 'Status', 'Bedrijf', 'Plaats', 'Branche', 'Huidige website', 'Naam', 'Telefoon', 'E-mail', 'Contact via', 'Situatie', 'Doel', 'Starten', 'Budget', 'Notitie'], ';');
    foreach ($leads as $l) fputcsv($o, [date('d-m-Y H:i', strtotime($l['ontvangen'])), STATUSSEN[$l['status']] ?? $l['status'], $l['bedrijf'], $l['plaats'], $l['branche'], $l['website'], $l['naam'], $l['tel'], $l['email'], $l['contact'], $l['probleem'], implode(', ', $l['doelen']), $l['start'], $l['budget'], $l['notitie']], ';');
    exit;
}

if (isset($_GET['welkom'])) $melding = 'Je code is ingesteld. Bewaar hem goed: zonder deze code kom je hier niet in.';
if (isset($_GET['opgeslagen'])) $melding = 'Notitie opgeslagen.';
if (isset($_GET['verwijderd'])) $melding = 'Aanvraag verwijderd.';
if (isset($_GET['codeok'])) $melding = 'Je code is gewijzigd.';
if (isset($_GET['agendaok'])) $melding = 'Je beschikbaarheid is opgeslagen. Bezoekers zien direct de nieuwe tijden.';
if (isset($_GET['vrijok'])) $melding = 'Vrije dag(en) toegevoegd. Daarop kan niemand meer een gesprek plannen.';
if (isset($_GET['geannuleerd'])) $melding = 'Gesprek geannuleerd. De tijd is weer vrij voor anderen.';
if (($_GET['verwijderd'] ?? '') === '2') $melding = 'Gesprek verwijderd.';
if (isset($_GET['testok'])) $melding = 'Testmail verstuurd naar ' . ow_melding_email() . '. Niets ontvangen? Kijk ook in je spam.';
if (isset($_GET['geenmail'])) $fout = 'Opgeslagen, maar er is nog geen e-mailadres ingevuld voor meldingen.';
if (isset($_GET['testfout'])) $fout = 'De server kon de mail niet versturen. Vraag je hostingpartij of PHP mail() aan staat.';

$agenda = $in ? ow_agenda() : [];
$gesprekken = $in ? ow_read(OW_AFSPRAKEN, []) : [];
$komend = array_values(array_filter($gesprekken, fn($a) => $a['datum'] . ' ' . $a['tijd'] >= date('Y-m-d H:i', time() - 3600)));
$eerder = array_reverse(array_values(array_filter($gesprekken, fn($a) => $a['datum'] . ' ' . $a['tijd'] < date('Y-m-d H:i', time() - 3600))));
$nKomend = count(array_filter($komend, fn($a) => $a['status'] === 'gepland'));

$aantal = array_count_values(array_map(fn($l) => $l['status'], $leads));
function tel_nl(string $t): string { $d = preg_replace('/\D/', '', $t); if (str_starts_with($d, '00')) $d = substr($d, 2); elseif (str_starts_with($d, '0')) $d = '31' . substr($d, 1); return $d; }
function datum(string $iso): string {
    $t = strtotime($iso); $m = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    return date('j', $t) . ' ' . $m[(int)date('n', $t) - 1] . ' ' . date('Y', $t) . ', ' . date('H:i', $t);
}
?><!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>OctoWebs beheer</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>
/* Zelfde kleuren als de site (Helder). Eén kolom, kaarten per aanvraag. */
:root{
  --bg:#f5f6fb; --card:#fff; --card-2:#f8f9fd; --ink:#0b1220; --ink-2:#384155; --mute:#6b7488; --faint:#9aa2b3;
  --line:#e2e6ef; --line-2:#d3d9e6; --accent:#0b7ff2; --accent-deep:#0566d6; --accent-soft:#e7f1fe; --ok:#1f9d55; --warn:#b26a00; --bad:#c0392b;
  --f-serif:"Newsreader",Georgia,serif; --f-sans:"Inter Tight",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; --f-mono:"JetBrains Mono",ui-monospace,Menlo,monospace;
  color-scheme:light;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:400 15px/1.55 var(--f-sans);-webkit-font-smoothing:antialiased}
.wrap{max-width:62rem;margin:0 auto;padding:32px max(16px,env(safe-area-inset-right,0px)) 64px max(16px,env(safe-area-inset-left,0px))}
h1,h2{font-family:var(--f-serif);font-weight:500;letter-spacing:-.02em;margin:0;line-height:1.1}
h1{font-size:clamp(1.8rem,4vw,2.4rem)} h1 .dot{color:var(--accent)}
a{color:var(--accent)}
button,input,select,textarea{font:inherit}
.btn{display:inline-flex;align-items:center;gap:7px;padding:10px 16px;border-radius:999px;border:0;background:var(--accent);color:#fff;font-weight:600;font-size:14px;cursor:pointer;text-decoration:none}
.btn.g{background:var(--card);color:var(--ink);box-shadow:0 0 0 1px var(--line-2)}
.btn.s{padding:7px 12px;font-size:13px}
.btn.wa{background:#25d366;color:#06301a}
.btn.x{background:transparent;color:var(--bad);box-shadow:0 0 0 1px color-mix(in srgb,var(--bad) 35%,transparent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.flash{margin:18px 0 0;padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--ok) 12%,#fff);color:#145c34;font-size:14px}
.flash.f{background:color-mix(in srgb,var(--bad) 10%,#fff);color:var(--bad)}
/* inloggen */
.gate{min-height:100vh;display:grid;place-items:center;padding:24px 16px}
.gate form{width:min(400px,100%);background:var(--card);border-radius:22px;padding:32px 28px;box-shadow:0 0 0 1px var(--line),0 24px 50px -28px rgba(16,40,90,.3);display:grid;gap:14px}
.gate .logo{font:600 11px/1 var(--f-sans);letter-spacing:.2em;text-transform:uppercase;color:var(--mute)}
.gate p{margin:0;color:var(--mute);font-size:14px}
label{display:grid;gap:6px;font-weight:600;font-size:14px}
input[type=password],input[type=search],textarea{width:100%;padding:13px 14px;border-radius:12px;border:0;background:var(--card-2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line-2)}
input:focus,textarea:focus{outline:none;box-shadow:inset 0 0 0 2px var(--accent)}
.gate .btn{justify-content:center;padding:13px}
/* overzicht */
.top{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 20px}
.top p{margin:6px 0 0;color:var(--mute);font-size:14px}
.top .acts{display:flex;flex-wrap:wrap;gap:8px}
.tabs{display:flex;flex-wrap:wrap;gap:6px;margin:24px 0 12px}
.tabs button{padding:8px 13px;border-radius:999px;border:0;background:var(--card);box-shadow:0 0 0 1px var(--line);color:var(--ink-2);font-size:13.5px;cursor:pointer}
.tabs button b{font:500 12px/1 var(--f-mono);color:var(--mute);margin-left:4px}
.tabs button[aria-pressed=true]{background:var(--ink);color:#fff;box-shadow:none}
.tabs button[aria-pressed=true] b{color:#c9d2e3}
.zoek{margin-bottom:16px}
.list{display:grid;gap:14px}
.lead{background:var(--card);border-radius:18px;box-shadow:0 0 0 1px var(--line),0 10px 30px -24px rgba(16,40,90,.35);padding:18px 20px;display:grid;gap:14px;scroll-margin-top:16px}
.lead.nieuw{box-shadow:0 0 0 1.5px var(--accent),0 10px 30px -24px rgba(16,40,90,.35)}
.lh{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 14px;align-items:baseline}
.lh h2{font-size:1.35rem}
.lh time{font:500 12px/1 var(--f-mono);color:var(--faint)}
.pill{display:inline-block;margin-left:8px;padding:4px 9px;border-radius:999px;font:600 11.5px/1 var(--f-sans);vertical-align:middle;background:var(--accent-soft);color:var(--accent-deep)}
.pill.contact{background:#fff4e0;color:var(--warn)} .pill.concept{background:#efe9ff;color:#5b3fc4} .pill.klant{background:color-mix(in srgb,var(--ok) 14%,#fff);color:#167343} .pill.afgewezen{background:#f0f1f4;color:var(--mute)}
dl{margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px 20px}
dl div{min-width:0} dt{font-size:12px;color:var(--mute)} dd{margin:2px 0 0;font-weight:500;overflow-wrap:anywhere}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.row form{display:contents}
select{padding:7px 10px;border-radius:999px;border:0;background:var(--card-2);box-shadow:inset 0 0 0 1px var(--line-2);color:var(--ink);font-size:13px}
details{border-top:1px solid var(--line);padding-top:12px}
summary{cursor:pointer;font-size:13.5px;color:var(--ink-2);font-weight:600}
details form{display:grid;gap:8px;margin-top:10px}
textarea{min-height:80px;resize:vertical}
.note{font-size:13.5px;color:var(--ink-2);background:var(--card-2);border-radius:10px;padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere}
.leeg{background:var(--card);border-radius:18px;box-shadow:0 0 0 1px var(--line);padding:28px;color:var(--mute);text-align:center}
.inst{margin-top:40px}
.inst form{display:grid;gap:12px;max-width:380px;margin-top:12px}
@media (max-width:560px){.lead{padding:16px}.top .acts{width:100%}}
/* schakelaar en agenda */
.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.seg{display:inline-flex;padding:4px;border-radius:999px;background:var(--card);box-shadow:0 0 0 1px var(--line)}
.seg a{padding:9px 18px;border-radius:999px;color:var(--ink-2);text-decoration:none;font-weight:600;font-size:14px;display:flex;gap:6px;align-items:center;transition:background .2s}
.seg a[aria-current]{background:var(--ink);color:#fff}
.seg a b{font:600 11px/1 var(--f-mono);padding:3px 6px;border-radius:999px;background:var(--accent);color:#fff}
h2.sub{font-size:1.45rem;margin:38px 0 14px;scroll-margin-top:16px}
.panel{background:var(--card);border-radius:18px;box-shadow:0 0 0 1px var(--line),0 10px 30px -24px rgba(16,40,90,.35);padding:20px;display:grid;gap:16px}
.hint{margin:0;color:var(--mute);font-size:14px}
.gs-h{display:flex;gap:14px;align-items:center}
.gs-d{flex:none;width:58px;border-radius:14px;background:linear-gradient(180deg,#e8f4fe,#d4eafc);display:grid;justify-items:center;padding:7px 0;color:var(--accent-deep);line-height:1.1}
.gs-d b{font-size:22px;color:var(--ink)} .gs-d small{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em}
.gs-s{margin:4px 0 0;color:var(--mute);font-size:14px}
.gs.weg{opacity:.6}
.note.mine{background:#fff8e6}
.chk{display:flex;align-items:center;gap:8px;font-weight:500;font-size:13.5px}
.days{display:grid;gap:8px}
.day{display:grid;grid-template-columns:170px 1fr;gap:10px 16px;align-items:center;padding:12px 14px;border-radius:14px;background:var(--card-2);box-shadow:inset 0 0 0 1px var(--line)}
.day .tm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.day .tm label{font-size:12px;color:var(--mute);font-weight:500;gap:4px}
.day .off-t{display:none;color:var(--faint);font-size:14px}
.day:not(.on) .tm{display:none} .day:not(.on) .off-t{display:block}
.day.on{background:#fff;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 40%,var(--line))}
input[type=time],input[type=date],input[type=email]{width:100%;padding:9px 10px;border-radius:10px;border:0;background:#fff;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line-2);font-size:14px}
.sw{display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:600}
.sw input{position:absolute;opacity:0;width:1px;height:1px}
.sw span{flex:none;width:40px;height:24px;border-radius:999px;background:var(--line-2);position:relative;transition:background .2s}
.sw span::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
.sw input:checked + span{background:var(--accent)} .sw input:checked + span::after{transform:translateX(16px)}
.sw input:focus-visible + span{outline:2px solid var(--accent);outline-offset:2px}
.opts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.opts label{font-size:13px} .opts select{border-radius:10px;padding:9px 10px;font-size:14px}
.mail{max-width:460px} .mail small{font-weight:400;color:var(--mute);font-size:12.5px}
.vrij-f{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end} .vrij-f label{font-size:13px} .vrij-f small{font-weight:400;color:var(--mute)}
.chips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.chips li{display:flex;align-items:center;gap:4px;padding:5px 6px 5px 12px;border-radius:999px;background:#fdeceb;color:var(--bad);font-size:13px;font-weight:600}
.chips form{display:contents} .chips button{border:0;background:none;color:inherit;font-size:17px;line-height:1;cursor:pointer;width:22px;height:22px;border-radius:50%}
.chips button:hover{background:rgba(192,57,43,.12)}
.past{margin-top:26px;display:block} .past summary{border:0}
.pl{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px;font-size:14px}
.pl time{color:var(--mute);font:500 12.5px/1 var(--f-mono);margin-right:6px} .pl span{color:var(--mute)}
@media (max-width:700px){.day{grid-template-columns:1fr}.day .tm{grid-template-columns:1fr 1fr}.opts{grid-template-columns:1fr 1fr}.seg a{padding:9px 14px}}
</style>
</head>
<body>
<?php if (!$heeftCode || !$in): ?>
<div class="gate">
  <form method="post" autocomplete="off">
    <span class="logo">OctoWebs beheer</span>
    <?php if (!$heeftCode): ?>
      <h1>Stel je code in<span class="dot">.</span></h1>
      <p>Dit doe je één keer. Met deze code log je voortaan in om je aanvragen en agenda te zien. Kies minimaal 4 tekens.</p>
      <label>Nieuwe code<input type="password" name="code" id="code" minlength="4" required autofocus autocomplete="new-password"></label>
      <label>Herhaal de code<input type="password" name="code2" id="code2" minlength="4" required autocomplete="new-password"></label>
      <input type="hidden" name="actie" value="instellen">
    <?php else: ?>
      <h1>Inloggen<span class="dot">.</span></h1>
      <p>Vul je code in om je aanvragen en je agenda te bekijken.</p>
      <label>Code<input type="password" name="code" id="code" inputmode="numeric" required autofocus autocomplete="current-password"></label>
      <input type="hidden" name="actie" value="inloggen">
    <?php endif; ?>
    <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>">
    <?php if ($fout): ?><div class="flash f" role="alert"><?= ow_h($fout) ?></div><?php endif; ?>
    <button class="btn" type="submit"><?= $heeftCode ? 'Inloggen' : 'Code opslaan' ?></button>
  </form>
</div>
<?php else: ?>
<div class="wrap">
  <div class="bar">
    <nav class="seg" aria-label="Onderdelen">
      <a href="beheer.php"<?= $pag === 'aanvragen' ? ' aria-current="page"' : '' ?>>Aanvragen<?php if (!empty($aantal['nieuw'])): ?> <b><?= (int)$aantal['nieuw'] ?></b><?php endif; ?></a>
      <a href="beheer.php?p=agenda"<?= $pag === 'agenda' ? ' aria-current="page"' : '' ?>>Agenda<?php if ($nKomend): ?> <b><?= $nKomend ?></b><?php endif; ?></a>
    </nav>
    <form method="post"><input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><button class="btn g s" name="actie" value="uitloggen">Uitloggen</button></form>
  </div>
  <?php if ($melding): ?><div class="flash" role="status"><?= ow_h($melding) ?></div><?php endif; ?>
  <?php if ($fout): ?><div class="flash f" role="alert"><?= ow_h($fout) ?></div><?php endif; ?>

<?php if ($pag === 'agenda'): ?>
  <div class="top" style="margin-top:22px">
    <div>
      <h1>Agenda<span class="dot">.</span></h1>
      <p><?= $nKomend ?> komende gesprek<?= $nKomend === 1 ? '' : 'ken' ?> · bezoekers plannen in op <a href="gesprek-plannen.html" target="_blank" rel="noopener">gesprek-plannen.html</a></p>
    </div>
    <div class="acts"><a class="btn g s" href="beheer.php?p=agenda">Vernieuwen</a></div>
  </div>

  <h2 class="sub">Komende gesprekken</h2>
  <?php if (!$komend): ?>
    <div class="leeg">Nog geen gesprekken gepland. Zodra iemand een tijd kiest, staat het gesprek hier en krijg je een mail.</div>
  <?php else: ?>
    <div class="list">
    <?php foreach ($komend as $a): $tel = tel_nl($a['tel']); $weg = $a['status'] === 'geannuleerd'; $t = strtotime($a['datum']); ?>
      <article class="lead gs<?= $weg ? ' weg' : '' ?>" id="g-<?= ow_h($a['id']) ?>">
        <div class="gs-h">
          <div class="gs-d" aria-hidden="true"><small><?= ow_h(mb_substr(OW_DAGEN[(int)date('N', $t)], 0, 2)) ?></small><b><?= date('j', $t) ?></b><small><?= ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'][(int)date('n', $t) - 1] ?></small></div>
          <div>
            <h2><?= ow_h($a['tijd']) ?> · <?= ow_h($a['bedrijf'] ?: $a['naam']) ?><?php if ($weg): ?><span class="pill afgewezen">Geannuleerd</span><?php elseif ($a['datum'] === date('Y-m-d')): ?><span class="pill">Vandaag</span><?php endif; ?></h2>
            <p class="gs-s"><?= ow_h(ucfirst(ow_datum_nl($a['datum']))) ?>, <?= ow_h($a['tijd']) ?> tot <?= date('H:i', strtotime($a['datum'] . ' ' . $a['tijd']) + $a['duur'] * 60) ?> · <?= ow_h($a['vorm']) ?></p>
          </div>
        </div>
        <dl>
          <div><dt>Naam</dt><dd><?= ow_h($a['naam']) ?></dd></div>
          <div><dt>Telefoon</dt><dd><?= ow_h($a['tel']) ?></dd></div>
          <?php if ($a['email']): ?><div><dt>E-mail</dt><dd><?= ow_h($a['email']) ?></dd></div><?php endif; ?>
          <?php if ($a['website']): ?><div><dt>Website</dt><dd><?= ow_h($a['website']) ?></dd></div><?php endif; ?>
          <div><dt>Onderwerp</dt><dd><?= ow_h($a['onderwerp']) ?></dd></div>
        </dl>
        <?php if ($a['vraag']): ?><div class="note"><?= ow_h($a['vraag']) ?></div><?php endif; ?>
        <?php if ($a['notitie']): ?><div class="note mine"><?= ow_h($a['notitie']) ?></div><?php endif; ?>
        <div class="row">
          <?php if ($tel): ?>
            <a class="btn s" href="tel:+<?= ow_h($tel) ?>">Bellen</a>
            <a class="btn wa s" href="https://wa.me/<?= ow_h($tel) ?>?text=<?= rawurlencode('Hoi ' . explode(' ', $a['naam'])[0] . ', met Daniel van OctoWebs over ons gesprek van ' . ow_datum_nl($a['datum']) . ' om ' . $a['tijd'] . '.') ?>" target="_blank" rel="noopener">WhatsApp</a>
          <?php endif; ?>
          <?php if ($a['email']): ?><a class="btn g s" href="mailto:<?= ow_h($a['email']) ?>">Mailen</a><?php endif; ?>
        </div>
        <details>
          <summary>Notitie · <?= $weg ? 'terugzetten' : 'annuleren' ?> · verwijderen</summary>
          <form method="post">
            <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="gesprek_notitie"><input type="hidden" name="id" value="<?= ow_h($a['id']) ?>">
            <textarea name="notitie" aria-label="Notitie" placeholder="Bijvoorbeeld: wil een webshop, offerte sturen"><?= ow_h($a['notitie']) ?></textarea>
            <div class="row"><button class="btn s">Notitie opslaan</button></div>
          </form>
          <?php if ($weg): ?>
          <form method="post"><input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="gesprek_terug"><input type="hidden" name="id" value="<?= ow_h($a['id']) ?>"><div class="row"><button class="btn g s">Toch weer inplannen</button></div></form>
          <?php else: ?>
          <form method="post" onsubmit="return confirmDel(this)">
            <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="gesprek_annuleer"><input type="hidden" name="id" value="<?= ow_h($a['id']) ?>">
            <?php if ($a['email']): ?><label class="chk"><input type="checkbox" name="mail" value="1" checked> Stuur <?= ow_h(explode(' ', $a['naam'])[0]) ?> een mail dat het niet doorgaat</label><?php endif; ?>
            <div class="row"><button class="btn x s">Gesprek annuleren</button></div>
          </form>
          <?php endif; ?>
          <form method="post" onsubmit="return confirmDel(this)">
            <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="gesprek_weg"><input type="hidden" name="id" value="<?= ow_h($a['id']) ?>">
            <div class="row"><button class="btn x s">Helemaal verwijderen</button></div>
          </form>
        </details>
      </article>
    <?php endforeach; ?>
    </div>
  <?php endif; ?>

  <h2 class="sub" id="tijden">Wanneer ben je beschikbaar?</h2>
  <form method="post" class="panel av" autocomplete="off">
    <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="agenda_opslaan">
    <p class="hint">Zet de dagen aan waarop mensen je kunnen bellen en kies je tijden. Een pauze is optioneel: in die tijd kan niemand plannen.</p>
    <div class="days">
    <?php foreach (OW_DAGEN as $n => $naam): $d = $agenda['dagen'][$n]; ?>
      <div class="day<?= $d['aan'] ? ' on' : '' ?>">
        <label class="sw"><input type="checkbox" name="dag[<?= $n ?>][aan]" value="1"<?= $d['aan'] ? ' checked' : '' ?> onchange="this.closest('.day').classList.toggle('on',this.checked)"><span aria-hidden="true"></span><b><?= $naam ?></b></label>
        <div class="tm">
          <label>Van<input type="time" name="dag[<?= $n ?>][van]" value="<?= ow_h($d['van']) ?>" step="300"></label>
          <label>Tot<input type="time" name="dag[<?= $n ?>][tot]" value="<?= ow_h($d['tot']) ?>" step="300"></label>
          <label>Pauze van<input type="time" name="dag[<?= $n ?>][pv]" value="<?= ow_h($d['pv']) ?>" step="300"></label>
          <label>Pauze tot<input type="time" name="dag[<?= $n ?>][pt]" value="<?= ow_h($d['pt']) ?>" step="300"></label>
        </div>
        <span class="off-t">Niet beschikbaar</span>
      </div>
    <?php endforeach; ?>
    </div>
    <div class="opts">
      <?php $sel = function ($naam, $label, $opties, $waarde) { echo '<label>' . $label . '<select name="' . $naam . '">'; foreach ($opties as $v => $t) echo '<option value="' . $v . '"' . ((int)$waarde === $v ? ' selected' : '') . '>' . $t . '</option>'; echo '</select></label>'; }; ?>
      <?php $sel('duur', 'Duur van een gesprek', [15 => '15 minuten', 20 => '20 minuten', 30 => '30 minuten', 45 => '45 minuten', 60 => '1 uur'], $agenda['duur']); ?>
      <?php $sel('buffer', 'Pauze tussen gesprekken', [0 => 'Geen', 5 => '5 minuten', 10 => '10 minuten', 15 => '15 minuten', 30 => '30 minuten'], $agenda['buffer']); ?>
      <?php $sel('vooraf', 'Minimaal vooraf plannen', [1 => '1 uur', 2 => '2 uur', 4 => '4 uur', 12 => '12 uur', 24 => '1 dag', 48 => '2 dagen'], $agenda['vooraf']); ?>
      <?php $sel('vooruit', 'Hoe ver vooruit', [7 => '1 week', 14 => '2 weken', 21 => '3 weken', 30 => '1 maand', 60 => '2 maanden', 90 => '3 maanden'], $agenda['vooruit']); ?>
    </div>
    <label class="mail">Meldingen naar dit e-mailadres<input type="email" name="email" value="<?= ow_h($agenda['email']) ?>" placeholder="jij@voorbeeld.nl"><small>Hier krijg je een mail met agenda-uitnodiging als iemand een gesprek plant. Ook nieuwe aanvragen voor een gratis concept komen hier binnen.</small></label>
    <div class="row"><button class="btn">Beschikbaarheid opslaan</button><button class="btn g" name="test" value="1">Opslaan en testmail sturen</button></div>
  </form>

  <h2 class="sub" id="vrij">Vrije dagen en vakantie</h2>
  <div class="panel">
    <p class="hint">Ben je een dag of een week weg? Blokkeer die datums, dan kan niemand er een gesprek plannen.</p>
    <form method="post" class="vrij-f">
      <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="vrij_erbij">
      <label>Van<input type="date" name="van" min="<?= date('Y-m-d') ?>" required></label>
      <label>Tot en met (optioneel)<input type="date" name="tot" min="<?= date('Y-m-d') ?>"></label>
      <button class="btn s">Blokkeren</button>
    </form>
    <?php $vrij = array_values(array_filter($agenda['vrij'], fn($x) => $x >= date('Y-m-d'))); if ($vrij): ?>
    <ul class="chips">
      <?php foreach ($vrij as $v): ?>
        <li><?= ow_h(ucfirst(ow_datum_nl($v))) ?><form method="post"><input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="vrij_weg"><input type="hidden" name="dag" value="<?= ow_h($v) ?>"><button aria-label="<?= ow_h(ow_datum_nl($v)) ?> weer vrijgeven" title="Weer vrijgeven">×</button></form></li>
      <?php endforeach; ?>
    </ul>
    <?php endif; ?>
  </div>

  <?php if ($eerder): ?>
  <details class="panel past">
    <summary>Eerdere gesprekken (<?= count($eerder) ?>)</summary>
    <ul class="pl">
      <?php foreach (array_slice($eerder, 0, 100) as $a): ?><li><time><?= ow_h(ucfirst(ow_datum_nl($a['datum']))) ?>, <?= ow_h($a['tijd']) ?></time> <b><?= ow_h($a['bedrijf'] ?: $a['naam']) ?></b> <span><?= ow_h($a['naam']) ?> · <?= ow_h($a['tel']) ?><?= $a['status'] === 'geannuleerd' ? ' · geannuleerd' : '' ?></span></li><?php endforeach; ?>
    </ul>
  </details>
  <?php endif; ?>

<?php else: ?>
  <div class="top" style="margin-top:22px">
    <div>
      <h1>Aanvragen gratis concept<span class="dot">.</span></h1>
      <p><?= count($leads) ?> in totaal · <?= (int)($aantal['nieuw'] ?? 0) ?> nieuw</p>
    </div>
    <div class="acts">
      <a class="btn g s" href="beheer.php">Vernieuwen</a>
      <?php if ($leads): ?><a class="btn g s" href="beheer.php?export=csv">Download voor Excel</a><?php endif; ?>
    </div>
  </div>

  <?php if (!$leads): ?>
    <div class="leeg" style="margin-top:24px">Er zijn nog geen aanvragen. Zodra iemand het formulier op je website invult, staat de aanvraag hier.</div>
  <?php else: ?>
    <div class="tabs" id="tabs" role="group" aria-label="Filter op status">
      <button type="button" data-f="" aria-pressed="true">Alles <b><?= count($leads) ?></b></button>
      <?php foreach (STATUSSEN as $k => $v): if (empty($aantal[$k])) continue; ?>
        <button type="button" data-f="<?= ow_h($k) ?>" aria-pressed="false"><?= ow_h($v) ?> <b><?= (int)$aantal[$k] ?></b></button>
      <?php endforeach; ?>
    </div>
    <div class="zoek"><input type="search" id="zoek" placeholder="Zoek op naam, bedrijf, plaats of telefoon" aria-label="Zoeken"></div>
    <div class="list" id="list">
    <?php foreach ($leads as $l): $tel = tel_nl($l['tel']); ?>
      <article class="lead <?= ow_h($l['status']) ?>" id="l-<?= ow_h($l['id']) ?>" data-s="<?= ow_h($l['status']) ?>" data-q="<?= ow_h(mb_strtolower($l['naam'] . ' ' . $l['bedrijf'] . ' ' . $l['plaats'] . ' ' . $l['tel'] . ' ' . $l['email'] . ' ' . $l['branche'])) ?>">
        <div class="lh">
          <h2><?= ow_h($l['bedrijf']) ?><span class="pill <?= ow_h($l['status']) ?>"><?= ow_h(STATUSSEN[$l['status']] ?? $l['status']) ?></span></h2>
          <time datetime="<?= ow_h($l['ontvangen']) ?>"><?= ow_h(datum($l['ontvangen'])) ?></time>
        </div>
        <dl>
          <div><dt>Naam</dt><dd><?= ow_h($l['naam']) ?></dd></div>
          <div><dt>Telefoon</dt><dd><?= ow_h($l['tel']) ?></dd></div>
          <?php if ($l['email']): ?><div><dt>E-mail</dt><dd><?= ow_h($l['email']) ?></dd></div><?php endif; ?>
          <div><dt>Wil contact via</dt><dd><?= ow_h($l['contact'] === 'Bel me' ? 'Bellen' : ($l['contact'] ?: '–')) ?></dd></div>
          <div><dt>Branche</dt><dd><?= ow_h($l['branche'] ?: '–') ?></dd></div>
          <?php if ($l['plaats']): ?><div><dt>Plaats</dt><dd><?= ow_h($l['plaats']) ?></dd></div><?php endif; ?>
          <?php if ($l['website']): ?><div><dt>Huidige website</dt><dd><?= ow_h($l['website']) ?></dd></div><?php endif; ?>
          <div><dt>Situatie</dt><dd><?= ow_h($l['probleem'] ?: '–') ?></dd></div>
          <div><dt>Doel</dt><dd><?= ow_h(implode(', ', $l['doelen']) ?: '–') ?></dd></div>
          <div><dt>Starten</dt><dd><?= ow_h($l['start'] ?: '–') ?></dd></div>
          <div><dt>Budget</dt><dd><?= ow_h($l['budget'] ?: '–') ?></dd></div>
        </dl>
        <?php if ($l['notitie']): ?><div class="note"><?= ow_h($l['notitie']) ?></div><?php endif; ?>
        <div class="row">
          <?php if ($tel): ?>
            <a class="btn s" href="tel:+<?= ow_h($tel) ?>">Bellen</a>
            <a class="btn wa s" href="https://wa.me/<?= ow_h($tel) ?>?text=<?= rawurlencode('Hoi ' . explode(' ', $l['naam'])[0] . ', met Daniel van OctoWebs. Bedankt voor je aanvraag voor een gratis websiteconcept voor ' . $l['bedrijf'] . '!') ?>" target="_blank" rel="noopener">WhatsApp</a>
          <?php endif; ?>
          <?php if ($l['email']): ?><a class="btn g s" href="mailto:<?= ow_h($l['email']) ?>">Mailen</a><?php endif; ?>
          <form method="post">
            <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="status"><input type="hidden" name="id" value="<?= ow_h($l['id']) ?>">
            <select name="status" aria-label="Status" onchange="this.form.submit()">
              <?php foreach (STATUSSEN as $k => $v): ?><option value="<?= ow_h($k) ?>"<?= $l['status'] === $k ? ' selected' : '' ?>><?= ow_h($v) ?></option><?php endforeach; ?>
            </select>
            <noscript><button class="btn g s">Opslaan</button></noscript>
          </form>
        </div>
        <details>
          <summary><?= $l['notitie'] ? 'Notitie aanpassen' : 'Notitie toevoegen' ?> · verwijderen</summary>
          <form method="post">
            <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="notitie"><input type="hidden" name="id" value="<?= ow_h($l['id']) ?>">
            <textarea name="notitie" aria-label="Notitie" placeholder="Bijvoorbeeld: gebeld op dinsdag, concept volgende week sturen"><?= ow_h($l['notitie']) ?></textarea>
            <div class="row"><button class="btn s">Notitie opslaan</button></div>
          </form>
          <form method="post" onsubmit="return confirmDel(this)">
            <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="verwijder"><input type="hidden" name="id" value="<?= ow_h($l['id']) ?>">
            <div class="row" style="margin-top:6px"><button class="btn x s">Aanvraag verwijderen</button></div>
          </form>
        </details>
      </article>
    <?php endforeach; ?>
    </div>
    <div class="leeg" id="geen" hidden style="margin-top:14px">Geen aanvragen gevonden.</div>
  <?php endif; ?>
<?php endif; ?>

  <section class="inst">
    <details>
      <summary>Code wijzigen</summary>
      <form method="post" autocomplete="off">
        <input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><input type="hidden" name="actie" value="code">
        <label>Huidige code<input type="password" name="oud" required autocomplete="current-password"></label>
        <label>Nieuwe code<input type="password" name="code" minlength="4" required autocomplete="new-password"></label>
        <label>Herhaal nieuwe code<input type="password" name="code2" minlength="4" required autocomplete="new-password"></label>
        <div class="row"><button class="btn s">Code wijzigen</button></div>
      </form>
    </details>
  </section>
</div>
<script>
/* Bevestigen voor verwijderen: eerste klik vraagt, tweede klik verwijdert */
function confirmDel(f) { const b = f.querySelector("button"); if (b.dataset.ok) return true; b.dataset.ok = "1"; b.textContent = "Klik nogmaals om te verwijderen"; return false; }
/* Filteren en zoeken */
(() => {
  const list = document.getElementById("list"); if (!list) return;
  const items = [...list.children], tabs = document.getElementById("tabs"), zoek = document.getElementById("zoek"), geen = document.getElementById("geen");
  let f = "";
  const run = () => { const q = zoek.value.trim().toLowerCase(); let n = 0; items.forEach(a => { const on = (!f || a.dataset.s === f) && (!q || a.dataset.q.includes(q)); a.hidden = !on; if (on) n++; }); geen.hidden = n > 0; };
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; f = b.dataset.f; tabs.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); run(); });
  zoek.addEventListener("input", run);
})();
</script>
<?php endif; ?>
</body>
</html>
