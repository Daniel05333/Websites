<?php
/* Klant uitloggen. */
require __DIR__ . '/portaal-lib.php';
p_boot();
if (!empty($_SESSION['klant_id'])) p_log('klant:' . $_SESSION['klant_id'], 'uitloggen');
p_klant_uitloggen();
$reden = ($_GET['reden'] ?? '') === 'timeout' ? '?uit=1&reden=timeout' : '?uit=1';
header('Location: inloggen.php' . $reden);
exit;
