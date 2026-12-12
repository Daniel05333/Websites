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
}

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
</style>
</head>
<body>
<?php if (!$heeftCode || !$in): ?>
<div class="gate">
  <form method="post" autocomplete="off">
    <span class="logo">OctoWebs beheer</span>
    <?php if (!$heeftCode): ?>
      <h1>Stel je code in<span class="dot">.</span></h1>
      <p>Dit doe je één keer. Met deze code log je voortaan in om je aanvragen te zien. Kies minimaal 4 tekens.</p>
      <label>Nieuwe code<input type="password" name="code" id="code" minlength="4" required autofocus autocomplete="new-password"></label>
      <label>Herhaal de code<input type="password" name="code2" id="code2" minlength="4" required autocomplete="new-password"></label>
      <input type="hidden" name="actie" value="instellen">
    <?php else: ?>
      <h1>Inloggen<span class="dot">.</span></h1>
      <p>Vul je code in om de aanvragen voor een gratis concept te bekijken.</p>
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
  <div class="top">
    <div>
      <h1>Aanvragen gratis concept<span class="dot">.</span></h1>
      <p><?= count($leads) ?> in totaal · <?= (int)($aantal['nieuw'] ?? 0) ?> nieuw</p>
    </div>
    <div class="acts">
      <a class="btn g s" href="beheer.php">Vernieuwen</a>
      <?php if ($leads): ?><a class="btn g s" href="beheer.php?export=csv">Download voor Excel</a><?php endif; ?>
      <form method="post"><input type="hidden" name="csrf" value="<?= ow_h(csrf()) ?>"><button class="btn g s" name="actie" value="uitloggen">Uitloggen</button></form>
    </div>
  </div>
  <?php if ($melding): ?><div class="flash" role="status"><?= ow_h($melding) ?></div><?php endif; ?>
  <?php if ($fout): ?><div class="flash f" role="alert"><?= ow_h($fout) ?></div><?php endif; ?>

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
