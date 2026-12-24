<?php
/* Ingang van het klantenportaal: stuur door naar het dashboard of de inlogpagina. */
require __DIR__ . '/portaal-lib.php';
p_boot();
header('Location: ' . (p_klant() ? 'dashboard.php' : 'inloggen.php'));
exit;
