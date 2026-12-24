<?php
/* Persoonlijke bestandenomgeving: documenten die de beheerder voor de klant klaarzet. */
require __DIR__ . '/portaal-lib.php';
p_boot();
$klant = p_vereis_klant();
$inst = p_instellingen();

$docs = array_values(array_filter(ow_read(P_DOCUMENTEN, []), fn($d) => ($d['klant_id'] ?? '') === $klant['id']));
usort($docs, fn($a, $b) => strcmp($b['tijd'] ?? '', $a['tijd'] ?? ''));

p_head('Documenten', '', (int)$inst['timeout_minuten']);
p_nav('documenten', $klant);
p_flash_toon();

echo '<section class="card pad-lg"><h1 style="font-size:1.5rem">Mijn documenten</h1>';
echo '<p class="muted">Hier vind je documenten, offertes en opgeleverde bestanden die wij voor je hebben klaargezet. Je kunt ze op elk moment downloaden.</p></section>';

echo '<section class="grid">';
if (!$docs) {
    echo '<div class="leeg"><h3>Nog geen documenten</h3><p>Zodra wij een document voor je klaarzetten, verschijnt het hier.</p></div>';
} else {
    foreach ($docs as $d) {
        $a = !empty($d['aanvraag_id']) ? p_aanvraag_bij_id($d['aanvraag_id']) : null;
        echo '<a class="a-item" href="bestand.php?id=' . ow_h(rawurlencode($d['id'])) . '"><div class="a-main">';
        echo '<h3>' . ow_h($d['naam']) . '</h3>';
        echo '<div class="a-meta"><span>' . ow_h(strtoupper($d['ext'] ?? '')) . '</span><span>' . ow_h(p_bestand_grootte((int)($d['grootte'] ?? 0))) . '</span><span>' . ow_h(p_tijd_nl($d['tijd'] ?? '')) . '</span>' . ($a ? '<span class="mono">' . ow_h($a['nummer']) . '</span>' : '') . '</div>';
        if (!empty($d['omschrijving'])) echo '<p class="small muted">' . ow_h($d['omschrijving']) . '</p>';
        echo '</div><span class="btn g sm">Download</span></a>';
    }
}
echo '</section>';

p_voet();
