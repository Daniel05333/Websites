<?php
/* Detail van één aanvraag: voortgang, statusgeschiedenis, berichten en bijlagen. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();

$nr = ow_clean($_GET['nr'] ?? '', 40);
$aanvraag = p_aanvraag_bij_nummer($nr);
if (!$aanvraag || ($aanvraag['klant_id'] ?? '') !== $klant['id']) { http_response_code(404); p_head('Niet gevonden'); echo '<div class="gate"><div class="box"><h1>Niet gevonden</h1><p class="sub">Deze aanvraag bestaat niet of is niet van jou.</p><a class="btn g wide" href="aanvragen.php">Terug naar mijn aanvragen</a></div></div></body></html>'; exit; }

/* Bericht sturen. */
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && ($_POST['actie'] ?? '') === 'bericht') {
    p_check_csrf();
    $tekst = ow_clean($_POST['tekst'] ?? '', 4000);
    $bijlagen = [];
    if (!empty($_FILES['bijlage']['name'][0] ?? $_FILES['bijlage']['name'] ?? '')) {
        $f = $_FILES['bijlage'];
        if (($f['error'] ?? 4) === UPLOAD_ERR_OK) { $rec = p_upload_verwerk($f, $klant['id'], $aanvraag['id']); if ($rec) $bijlagen[] = $rec; }
    }
    if ($tekst !== '' || $bijlagen) {
        ow_update(P_BERICHTEN, function (&$d) use ($aanvraag, $tekst, $bijlagen) {
            array_unshift($d, ['id' => p_id(), 'aanvraag_id' => $aanvraag['id'], 'van' => 'klant', 'intern' => false, 'tekst' => $tekst, 'bijlagen' => $bijlagen, 'tijd' => p_nu()]);
            return true;
        }, []);
        ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag) { foreach ($d as &$a) if ($a['id'] === $aanvraag['id']) { $a['bijgewerkt'] = p_nu(); $a['klant_ongelezen'] = false; $a['beheer_ongelezen'] = true; } return true; }, []);
        if (filter_var(ow_melding_email(), FILTER_VALIDATE_EMAIL))
            ow_mail(ow_melding_email(), "Nieuw bericht bij {$aanvraag['nummer']}", "{$klant['naam']} stuurde een bericht bij aanvraag {$aanvraag['nummer']}:\n\n{$tekst}\n\nOpen in beheer: " . p_basis_url() . "/beheer/aanvraag.php?nr=" . rawurlencode($aanvraag['nummer']), $klant['email']);
        p_log('klant:' . $klant['id'], 'bericht_gestuurd', ['aanvraag' => $aanvraag['id']]);
        p_flash('ok', 'Je bericht is verzonden.');
    }
    header('Location: aanvraag.php?nr=' . rawurlencode($nr) . '#berichten'); exit;
}

/* Meldingen voor deze aanvraag als gelezen markeren + eigen ongelezen-vlag. */
ow_update(P_MELDINGEN, function (&$d) use ($aanvraag, $klant) {
    foreach ($d as &$m) if (($m['klant_id'] ?? '') === $klant['id'] && ($m['aanvraag_id'] ?? '') === $aanvraag['id']) $m['gelezen'] = true;
    return true;
}, []);
ow_update(P_AANVRAGEN, function (&$d) use ($aanvraag) { foreach ($d as &$a) if ($a['id'] === $aanvraag['id']) $a['klant_ongelezen'] = false; return true; }, []);

$cat = P_CATEGORIEEN[$aanvraag['categorie']] ?? $aanvraag['categorie'];
$prio = P_PRIORITEITEN[$aanvraag['prioriteit'] ?? 'normaal'] ?? '';
$status = $aanvraag['status'] ?? 'nieuw';
$hist = p_status_geschiedenis($aanvraag['id']);
usort($hist, fn($a, $b) => strcmp($b['tijd'], $a['tijd']));
$berichten = p_berichten_van_aanvraag($aanvraag['id'], false);

p_head('Aanvraag ' . $aanvraag['nummer'], '', (int)$inst['timeout_minuten']);
p_nav('aanvragen', $klant);
p_flash_toon();

echo '<p class="small"><a href="aanvragen.php">← Mijn aanvragen</a></p>';

echo '<section class="card pad-lg">';
echo '<div class="toolbar" style="justify-content:space-between;align-items:flex-start">';
echo '<div><h1 style="font-size:1.6rem">' . ow_h($aanvraag['onderwerp']) . '</h1><p class="mono" style="margin-top:4px">' . ow_h($aanvraag['nummer']) . '</p></div>' . p_status_pill($status) . '</div>';

// Voortgangsbalk
$volgorde = ['nieuw', 'behandeling', 'bezig', 'ingepland', 'afgerond'];
$idx = array_search($status, $volgorde, true);
if ($status === 'geannuleerd') {
    echo '<p class="muted" style="margin-top:10px">Deze aanvraag is geannuleerd.</p>';
} elseif ($status === 'wachten') {
    echo '<div class="flash warn" style="background:var(--warn-bg);color:var(--warn);margin-top:12px">We wachten op aanvullende informatie van jou. Reageer via de berichten hieronder.</div>';
} else {
    echo '<div class="p-track">';
    foreach ($volgorde as $i => $s) {
        $cls = $idx !== false && $i < $idx ? ' done' : ($i === $idx ? ' cur' : '');
        echo '<i class="' . trim($cls) . '" title="' . ow_h(P_STATUSSEN[$s][0]) . '"></i>';
    }
    echo '</div>';
    echo '<p class="muted small">' . ow_h(P_STATUSSEN[$status][1] ?? '') . '</p>';
}

echo '<div class="grid c3" style="margin-top:16px">';
echo '<div><label>Categorie</label><div>' . ow_h($cat) . '</div></div>';
echo '<div><label>Prioriteit</label><div>' . ow_h($prio) . '</div></div>';
echo '<div><label>Ingediend</label><div>' . ow_h(p_tijd_nl($aanvraag['aangemaakt'])) . '</div></div>';
if (!empty($aanvraag['gewenste_datum'])) echo '<div><label>Gewenste datum</label><div>' . ow_h(date('j-n-Y', strtotime($aanvraag['gewenste_datum']))) . '</div></div>';
echo '</div>';

echo '<hr><label>Omschrijving</label><div class="txt" style="white-space:pre-wrap;overflow-wrap:anywhere">' . ow_h($aanvraag['omschrijving']) . '</div>';

if (!empty($aanvraag['bijlagen'])) {
    echo '<hr><label>Bijlagen</label><div>';
    foreach ($aanvraag['bijlagen'] as $b) echo '<a class="bijl" href="bestand.php?id=' . ow_h(rawurlencode($b['id'])) . '">' . ow_h($b['naam']) . ' · ' . ow_h(p_bestand_grootte($b['grootte'])) . '</a>';
    echo '</div>';
}
echo '</section>';

// Statusgeschiedenis
echo '<section class="card"><h2>Voortgang</h2><ul class="tl" style="margin-top:14px">';
if (!$hist) echo '<li class="muted">Nog geen updates.</li>';
foreach ($hist as $h) {
    $lbl = P_STATUSSEN[$h['status']][0] ?? $h['status'];
    echo '<li><span class="dot"></span><div class="tl-b"><b>' . ow_h($lbl) . '</b>';
    if (!empty($h['notitie'])) echo '<div class="small muted">' . ow_h($h['notitie']) . '</div>';
    echo '<time>' . ow_h(p_tijd_nl($h['tijd'])) . '</time></div></li>';
}
echo '</ul></section>';

// Berichten
echo '<section class="card" id="berichten"><h2>Berichten</h2>';
echo '<p class="muted small">Stel hier je vraag of reageer. Wij beantwoorden je bericht rechtstreeks in dit gesprek.</p>';
echo '<div class="chat" style="margin:16px 0">';
if (!$berichten) echo '<p class="muted">Nog geen berichten. Stuur gerust het eerste bericht.</p>';
foreach ($berichten as $b) {
    $mij = ($b['van'] ?? '') === 'klant';
    echo '<div class="msg' . ($mij ? ' mij' : '') . '"><div class="who">' . ($mij ? 'Jij' : 'OctoWebs') . '</div>';
    if (!empty($b['tekst'])) echo '<div class="txt">' . ow_h($b['tekst']) . '</div>';
    if (!empty($b['bijlagen'])) { echo '<div>'; foreach ($b['bijlagen'] as $bl) echo '<a class="bijl" href="bestand.php?id=' . ow_h(rawurlencode($bl['id'])) . '">' . ow_h($bl['naam']) . '</a>'; echo '</div>'; }
    echo '<time>' . ow_h(p_tijd_nl($b['tijd'])) . '</time></div>';
}
echo '</div>';
echo '<form method="post" enctype="multipart/form-data">' . p_csrf_veld() . '<input type="hidden" name="actie" value="bericht">';
echo '<div class="field"><textarea name="tekst" placeholder="Typ je bericht..." style="min-height:90px"></textarea></div>';
echo '<div class="row" style="align-items:center"><div class="field" style="margin:0"><input name="bijlage" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></div><div style="flex:0"><button class="btn" type="submit">Verstuur</button></div></div>';
echo '</form></section>';

p_voet();
