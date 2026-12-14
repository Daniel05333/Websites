<?php
/* Gedeelde functies voor aanvraag-opslaan.php en beheer.php.
   Dit bestand doet niets als je het direct opent. */
if (count(get_included_files()) === 1) { http_response_code(404); exit; }

/* ── Instellingen ─────────────────────────────────────────────── */
// Optioneel: je e-mailadres voor meldingen. Makkelijker: vul het in op beheer.php → Agenda.
// Laat leeg ('') als je alleen de beheerpagina wilt gebruiken.
const OW_MELDING_EMAIL = '';

// Je inlogcode, versleuteld opgeslagen (niet de code zelf). Wijzig je code via beheer.php → Code wijzigen.
const OW_CODE_HASH = '$2y$10$NZY9fK8Rsr..V48kB.muvuU1JVXyXJVtSNjq/wfozxuBNLCWT8mzq';
/* ──────────────────────────────────────────────────────────────── */

const OW_DATA_DIR = __DIR__ . '/octowebs-data';
const OW_LEADS = OW_DATA_DIR . '/aanvragen.php';
const OW_CONFIG = OW_DATA_DIR . '/instellingen.php';
const OW_GUARD = "<?php http_response_code(404); exit; ?>\n";

function ow_init_dir(): void {
    if (!is_dir(OW_DATA_DIR)) @mkdir(OW_DATA_DIR, 0750, true);
    $ht = OW_DATA_DIR . '/.htaccess';
    if (!file_exists($ht)) @file_put_contents($ht, "Require all denied\nDeny from all\n");
    $ix = OW_DATA_DIR . '/index.html';
    if (!file_exists($ix)) @file_put_contents($ix, '');
}

/* Leest een beveiligd JSON-bestand (eerste regel is een PHP-slot). */
function ow_read(string $file, $default) {
    if (!is_file($file)) return $default;
    $raw = file_get_contents($file);
    if ($raw === false) return $default;
    if (strncmp($raw, OW_GUARD, strlen(OW_GUARD)) === 0) $raw = substr($raw, strlen(OW_GUARD));
    $v = json_decode($raw, true);
    return is_array($v) ? $v : $default;
}

/* Past een beveiligd JSON-bestand aan met een slot, zodat twee aanvragen tegelijk niets overschrijven. */
function ow_update(string $file, callable $fn, $default) {
    ow_init_dir();
    $fh = fopen($file, 'c+');
    if (!$fh) return false;
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    if ($raw !== '' && strncmp($raw, OW_GUARD, strlen(OW_GUARD)) === 0) $raw = substr($raw, strlen(OW_GUARD));
    $data = $raw === '' ? $default : json_decode($raw, true);
    if (!is_array($data)) $data = $default;
    $result = $fn($data);
    ftruncate($fh, 0); rewind($fh);
    fwrite($fh, OW_GUARD . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
    fflush($fh); flock($fh, LOCK_UN); fclose($fh);
    return $result;
}

function ow_ip(): string { return $_SERVER['REMOTE_ADDR'] ?? 'onbekend'; }

function ow_clean($v, int $max = 200): string {
    if (!is_string($v)) return '';
    $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '');
    return mb_substr($v, 0, $max);
}

function ow_h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

/* ── Agenda: gesprekken inplannen (gesprek-plannen.html, afspraak.php, beheer.php) ── */
date_default_timezone_set('Europe/Amsterdam');
const OW_AGENDA = OW_DATA_DIR . '/agenda.php';       // je beschikbaarheid
const OW_AFSPRAKEN = OW_DATA_DIR . '/afspraken.php'; // geplande gesprekken
const OW_DAGEN = [1 => 'Maandag', 2 => 'Dinsdag', 3 => 'Woensdag', 4 => 'Donderdag', 5 => 'Vrijdag', 6 => 'Zaterdag', 7 => 'Zondag'];

/* Je instellingen, aangevuld met standaardwaarden. Tijden per dag: [van, tot, pauze-van, pauze-tot]. */
function ow_agenda(): array {
    $std = [
        'dagen' => [
            1 => ['aan' => true, 'van' => '09:00', 'tot' => '17:00', 'pv' => '12:00', 'pt' => '13:00'],
            2 => ['aan' => true, 'van' => '09:00', 'tot' => '17:00', 'pv' => '12:00', 'pt' => '13:00'],
            3 => ['aan' => true, 'van' => '09:00', 'tot' => '17:00', 'pv' => '12:00', 'pt' => '13:00'],
            4 => ['aan' => true, 'van' => '09:00', 'tot' => '17:00', 'pv' => '12:00', 'pt' => '13:00'],
            5 => ['aan' => true, 'van' => '09:00', 'tot' => '15:00', 'pv' => '12:00', 'pt' => '13:00'],
            6 => ['aan' => false, 'van' => '10:00', 'tot' => '14:00', 'pv' => '', 'pt' => ''],
            7 => ['aan' => false, 'van' => '10:00', 'tot' => '14:00', 'pv' => '', 'pt' => ''],
        ],
        'duur' => 30,        // minuten per gesprek
        'buffer' => 10,      // minuten tussen twee gesprekken
        'vooraf' => 12,      // minimaal zoveel uur van tevoren boeken
        'vooruit' => 21,     // zoveel dagen vooruit te boeken
        'vrij' => [],        // geblokkeerde datums (Y-m-d)
        'email' => '',       // hier krijg je de meldingen
    ];
    $c = ow_read(OW_AGENDA, []);
    $c = array_replace($std, $c);
    foreach ($std['dagen'] as $k => $d) $c['dagen'][$k] = array_replace($d, $c['dagen'][$k] ?? []);
    return $c;
}

/* E-mailadres voor meldingen: eerst wat je in beheer.php invult, anders de instelling bovenaan dit bestand. */
function ow_melding_email(): string {
    $e = ow_agenda()['email'] ?? '';
    return filter_var($e, FILTER_VALIDATE_EMAIL) ? $e : OW_MELDING_EMAIL;
}

function ow_min(string $hhmm): ?int { return preg_match('/^([01]\d|2[0-3]):([0-5]\d)$/', $hhmm, $m) ? (int)$m[1] * 60 + (int)$m[2] : null; }

/* Alle vrije tijden: ['2026-12-15' => ['09:00', '09:40', ...], ...] */
function ow_vrije_tijden(array $c, array $afspraken): array {
    $bezet = [];
    foreach ($afspraken as $a) if (($a['status'] ?? '') !== 'geannuleerd') $bezet[$a['datum']][] = [ow_min($a['tijd']), ow_min($a['tijd']) + (int)$a['duur']];
    $duur = max(10, (int)$c['duur']); $buf = max(0, (int)$c['buffer']);
    $vanaf = time() + max(0, (int)$c['vooraf']) * 3600;
    $uit = [];
    for ($i = 0; $i <= (int)$c['vooruit']; $i++) {
        $t = strtotime("today +$i day"); $dag = date('Y-m-d', $t); $d = $c['dagen'][(int)date('N', $t)] ?? null;
        if (!$d || empty($d['aan']) || in_array($dag, $c['vrij'], true)) continue;
        $van = ow_min($d['van']); $tot = ow_min($d['tot']); $pv = ow_min($d['pv'] ?? ''); $pt = ow_min($d['pt'] ?? '');
        if ($van === null || $tot === null) continue;
        $blok = $bezet[$dag] ?? [];
        // Een pauze splitst de dag in twee delen; na de pauze begin je weer op de hele tijd.
        $delen = ($pv !== null && $pt !== null && $pv > $van && $pt > $pv && $pt < $tot) ? [[$van, $pv], [$pt, $tot]] : [[$van, $tot]];
        $lijst = [];
        foreach ($delen as [$s, $e]) for ($m = $s; $m + $duur <= $e; $m += $duur + $buf) {
            if (strtotime($dag) + $m * 60 < $vanaf) continue;
            $vrij = true;
            foreach ($blok as [$b1, $b2]) if ($m < $b2 + $buf && $m + $duur + $buf > $b1) { $vrij = false; break; }
            if ($vrij) $lijst[] = sprintf('%02d:%02d', intdiv($m, 60), $m % 60);
        }
        if ($lijst) $uit[$dag] = $lijst;
    }
    return $uit;
}

function ow_datum_nl(string $ymd): string {
    $t = strtotime($ymd); $m = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
    return mb_strtolower(OW_DAGEN[(int)date('N', $t)]) . ' ' . date('j', $t) . ' ' . $m[(int)date('n', $t) - 1];
}

/* Stuurt een mail. Met $ics komt er een agenda-uitnodiging bij, zodat je het gesprek met één klik in je agenda zet. */
function ow_mail(string $aan, string $onderwerp, string $tekst, string $replyTo = '', string $ics = ''): bool {
    if (!filter_var($aan, FILTER_VALIDATE_EMAIL)) return false;
    $host = preg_replace('/^www\./', '', strtolower(preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['SERVER_NAME'] ?? 'octowebs.nl'))) ?: 'octowebs.nl';
    $h = "From: OctoWebs <noreply@$host>\r\nMIME-Version: 1.0\r\n";
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $h .= "Reply-To: $replyTo\r\n";
    $sub = '=?UTF-8?B?' . base64_encode($onderwerp) . '?=';
    if ($ics === '') return @mail($aan, $sub, $tekst, $h . 'Content-Type: text/plain; charset=UTF-8');
    $b = 'ow' . bin2hex(random_bytes(8));
    $body = "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($tekst))
        . "--$b\r\nContent-Type: text/calendar; charset=UTF-8; method=PUBLISH; name=\"gesprek.ics\"\r\nContent-Disposition: attachment; filename=\"gesprek.ics\"\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($ics))
        . "--$b--";
    return @mail($aan, $sub, $body, $h . "Content-Type: multipart/mixed; boundary=\"$b\"");
}

function ow_ics(array $a, string $titel, string $omschrijving): string {
    $esc = fn($s) => str_replace(["\\", "\n", ',', ';'], ["\\\\", "\\n", '\\,', '\;'], $s);
    $start = strtotime($a['datum'] . ' ' . $a['tijd']); $eind = $start + (int)$a['duur'] * 60;
    return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//OctoWebs//Gesprek//NL\r\nMETHOD:PUBLISH\r\nBEGIN:VEVENT\r\nUID:{$a['id']}@octowebs.nl\r\nDTSTAMP:" . gmdate('Ymd\THis\Z')
        . "\r\nDTSTART:" . gmdate('Ymd\THis\Z', $start) . "\r\nDTEND:" . gmdate('Ymd\THis\Z', $eind)
        . "\r\nSUMMARY:" . $esc($titel) . "\r\nDESCRIPTION:" . $esc($omschrijving) . "\r\nBEGIN:VALARM\r\nTRIGGER:-PT15M\r\nACTION:DISPLAY\r\nDESCRIPTION:" . $esc($titel) . "\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
}
