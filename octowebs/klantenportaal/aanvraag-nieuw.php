<?php
/* Nieuwe aanvraag / wijzigingsverzoek indienen. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();

$fout = '';
$in = ['onderwerp' => '', 'categorie' => '', 'omschrijving' => '', 'datum' => '', 'prioriteit' => 'normaal'];
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $in['onderwerp'] = ow_clean($_POST['onderwerp'] ?? '', 140);
    $in['categorie'] = (string)($_POST['categorie'] ?? '');
    $in['omschrijving'] = ow_clean($_POST['omschrijving'] ?? '', 4000);
    $in['datum'] = preg_match('/^\d{4}-\d{2}-\d{2}$/', $_POST['datum'] ?? '') ? $_POST['datum'] : '';
    $in['prioriteit'] = isset(P_PRIORITEITEN[$_POST['prioriteit'] ?? '']) ? $_POST['prioriteit'] : 'normaal';

    if ($in['onderwerp'] === '' || $in['omschrijving'] === '' || !isset(P_CATEGORIEEN[$in['categorie']])) {
        $fout = 'Vul een onderwerp, een categorie en een omschrijving in.';
    } else {
        // Bijlagen verwerken (max 6).
        $bijlagen = [];
        if (!empty($_FILES['bijlagen']['name'][0])) {
            $n = min(6, count($_FILES['bijlagen']['name']));
            for ($i = 0; $i < $n; $i++) {
                $f = ['name' => $_FILES['bijlagen']['name'][$i], 'type' => $_FILES['bijlagen']['type'][$i], 'tmp_name' => $_FILES['bijlagen']['tmp_name'][$i], 'error' => $_FILES['bijlagen']['error'][$i], 'size' => $_FILES['bijlagen']['size'][$i]];
                if (($f['error'] ?? 4) === UPLOAD_ERR_NO_FILE) continue;
                $rec = p_upload_verwerk($f, $klant['id']);
                if ($rec === null) { $fout = 'Een bijlage is geweigerd. Toegestaan: afbeeldingen, PDF, Word, Excel of tekst, max 10 MB per bestand.'; break; }
                $bijlagen[] = $rec;
            }
        }
        if (!$fout) {
            $nummer = p_nieuw_nummer();
            $id = p_id('a_');
            $aanvraag = [
                'id' => $id, 'nummer' => $nummer, 'klant_id' => $klant['id'],
                'onderwerp' => $in['onderwerp'], 'categorie' => $in['categorie'], 'omschrijving' => $in['omschrijving'],
                'gewenste_datum' => $in['datum'], 'prioriteit' => $in['prioriteit'], 'status' => 'nieuw',
                'toegewezen' => '', 'bijlagen' => $bijlagen, 'aangemaakt' => p_nu(), 'bijgewerkt' => p_nu(),
            ];
            ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag) { array_unshift($d, $aanvraag); return true; }, []);
            ow_update(P_STATUSLOG, function (&$d) use ($id) {
                array_unshift($d, ['id' => p_id(), 'aanvraag_id' => $id, 'status' => 'nieuw', 'door' => 'klant', 'notitie' => 'Aanvraag ingediend', 'tijd' => p_nu()]);
                return true;
            }, []);
            // Bevestiging voor de klant (portaal + e-mail).
            p_meld($klant['id'], 'bevestiging', "Je aanvraag {$nummer} is ontvangen. We nemen hem zo snel mogelijk in behandeling.", $id, $klant);
            // Beheerder op de hoogte stellen.
            if (filter_var(ow_melding_email(), FILTER_VALIDATE_EMAIL)) {
                $cat = P_CATEGORIEEN[$in['categorie']];
                ow_mail(ow_melding_email(), "Nieuwe aanvraag {$nummer}: {$in['onderwerp']}",
                    "Nieuwe aanvraag in het klantenportaal.\n\nKlant: {$klant['naam']}" . ($klant['bedrijf'] ? " ({$klant['bedrijf']})" : '') . "\nNummer: {$nummer}\nCategorie: {$cat}\nPrioriteit: " . P_PRIORITEITEN[$in['prioriteit']] . ($in['datum'] ? "\nGewenste datum: {$in['datum']}" : '') . "\n\n{$in['omschrijving']}\n\nOpen in beheer: " . p_basis_url() . "/beheer/aanvraag.php?nr=" . rawurlencode($nummer),
                    $klant['email']);
            }
            p_log('klant:' . $klant['id'], 'aanvraag_ingediend', ['aanvraag' => $id, 'nummer' => $nummer]);
            p_flash('ok', "Je aanvraag {$nummer} is ontvangen. Je ontvangt automatisch updates over de voortgang.");
            header('Location: aanvraag.php?nr=' . rawurlencode($nummer)); exit;
        }
    }
}

p_head('Nieuwe aanvraag', '', (int)$inst['timeout_minuten']);
p_nav('nieuw', $klant);
p_flash_toon();

echo '<section class="card pad-lg">';
echo '<h1>Nieuwe aanvraag indienen<span class="dot">.</span></h1>';
echo '<p class="muted">Geef eenvoudig een aanpassing, wijziging of vraag door. Je hoeft niet te bellen of te mailen — je volgt alles hier in je portaal.</p>';
if ($fout) echo '<div class="flash bad" style="margin-top:14px">' . ow_h($fout) . '</div>';

echo '<form id="nieuw-form" method="post" enctype="multipart/form-data" style="margin-top:18px">';
echo p_csrf_veld();

echo '<div class="field"><label for="onderwerp">Onderwerp</label><input id="onderwerp" name="onderwerp" type="text" maxlength="140" required value="' . ow_h($in['onderwerp']) . '" placeholder="Bijv. Openingstijden aanpassen"></div>';

echo '<div class="field"><label>Categorie</label><div class="tiles">';
foreach (P_CATEGORIEEN as $k => $label) {
    $chk = $in['categorie'] === $k ? ' checked' : '';
    echo '<label class="tile"><input type="radio" name="categorie" value="' . ow_h($k) . '"' . $chk . '>' . ow_h($label) . '</label>';
}
echo '</div></div>';

echo '<div class="field"><label for="omschrijving">Uitgebreide omschrijving</label><textarea id="omschrijving" name="omschrijving" maxlength="4000" required placeholder="Beschrijf zo duidelijk mogelijk wat je wilt aanpassen of aanvragen.">' . ow_h($in['omschrijving']) . '</textarea></div>';

echo '<div class="row"><div class="field"><label for="datum">Gewenste uitvoeringsdatum <span class="muted">(optioneel)</span></label><input id="datum" name="datum" type="date" value="' . ow_h($in['datum']) . '"></div>';
echo '<div class="field"><label for="prioriteit">Prioriteit</label><select id="prioriteit" name="prioriteit">';
foreach (P_PRIORITEITEN as $k => $label) echo '<option value="' . ow_h($k) . '"' . ($in['prioriteit'] === $k ? ' selected' : '') . '>' . ow_h($label) . '</option>';
echo '</select></div></div>';

echo '<div class="field"><label for="bijlagen">Bijlagen <span class="muted">(optioneel — afbeeldingen, PDF, Word, Excel; max 6 bestanden, 10 MB elk)</span></label><input id="bijlagen" name="bijlagen[]" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></div>';

echo '<div class="row" style="margin-top:6px"><button class="btn" type="submit">Aanvraag verzenden</button><a class="btn g" href="aanvragen.php">Annuleren</a></div>';
echo '</form></section>';

p_voet();
