<?php
/* Klantdetail in beheer: gegevens, documenten, aanvragen. */
require __DIR__ . '/admin-lib.php';
p_boot();
p_vereis_admin();

$id = ow_clean($_GET['id'] ?? '', 40);
$klant = p_klant_bij_id($id);
if (!$klant) { http_response_code(404); a_head('Niet gevonden'); a_nav('klanten'); echo '<div class="leeg"><h3>Klant niet gevonden</h3><p><a href="klanten.php">Terug</a></p></div>'; a_voet(); exit; }
$fout = '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $actie = $_POST['actie'] ?? '';
    if ($actie === 'opslaan') {
        $naam = ow_clean($_POST['naam'] ?? '', 120);
        $email = mb_strtolower(ow_clean($_POST['email'] ?? '', 160));
        if ($naam === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $fout = 'Naam en geldig e-mailadres zijn verplicht.';
        elseif (($b = p_klant_bij_email($email)) && $b['id'] !== $id) $fout = 'Dit e-mailadres is al in gebruik.';
        else {
            $bedrijf = ow_clean($_POST['bedrijf'] ?? '', 120); $tel = ow_clean($_POST['tel'] ?? '', 40);
            $adres = ow_clean($_POST['adres'] ?? '', 200); $notitie = ow_clean($_POST['notitie'] ?? '', 2000);
            ow_update(P_KLANTEN, function (&$d) use ($id, $naam, $email, $bedrijf, $tel, $adres, $notitie) {
                foreach ($d as &$k) if ($k['id'] === $id) { $k['naam'] = $naam; $k['email'] = $email; $k['bedrijf'] = $bedrijf; $k['tel'] = $tel; $k['adres'] = $adres; $k['notitie'] = $notitie; }
                return true;
            }, []);
            p_log('beheer', 'klant_bijgewerkt', ['klant' => $id]);
            p_flash('ok', 'Klantgegevens opgeslagen.');
        }
    } elseif ($actie === 'actief') {
        ow_update(P_KLANTEN, function (&$d) use ($id) { foreach ($d as &$k) if ($k['id'] === $id) $k['actief'] = empty($k['actief']); return true; }, []);
        p_log('beheer', 'klant_actief_gewijzigd', ['klant' => $id]);
        p_flash('ok', 'Status van de klant is aangepast.');
    } elseif ($actie === 'uitnodig') {
        $token = bin2hex(random_bytes(24));
        ow_update(P_RESET, function (&$d) use ($token, $id) { $d[hash('sha256', $token)] = ['klant_id' => $id, 'verloopt' => time() + 7 * 86400]; return true; }, []);
        $link = p_basis_url() . '/wachtwoord-herstellen.php?token=' . $token;
        $voornaam = trim(explode(' ', $klant['naam'])[0]) ?: 'daar';
        ow_mail($klant['email'], 'Je OctoWebs klantenportaal', "Hoi {$voornaam},\n\nStel hier je wachtwoord in voor het klantenportaal (7 dagen geldig):\n{$link}\n\n— OctoWebs");
        p_log('beheer', 'klant_uitgenodigd', ['klant' => $id]);
        p_flash('ok', 'Uitnodiging opnieuw verstuurd.');
    } elseif ($actie === 'document') {
        if (!empty($_FILES['doc']['name'])) {
            $rec = p_upload_verwerk($_FILES['doc'], $id, ow_clean($_POST['aanvraag_id'] ?? '', 40));
            if (!$rec) $fout = 'Bestand geweigerd (type of grootte). Toegestaan: afbeeldingen, PDF, Word, Excel, tekst; max 10 MB.';
            else {
                $rec['omschrijving'] = ow_clean($_POST['omschrijving'] ?? '', 300);
                ow_update(P_DOCUMENTEN, function (&$d) use ($rec) { array_unshift($d, $rec); return true; }, []);
                p_meld($id, 'document', 'Er staat een nieuw document voor je klaar: ' . $rec['naam'], $rec['aanvraag_id'] ?? '', $klant);
                p_log('beheer', 'document_toegevoegd', ['klant' => $id, 'bestand' => $rec['id']]);
                p_flash('ok', 'Document toegevoegd en klant op de hoogte gesteld.');
            }
        } else $fout = 'Kies een bestand om te uploaden.';
    }
    if (!$fout) { header('Location: klant.php?id=' . rawurlencode($id)); exit; }
    $klant = p_klant_bij_id($id);
}

$aanvragen = p_aanvragen_van($id);
usort($aanvragen, fn($a, $b) => strcmp($b['aangemaakt'], $a['aangemaakt']));
$docs = array_values(array_filter(ow_read(P_DOCUMENTEN, []), fn($d) => ($d['klant_id'] ?? '') === $id));

a_head('Klant ' . $klant['naam']);
a_nav('klanten');
p_flash_toon();
if ($fout) echo '<div class="flash bad">' . ow_h($fout) . '</div>';
echo '<p class="small"><a href="klanten.php">← Klanten</a></p>';

echo '<section class="card"><div class="toolbar" style="justify-content:space-between"><h1 style="font-size:1.5rem">' . ow_h($klant['naam']) . '</h1>';
echo '<div class="toolbar">';
echo '<form method="post">' . p_csrf_veld() . '<input type="hidden" name="actie" value="uitnodig"><button class="btn g sm">Uitnodiging (opnieuw) sturen</button></form>';
echo '<form method="post" data-bevestig="Status van deze klant wijzigen?">' . p_csrf_veld() . '<input type="hidden" name="actie" value="actief"><button class="btn g sm">' . (empty($klant['actief']) ? 'Activeren' : 'Deactiveren') . '</button></form>';
echo '</div></div>';
echo '<form method="post" style="margin-top:12px">' . p_csrf_veld() . '<input type="hidden" name="actie" value="opslaan">';
echo '<div class="row"><div class="field"><label>Naam</label><input name="naam" required value="' . ow_h($klant['naam']) . '"></div><div class="field"><label>Bedrijf</label><input name="bedrijf" value="' . ow_h($klant['bedrijf'] ?? '') . '"></div></div>';
echo '<div class="row"><div class="field"><label>E-mail</label><input name="email" type="email" required value="' . ow_h($klant['email']) . '"></div><div class="field"><label>Telefoon</label><input name="tel" value="' . ow_h($klant['tel'] ?? '') . '"></div></div>';
echo '<div class="field"><label>Adres</label><input name="adres" value="' . ow_h($klant['adres'] ?? '') . '"></div>';
echo '<div class="field"><label>Interne notitie (niet zichtbaar voor de klant)</label><textarea name="notitie">' . ow_h($klant['notitie'] ?? '') . '</textarea></div>';
echo '<button class="btn" type="submit">Opslaan</button></form></section>';

echo '<section class="card"><h2>Document klaarzetten</h2><p class="muted small">Upload een document voor deze klant. De klant krijgt automatisch een melding.</p>';
echo '<form method="post" enctype="multipart/form-data" style="margin-top:10px">' . p_csrf_veld() . '<input type="hidden" name="actie" value="document">';
echo '<div class="field"><input name="doc" type="file" required accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></div>';
echo '<div class="row"><div class="field"><label>Omschrijving (optioneel)</label><input name="omschrijving" placeholder="Bijv. Offerte homepage"></div>';
echo '<div class="field"><label>Koppelen aan aanvraag (optioneel)</label><select name="aanvraag_id"><option value="">Geen</option>';
foreach ($aanvragen as $a) echo '<option value="' . ow_h($a['id']) . '">' . ow_h($a['nummer'] . ' — ' . $a['onderwerp']) . '</option>';
echo '</select></div></div><button class="btn g" type="submit">Document toevoegen</button></form>';
if ($docs) { echo '<hr><label>Klaargezette documenten</label><div>'; foreach ($docs as $d) echo '<a class="bijl" href="../bestand.php?id=' . ow_h(rawurlencode($d['id'])) . '">' . ow_h($d['naam']) . '</a>'; echo '</div>'; }
echo '</section>';

echo '<section class="card"><h2>Aanvragen van deze klant (' . count($aanvragen) . ')</h2><div class="grid" style="margin-top:12px">';
if (!$aanvragen) echo '<p class="muted">Nog geen aanvragen.</p>';
foreach ($aanvragen as $a) {
    echo '<a class="a-item" href="aanvraag.php?nr=' . ow_h(rawurlencode($a['nummer'])) . '"><div class="a-main"><h3>' . ow_h($a['onderwerp']) . '</h3><div class="a-meta"><span class="mono">' . ow_h($a['nummer']) . '</span><span>' . ow_h(p_tijd_nl($a['aangemaakt'])) . '</span></div></div>' . p_status_pill($a['status'] ?? 'nieuw') . '</a>';
}
echo '</div></section>';

a_voet();
