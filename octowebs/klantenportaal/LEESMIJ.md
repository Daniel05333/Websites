# OctoWebs Klantenportaal — oplevering & handleiding

Een volledig werkend klantenportaal, gebouwd als **geïsoleerde uitbreiding** op de
bestaande OctoWebs-website. Er is **niets** aan de bestaande site gewijzigd: alle
nieuwe functionaliteit staat in `octowebs/klantenportaal/`. De enige uitzondering is
`.gitignore` (zodat klantgegevens nooit in Git terechtkomen) — geen pagina, tekst,
afbeelding, navigatie of functie van de website is aangepast.

## 1. Wat is er gebouwd

**Voor je klanten** (`/klantenportaal/`)
- Inloggen met e-mail + wachtwoord, uitloggen, automatisch uitloggen na inactiviteit.
- Registreren (alleen als jij dit aanzet) en "wachtwoord vergeten" via e-maillink.
- Dashboard met welkom, uitleg, statistieken en recente aanvragen.
- Nieuwe aanvraag indienen: onderwerp, categorie, omschrijving, gewenste datum,
  prioriteit en bijlagen (afbeeldingen, PDF, Word, Excel, tekst).
- Elke aanvraag krijgt een uniek nummer (`AANV-2026-0001`) en een voortgangsbalk.
- Statusgeschiedenis, berichten per aanvraag (support-chat met jou), bijlagen.
- Documenten die jij klaarzet, downloaden.
- Notificatiecentrum met ongelezen-teller.
- Profiel beheren: gegevens, e-mailadres en wachtwoord wijzigen.

**Voor jou als beheerder** (`/klantenportaal/beheer/`)
- Inloggen met je **bestaande eigenaarscode** (dezelfde als op `beheer.php`).
- Overzicht met tellingen (klanten, nieuwe aanvragen, in behandeling, wacht op
  reactie, ongelezen berichten, afgerond).
- Klantenbeheer: aanmaken + automatisch uitnodigen, bewerken, (de)activeren,
  interne notitie, documenten klaarzetten, al hun aanvragen zien.
- Aanvragenbeheer: centraal overzicht, filteren op status, zoeken op nummer/klant.
- Per aanvraag: status wijzigen (klant krijgt automatisch melding), openbare
  reactie sturen, **interne notitie** (niet zichtbaar voor de klant), toewijzen
  aan een medewerker, bijlagen.
- Instellingen: zelfregistratie aan/uit, e-mailmeldingen aan/uit, inactiviteits-
  timeout, portaal tijdelijk sluiten. Plus een audittrail van recente acties.

**Statussen:** Nieuw ontvangen → In behandeling → We zijn ermee bezig →
Wachten op informatie → Ingepland → Afgerond → Geannuleerd. Elke statuswijziging
stuurt automatisch een melding (portaal + e-mail) met een passende tekst.

## 2. Hoe bereik je het

- Klantportaal: `https://octowebs.nl/klantenportaal/`
- Beheer: `https://octowebs.nl/klantenportaal/beheer/`

Er staat bewust **geen** link vanaf de bestaande website (dat zou een wijziging aan
de site zijn). Wil je later een link in de footer of het menu? Dat kan in een losse
opdracht; zeg het maar.

## 3. Nieuwe bestanden

Alles staat onder `octowebs/klantenportaal/`:
- `portaal-lib.php` — kern (opslag, auth, meldingen, uploads, layout). Hergebruikt
  `../beheer-lib.php` (mail, opslag, CSRF, bcrypt) **zonder dat bestand te wijzigen**.
- `portaal.css`, `portaal.js` — stijl (huisstijl) en kleine helpers.
- Klantpagina's: `index.php`, `inloggen.php`, `registreren.php`,
  `wachtwoord-vergeten.php`, `wachtwoord-herstellen.php`, `uitloggen.php`,
  `dashboard.php`, `aanvragen.php`, `aanvraag-nieuw.php`, `aanvraag.php`,
  `meldingen.php`, `documenten.php`, `profiel.php`, `bestand.php` (beveiligde download).
- Beheer in `klantenportaal/beheer/`: `admin-lib.php`, `inloggen.php`,
  `uitloggen.php`, `index.php`, `klanten.php`, `klant.php`, `aanvragen.php`,
  `aanvraag.php`, `instellingen.php`.
- `.htaccess` — nette URL's (optioneel) en geen directory-listing.

## 4. Gewijzigde bestaande bestanden

Alleen `.gitignore` in de hoofdmap: twee regels toegevoegd zodat `octowebs-data/`
(klant- en portaaldata) nooit in Git komt. Geen enkel bestand van de website zelf
is aangeraakt.

## 5. "Database" / opslag

Er is bewust **dezelfde techniek** gebruikt als de rest van je site: beveiligde
JSON-bestanden in `octowebs-data/portaal/`, elk achter een PHP-slot (`http 404`) en
een `.htaccess` die directe toegang blokkeert, met file-locking tegen gelijktijdig
schrijven. De "tabellen":
`klanten`, `aanvragen`, `berichten`, `status-log`, `meldingen`, `documenten`,
`activiteit` (audittrail), `wachtwoord-reset`, `instellingen`, `inlog-pogingen`,
`teller`. Uploads staan in `octowebs-data/portaal/uploads/` met onraadbare namen.

Dit werkt direct op elke PHP-hosting, zonder database op te zetten. Groeit het hard
(honderden klanten, duizenden aanvragen)? Dan is de logische vervolgstap een echte
database (MySQL/SQLite); de opzet (losse tabellen met id-relaties) is daar al op
voorbereid.

## 6. Nog in te stellen / aandachtspunten

- **Beheerderscode:** je gebruikt je bestaande OctoWebs-eigenaarscode. Niets extra's.
- **E-mail:** het portaal verstuurt e-mails via de standaard PHP-`mail()`, net als de
  rest van je site. Werkt dit op je hosting al voor de aanvraag-/afspraakmails, dan
  werkt het hier ook. Zo niet, dan worden meldingen **wel** in het portaal getoond
  (er wordt niet gedaan alsof een e-mail is verstuurd). Voor betrouwbare e-mail kun
  je later een SMTP-dienst koppelen — zeg het maar.
- **Hosting:** de map `octowebs-data/` mag niet publiek benaderbaar zijn. Op Apache
  regelt de meegeleverde `.htaccess` dit. Draai je op **nginx**, voeg dan een `deny`
  voor `/octowebs-data/` toe (zoals ook voor je bestaande leads/afspraken geldt).
- **HTTPS:** zet HTTPS aan (dan worden de sessiecookies `Secure`).

## 7. Zo gebruik je het

1. Ga naar `/klantenportaal/beheer/` en log in met je eigenaarscode.
2. **Klant uitnodigen:** Klanten → vul naam + e-mail in → "Klant aanmaken &
   uitnodigen". De klant krijgt automatisch een e-mail met een link om een
   wachtwoord in te stellen.
3. **Zelfregistratie** (optioneel): Instellingen → "Zelfregistratie toestaan".
4. **Aanvragen afhandelen:** Aanvragen → open een aanvraag → wijzig de status
   (klant krijgt melding), stuur een reactie of interne notitie, zet een document
   klaar, wijs toe aan een medewerker.

## 8. Beveiliging (samengevat)

bcrypt-wachtwoorden · CSRF-token op elk formulier · inlog-throttling · server-side
validatie van alle invoer · rolgebaseerde autorisatie (een klant ziet uitsluitend
zijn eigen gegevens) · uploads met MIME-/extensiecontrole, groottelimiet en
onraadbare namen, alleen te downloaden via een gecontroleerde route · beveiligings-
headers + Content-Security-Policy · sessies met `HttpOnly`/`SameSite` en
automatische timeout · audittrail van wijzigingen.

## 9. Voorbereid op later

De architectuur houdt rekening met uitbreidingen zonder ze nu te bouwen: offertes
goedkeuren, facturen, online betalen, afspraken koppelen (je hebt al een
afsprakensysteem), meerdere medewerkers, kennisbank, tevredenheidsscores,
WhatsApp-meldingen.
