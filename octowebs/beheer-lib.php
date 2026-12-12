<?php
/* Gedeelde functies voor aanvraag-opslaan.php en beheer.php.
   Dit bestand doet niets als je het direct opent. */
if (count(get_included_files()) === 1) { http_response_code(404); exit; }

/* ── Instellingen ─────────────────────────────────────────────── */
// Optioneel: vul hier je e-mailadres in om bij elke nieuwe aanvraag een mail te krijgen.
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
