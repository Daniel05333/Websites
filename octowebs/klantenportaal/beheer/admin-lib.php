<?php
/* Gedeelde kern voor de beheerdersomgeving van het klantenportaal.
   Hergebruikt de portaal-kern. Doet niets als je het direct opent. */
if (count(get_included_files()) === 1) { http_response_code(404); exit; }
require_once __DIR__ . '/../portaal-lib.php';

function a_head(string $titel): void {
    p_head($titel . ' · Beheer', 'beheer', 0, '../portaal.css', '../../img', '../..');
}
function a_nav(string $actief): void {
    $items = [
        'index'        => ['index.php', 'Overzicht'],
        'klanten'      => ['klanten.php', 'Klanten'],
        'aanvragen'    => ['aanvragen.php', 'Aanvragen'],
        'instellingen' => ['instellingen.php', 'Instellingen'],
    ];
    // tellers voor de badge
    $open = 0; foreach (p_aanvragen() as $x) if (!in_array($x['status'] ?? '', P_STATUS_DICHT, true)) $open++;
    echo '<header class="p-top"><div class="p-wrap p-bar">';
    echo '<a class="p-logo" href="index.php"><img src="../../img/ow-mark-ijs-licht.png" alt="" width="26" height="26"><span>OctoWebs<small>Beheer · klantenportaal</small></span></a>';
    echo '<button class="p-burger" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>';
    echo '<nav class="p-nav" id="pnav">';
    foreach ($items as $k => [$href, $label]) {
        $cur = $k === $actief ? ' aria-current="page"' : '';
        $badge = ($k === 'aanvragen' && $open > 0) ? '<b class="p-badge" style="background:var(--accent)">' . $open . '</b>' : '';
        echo "<a href=\"$href\"$cur>" . ow_h($label) . "$badge</a>";
    }
    echo '<a href="../../" style="color:#8ea2c6">Website</a>';
    echo '<a class="p-uit" href="uitloggen.php" style="color:#8ea2c6">Uitloggen</a>';
    echo '</nav></div></header><main class="p-wrap p-main">';
}
function a_voet(): void {
    echo '</main><footer class="p-foot"><div class="p-wrap">OctoWebs beheer · klantenportaal</div></footer><script src="../portaal.js"></script></body></html>';
}
