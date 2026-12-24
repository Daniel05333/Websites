<?php
/* Beveiligde download. Alleen de eigenaar (klant) of een beheerder krijgt het bestand.
   Bestanden staan in een niet-openbare map; dit is de enige route ernaartoe. */
require __DIR__ . '/portaal-lib.php';
p_boot();

$id = ow_clean($_GET['id'] ?? '', 40);
$b = $id ? p_vind_bijlage($id) : null;
if (!$b) { http_response_code(404); exit('Bestand niet gevonden.'); }

$admin = p_is_admin();
$klant = p_klant();
if (!$admin && (!$klant || !p_mag_bijlage($b, $klant['id']))) { http_response_code(403); exit('Geen toegang tot dit bestand.'); }

$pad = realpath(P_UPLOADS . '/' . ($b['opslag'] ?? ''));
$basis = realpath(P_UPLOADS);
if (!$pad || !$basis || strncmp($pad, $basis, strlen($basis)) !== 0 || !is_file($pad)) { http_response_code(404); exit('Bestand niet gevonden.'); }

p_log(($admin ? 'beheer' : 'klant:' . $klant['id']), 'download', ['bijlage' => $id]);
header('Content-Type: ' . ($b['mime'] ?? 'application/octet-stream'));
header('Content-Disposition: attachment; filename="' . preg_replace('/[^\w.\- ]+/u', '_', $b['naam'] ?? 'bestand') . '"');
header('Content-Length: ' . filesize($pad));
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');
readfile($pad);
exit;
