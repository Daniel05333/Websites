<?php
/* Ontvangt een aanvraag van het gratis-conceptformulier en slaat hem op.
   Bekijk de aanvragen op beheer.php. */
require __DIR__ . '/beheer-lib.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

function antwoord(int $code, array $body): void { http_response_code($code); echo json_encode($body); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') antwoord(405, ['ok' => false, 'fout' => 'Alleen POST']);

$raw = file_get_contents('php://input', false, null, 0, 20000);
$in = json_decode($raw ?: '', true);
if (!is_array($in)) antwoord(400, ['ok' => false, 'fout' => 'Ongeldige aanvraag']);

// Onzichtbaar veld tegen spambots: mensen laten dit leeg.
if (!empty($in['website_url'])) antwoord(200, ['ok' => true]);

$lead = [
    'id'       => bin2hex(random_bytes(8)),
    'ontvangen'=> date('c'),
    'status'   => 'nieuw',
    'bedrijf'  => ow_clean($in['bedrijf'] ?? '', 120),
    'website'  => ow_clean($in['website'] ?? '', 200),
    'plaats'   => ow_clean($in['plaats'] ?? '', 80),
    'branche'  => ow_clean($in['branche'] ?? '', 80),
    'probleem' => ow_clean($in['probleem'] ?? '', 160),
    'doelen'   => array_values(array_filter(array_map(fn($d) => ow_clean($d, 120), is_array($in['doelen'] ?? null) ? array_slice($in['doelen'], 0, 4) : []))),
    'start'    => ow_clean($in['start'] ?? '', 80),
    'pakket'   => ow_clean($in['pakket'] ?? '', 80),
    'budget'   => ow_clean($in['budget'] ?? '', 80),
    'contact'  => ow_clean($in['contact'] ?? '', 40),
    'naam'     => ow_clean($in['naam'] ?? '', 120),
    'tel'      => ow_clean($in['tel'] ?? '', 40),
    'email'    => ow_clean($in['email'] ?? '', 160),
    'notitie'  => '',
];
if ($lead['naam'] === '' || $lead['tel'] === '' || $lead['bedrijf'] === '') antwoord(422, ['ok' => false, 'fout' => 'Naam, telefoon en bedrijf zijn verplicht']);

// Maximaal 10 aanvragen per uur per bezoeker, tegen misbruik.
$ip = hash('sha256', ow_ip());
$teVaak = ow_update(OW_DATA_DIR . '/limiet.php', function (&$d) use ($ip) {
    $nu = time();
    foreach ($d as $k => $t) { $d[$k] = array_values(array_filter($t, fn($x) => $x > $nu - 3600)); if (!$d[$k]) unset($d[$k]); }
    $d[$ip] = $d[$ip] ?? [];
    if (count($d[$ip]) >= 10) return true;
    $d[$ip][] = $nu; return false;
}, []);
if ($teVaak === true) antwoord(429, ['ok' => false, 'fout' => 'Te veel aanvragen. Probeer het later opnieuw.']);

$ok = ow_update(OW_LEADS, function (&$d) use ($lead) { array_unshift($d, $lead); return true; }, []);
if ($ok !== true) antwoord(500, ['ok' => false, 'fout' => 'Opslaan mislukt']);

if (ow_melding_email() !== '') {
    $tekst = "Nieuwe aanvraag voor een gratis concept\n\n"
        . "Bedrijf: {$lead['bedrijf']}" . ($lead['plaats'] ? " ({$lead['plaats']})" : '') . "\n"
        . "Naam: {$lead['naam']}\nTelefoon: {$lead['tel']}\nE-mail: {$lead['email']}\n"
        . "Branche: {$lead['branche']}\nSituatie: {$lead['probleem']}\nDoel: " . implode(', ', $lead['doelen']) . "\n"
        . ($lead['pakket'] ? "Pakket: {$lead['pakket']}\n" : '')
        . "Starten: {$lead['start']}\nBudget: {$lead['budget']}\nContact via: {$lead['contact']}\n";
    ow_mail(ow_melding_email(), 'Nieuwe aanvraag: ' . $lead['bedrijf'], $tekst, $lead['email']);
}

antwoord(200, ['ok' => true]);
