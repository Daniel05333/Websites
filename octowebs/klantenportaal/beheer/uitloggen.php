<?php
/* Beheerder uitloggen (laat een eventuele klant-sessie ongemoeid). */
require __DIR__ . '/admin-lib.php';
p_boot();
if (!empty($_SESSION['beheer_in'])) p_log('beheer', 'uitloggen');
unset($_SESSION['beheer_in'], $_SESSION['beheer_t']);
header('Location: inloggen.php?uit=1');
exit;
