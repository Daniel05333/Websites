<?php
/* Gesprekken inplannen.
   GET  → vrije tijden volgens je beschikbaarheid (in te stellen op beheer.php → Agenda).
   POST → plant een gesprek in, slaat het op en stuurt je een mail. */
require __DIR__ . '/beheer-lib.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

function antwoord(int $code, array $body): void { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE); exit; }

const ONDERWERPEN = ['Nieuwe website', 'Website verbeteren', 'Meer boekingen of bestellingen', 'Systeem op maat', 'Branding of social media', 'Foto en video', 'Iets anders'];
const VORMEN = ['Telefoon', 'Videocall', 'WhatsApp-videobellen'];

$c = ow_agenda();
$methode = $_SERVER['REQUEST_METHOD'] ?? '';

if ($methode === 'GET') {
    antwoord(200, ['ok' => true, 'duur' => (int)$c['duur'], 'tijden' => ow_vrije_tijden($c, ow_read(OW_AFSPRAKEN, []))]);
}
if ($methode !== 'POST') antwoord(405, ['ok' => false, 'fout' => 'Niet toegestaan']);

$raw = file_get_contents('php://input', false, null, 0, 20000);
$in = json_decode($raw ?: '', true);
if (!is_array($in)) antwoord(400, ['ok' => false, 'fout' => 'Ongeldige aanvraag']);
if (!empty($in['website_url'])) antwoord(200, ['ok' => true]); // spambot

$a = [
    'id'        => bin2hex(random_bytes(8)),
    'gemaakt'   => date('c'),
    'status'    => 'gepland',
    'datum'     => ow_clean($in['datum'] ?? '', 10),
    'tijd'      => ow_clean($in['tijd'] ?? '', 5),
    'duur'      => (int)$c['duur'],
    'vorm'      => in_array($in['vorm'] ?? '', VORMEN, true) ? $in['vorm'] : 'Telefoon',
    'onderwerp' => in_array($in['onderwerp'] ?? '', ONDERWERPEN, true) ? $in['onderwerp'] : 'Iets anders',
    'naam'      => ow_clean($in['naam'] ?? '', 120),
    'bedrijf'   => ow_clean($in['bedrijf'] ?? '', 120),
    'website'   => ow_clean($in['website'] ?? '', 200),
    'tel'       => ow_clean($in['tel'] ?? '', 40),
    'email'     => ow_clean($in['email'] ?? '', 160),
    'vraag'     => ow_clean($in['vraag'] ?? '', 1200),
    'notitie'   => '',
];
if ($a['naam'] === '' || $a['tel'] === '') antwoord(422, ['ok' => false, 'fout' => 'Vul je naam en telefoonnummer in.']);
if ($a['email'] !== '' && !filter_var($a['email'], FILTER_VALIDATE_EMAIL)) antwoord(422, ['ok' => false, 'fout' => 'Dit e-mailadres klopt niet.']);
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $a['datum']) || ow_min($a['tijd']) === null) antwoord(422, ['ok' => false, 'fout' => 'Kies een dag en tijd.']);

// Maximaal 5 boekingen per uur per bezoeker.
$ip = hash('sha256', ow_ip());
$teVaak = ow_update(OW_DATA_DIR . '/limiet-agenda.php', function (&$d) use ($ip) {
    $nu = time();
    foreach ($d as $k => $t) { $d[$k] = array_values(array_filter($t, fn($x) => $x > $nu - 3600)); if (!$d[$k]) unset($d[$k]); }
    $d[$ip] = $d[$ip] ?? [];
    if (count($d[$ip]) >= 5) return true;
    $d[$ip][] = $nu; return false;
}, []);
if ($teVaak === true) antwoord(429, ['ok' => false, 'fout' => 'Te veel pogingen. Probeer het later opnieuw of stuur ons een WhatsApp.']);

// Opslaan met een slot: we kijken pas op het laatste moment of de tijd nog vrij is, zodat niemand dubbel boekt.
$gelukt = ow_update(OW_AFSPRAKEN, function (&$d) use ($a, $c) {
    $vrij = ow_vrije_tijden($c, $d);
    if (!in_array($a['tijd'], $vrij[$a['datum']] ?? [], true)) return false;
    $d[] = $a;
    usort($d, fn($x, $y) => strcmp($x['datum'] . $x['tijd'], $y['datum'] . $y['tijd']));
    return true;
}, []);
if ($gelukt !== true) antwoord(409, ['ok' => false, 'fout' => 'Deze tijd is net door iemand anders gekozen. Kies een andere tijd.', 'tijden' => ow_vrije_tijden($c, ow_read(OW_AFSPRAKEN, []))]);

$wanneer = ow_datum_nl($a['datum']) . ' om ' . $a['tijd'];
$eind = date('H:i', strtotime($a['datum'] . ' ' . $a['tijd']) + $a['duur'] * 60);

$aan = ow_melding_email();
if ($aan !== '') {
    $tekst = "Er is een gesprek ingepland via je website.\n\n"
        . "Wanneer: $wanneer tot $eind ({$a['duur']} minuten)\nHoe: {$a['vorm']}\nOnderwerp: {$a['onderwerp']}\n\n"
        . "Naam: {$a['naam']}\nBedrijf: " . ($a['bedrijf'] ?: '-') . "\nWebsite: " . ($a['website'] ?: '-') . "\nTelefoon: {$a['tel']}\nE-mail: " . ($a['email'] ?: '-') . "\n\n"
        . "Vraag of toelichting:\n" . ($a['vraag'] ?: '-') . "\n\n"
        . "Bekijk of annuleer het gesprek op beheer.php → Agenda.\nIn de bijlage staat een agenda-uitnodiging: open hem om het gesprek in je agenda te zetten.\n";
    $omschr = "{$a['vorm']} met {$a['naam']}" . ($a['bedrijf'] ? " ({$a['bedrijf']})" : '') . "\nTelefoon: {$a['tel']}\nOnderwerp: {$a['onderwerp']}\n{$a['vraag']}";
    ow_mail($aan, 'Nieuw gesprek: ' . ($a['bedrijf'] ?: $a['naam']) . ', ' . $wanneer, $tekst, $a['email'],
        ow_ics($a, 'Gesprek ' . ($a['bedrijf'] ?: $a['naam']) . ' (' . $a['vorm'] . ')', $omschr));
}
if ($a['email'] !== '') {
    $voornaam = explode(' ', $a['naam'])[0];
    $tekst = "Hoi $voornaam,\n\nBedankt! Je gesprek met OctoWebs staat gepland.\n\n"
        . "Wanneer: $wanneer tot $eind\nHoe: {$a['vorm']}" . ($a['vorm'] === 'Telefoon' ? " (we bellen je op {$a['tel']})" : " (je krijgt van ons de link of een bericht op {$a['tel']})") . "\nOnderwerp: {$a['onderwerp']}\n\n"
        . "Kom je toch niet uit? Laat het ons even weten via WhatsApp: https://wa.me/31648377004\n\nTot dan!\nDaniel Tastekin\nOctoWebs\n";
    ow_mail($a['email'], 'Je gesprek met OctoWebs: ' . $wanneer, $tekst, $aan,
        ow_ics($a, 'Gesprek met OctoWebs (' . $a['vorm'] . ')', "Onderwerp: {$a['onderwerp']}\nVragen? WhatsApp 06 48 37 70 04"));
}

antwoord(200, ['ok' => true, 'wanneer' => $wanneer, 'eind' => $eind, 'vorm' => $a['vorm']]);
