<?php
/* Beheer: één aanvraag verwerken. */
require __DIR__ . '/admin-lib.php';
p_boot();
p_vereis_admin();

$nr = ow_clean($_GET['nr'] ?? '', 40);
$aanvraag = p_aanvraag_bij_nummer($nr);
if (!$aanvraag) { http_response_code(404); a_head('Niet gevonden'); a_nav('aanvragen'); echo '<div class="leeg"><h3>Aanvraag niet gevonden</h3><p><a href="aanvragen.php">Terug</a></p></div>'; a_voet(); exit; }
$klant = p_klant_bij_id($aanvraag['klant_id']);

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    p_check_csrf();
    $actie = $_POST['actie'] ?? '';
    if ($actie === 'status') {
        $nieuw = (string)($_POST['status'] ?? '');
        $notitie = ow_clean($_POST['notitie'] ?? '', 1000);
        if (isset(P_STATUSSEN[$nieuw])) p_status_wijzig($aanvraag['id'], $nieuw, 'beheer', $notitie);
        p_flash('ok', 'Status bijgewerkt en klant op de hoogte gesteld.');
    } elseif ($actie === 'toewijzen') {
        $mw = ow_clean($_POST['medewerker'] ?? '', 80);
        ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag, $mw) { foreach ($d as &$a) if ($a['id'] === $aanvraag['id']) $a['toegewezen'] = $mw; return true; }, []);
        p_flash('ok', 'Aanvraag toegewezen.');
    } elseif ($actie === 'reactie' || $actie === 'intern') {
        $intern = $actie === 'intern';
        $tekst = ow_clean($_POST['tekst'] ?? '', 4000);
        $bijlagen = [];
        if (!$intern && !empty($_FILES['bijlage']['name'])) { $rec = p_upload_verwerk($_FILES['bijlage'], $aanvraag['klant_id'], $aanvraag['id']); if ($rec) $bijlagen[] = $rec; }
        if ($tekst !== '' || $bijlagen) {
            ow_update(P_BERICHTEN, function (&$d) use ($aanvraag, $tekst, $intern, $bijlagen) {
                array_unshift($d, ['id' => p_id(), 'aanvraag_id' => $aanvraag['id'], 'van' => 'beheer', 'intern' => $intern, 'tekst' => $tekst, 'bijlagen' => $bijlagen, 'tijd' => p_nu()]);
                return true;
            }, []);
            ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag, $intern) { foreach ($d as &$a) if ($a['id'] === $aanvraag['id']) { $a['bijgewerkt'] = p_nu(); if (!$intern) $a['klant_ongelezen'] = true; } return true; }, []);
            if (!$intern) p_meld($aanvraag['klant_id'], 'reactie', 'Er is een nieuwe reactie op je aanvraag ' . $aanvraag['nummer'] . '.', $aanvraag['id'], $klant);
            p_log('beheer', $intern ? 'interne_notitie' : 'reactie', ['aanvraag' => $aanvraag['id']]);
            p_flash('ok', $intern ? 'Interne notitie opgeslagen.' : 'Reactie verstuurd naar de klant.');
        }
    }
    header('Location: aanvraag.php?nr=' . rawurlencode($nr)); exit;
}

// Als beheerder bekeken: ongelezen-vlag weg.
ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag) { foreach ($d as &$a) if ($a['id'] === $aanvraag['id']) $a['beheer_ongelezen'] = false; return true; }, []);
$aanvraag = p_aanvraag_bij_id($aanvraag['id']);

$status = $aanvraag['status'] ?? 'nieuw';
$hist = p_status_geschiedenis($aanvraag['id']); usort($hist, fn($a, $b) => strcmp($b['tijd'], $a['tijd']));
$berichten = p_berichten_van_aanvraag($aanvraag['id'], true);

a_head('Aanvraag ' . $aanvraag['nummer']);
a_nav('aanvragen');
p_flash_toon();
echo '<p class="small"><a href="aanvragen.php">← Aanvragen</a></p>';

echo '<section class="card pad-lg"><div class="toolbar" style="justify-content:space-between;align-items:flex-start"><div><h1 style="font-size:1.5rem">' . ow_h($aanvraag['onderwerp']) . '</h1><p class="mono">' . ow_h($aanvraag['nummer']) . '</p></div>' . p_status_pill($status) . '</div>';
echo '<div class="grid c3" style="margin-top:12px">';
echo '<div><label>Klant</label><div><a href="klant.php?id=' . ow_h(rawurlencode($klant['id'] ?? '')) . '">' . ow_h($klant['naam'] ?? 'onbekend') . '</a>' . (!empty($klant['bedrijf']) ? ' · ' . ow_h($klant['bedrijf']) : '') . '</div><div class="small muted">' . ow_h($klant['email'] ?? '') . ($klant['tel'] ?? '' ? ' · ' . ow_h($klant['tel']) : '') . '</div></div>';
echo '<div><label>Categorie</label><div>' . ow_h(P_CATEGORIEEN[$aanvraag['categorie']] ?? $aanvraag['categorie']) . '</div></div>';
echo '<div><label>Prioriteit</label><div>' . ow_h(P_PRIORITEITEN[$aanvraag['prioriteit'] ?? 'normaal'] ?? '') . '</div></div>';
echo '<div><label>Ingediend</label><div>' . ow_h(p_tijd_nl($aanvraag['aangemaakt'])) . '</div></div>';
if (!empty($aanvraag['gewenste_datum'])) echo '<div><label>Gewenste datum</label><div>' . ow_h(date('j-n-Y', strtotime($aanvraag['gewenste_datum']))) . '</div></div>';
echo '<div><label>Toegewezen aan</label><div>' . (ow_h($aanvraag['toegewezen'] ?? '') ?: '<span class="muted">—</span>') . '</div></div>';
echo '</div><hr><label>Omschrijving</label><div class="txt" style="white-space:pre-wrap;overflow-wrap:anywhere">' . ow_h($aanvraag['omschrijving']) . '</div>';
if (!empty($aanvraag['bijlagen'])) { echo '<hr><label>Bijlagen van de klant</label><div>'; foreach ($aanvraag['bijlagen'] as $b) echo '<a class="bijl" href="../bestand.php?id=' . ow_h(rawurlencode($b['id'])) . '">' . ow_h($b['naam']) . '</a>'; echo '</div>'; }
echo '</section>';

// Status wijzigen + toewijzen
echo '<section class="card"><h2>Status &amp; toewijzing</h2><div class="row" style="margin-top:10px">';
echo '<form method="post" style="flex:2">' . p_csrf_veld() . '<input type="hidden" name="actie" value="status"><label>Nieuwe status</label><div class="row"><select name="status">';
foreach (P_STATUSSEN as $k => $v) echo '<option value="' . ow_h($k) . '"' . ($k === $status ? ' selected' : '') . '>' . ow_h($v[0]) . '</option>';
echo '</select></div><div class="field" style="margin-top:8px"><input name="notitie" placeholder="Toelichting voor de klant (optioneel)"></div><button class="btn" type="submit">Status opslaan</button></form>';
echo '<form method="post" style="flex:1">' . p_csrf_veld() . '<input type="hidden" name="actie" value="toewijzen"><label>Toewijzen aan medewerker</label><div class="field"><input name="medewerker" value="' . ow_h($aanvraag['toegewezen'] ?? '') . '" placeholder="Naam"></div><button class="btn g" type="submit">Opslaan</button></form>';
echo '</div></section>';

// Voortgang
echo '<section class="card"><h2>Voortgang</h2><ul class="tl" style="margin-top:12px">';
foreach ($hist as $h) { echo '<li><span class="dot"></span><div class="tl-b"><b>' . ow_h(P_STATUSSEN[$h['status']][0] ?? $h['status']) . '</b>' . (!empty($h['notitie']) ? '<div class="small muted">' . ow_h($h['notitie']) . '</div>' : '') . '<time>' . ow_h(p_tijd_nl($h['tijd'])) . ' · ' . ow_h($h['door']) . '</time></div></li>'; }
echo '</ul></section>';

// Communicatie
echo '<section class="card"><h2>Communicatie</h2><p class="muted small">Openbare reacties ziet de klant. Interne notities blijven intern.</p><div class="chat" style="margin:14px 0">';
if (!$berichten) echo '<p class="muted">Nog geen berichten.</p>';
foreach ($berichten as $b) {
    $beheer = ($b['van'] ?? '') === 'beheer';
    $cls = !empty($b['intern']) ? ' intern' : ($beheer ? ' mij' : '');
    echo '<div class="msg' . $cls . '"><div class="who">' . ($beheer ? ('OctoWebs' . (!empty($b['intern']) ? ' · intern' : '')) : ow_h($klant['naam'] ?? 'Klant')) . '</div>';
    if (!empty($b['tekst'])) echo '<div class="txt">' . ow_h($b['tekst']) . '</div>';
    if (!empty($b['bijlagen'])) { echo '<div>'; foreach ($b['bijlagen'] as $bl) echo '<a class="bijl" href="../bestand.php?id=' . ow_h(rawurlencode($bl['id'])) . '">' . ow_h($bl['naam']) . '</a>'; echo '</div>'; }
    echo '<time>' . ow_h(p_tijd_nl($b['tijd'])) . '</time></div>';
}
echo '</div>';
echo '<form method="post" enctype="multipart/form-data">' . p_csrf_veld() . '<input type="hidden" name="actie" value="reactie"><div class="field"><label>Reactie naar de klant</label><textarea name="tekst" placeholder="Typ je reactie..."></textarea></div><div class="row" style="align-items:center"><div class="field" style="margin:0"><input name="bijlage" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></div><div style="flex:0"><button class="btn" type="submit">Verstuur reactie</button></div></div></form>';
echo '<hr><form method="post">' . p_csrf_veld() . '<input type="hidden" name="actie" value="intern"><div class="field"><label>Interne notitie (alleen voor jou)</label><textarea name="tekst" placeholder="Interne aantekening..." style="min-height:70px"></textarea></div><button class="btn g" type="submit">Interne notitie opslaan</button></form>';
echo '</section>';

a_voet();
