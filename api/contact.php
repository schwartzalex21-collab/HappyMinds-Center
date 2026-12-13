<?php
/**
 * HappyMinds Center — primește formularul de programare și îl trimite pe email.
 *
 * Fișier generat de site-src/build.py din site-src/api/contact.php.
 * Valorile de mai jos se schimbă în blocul CONFIG din build.py, apoi se rulează din nou build-ul.
 *
 * Cerințe: PHP 7.4+ cu funcția mail() activă pe găzduire.
 * Nu salvează nimic pe server, nu setează cookie-uri, nu apelează servicii externe.
 */

declare(strict_types=1);

// ---- CONFIG -----------------------------------------------------------------
const CONTACT_EMAIL = 'programari@exemplu-de-completat.ro';   // adresa la care ajung cererile
const FROM_EMAIL    = 'formular@exemplu-de-completat.ro';      // expeditor tehnic, pe domeniul site-ului
const SITE_NAME     = 'HappyMinds Center';
const SITE_HOST     = 'www.happymindscenter.ro';       // gazda site-ului, pentru verificarea originii
// -----------------------------------------------------------------------------

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $code, array $payload): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Curăță un câmp pe o singură linie: fără CR/LF și fără caractere de control. */
function line(string $key, int $max): string
{
    $v = isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
    $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
    $v = trim(preg_replace('/\s+/u', ' ', $v) ?? '');
    return mb_substr($v, 0, $max, 'UTF-8');
}

/** Curăță un câmp pe mai multe linii (doar pentru corpul mesajului). */
function multiline(string $key, int $max): string
{
    $v = isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    $v = preg_replace('/[\x00-\x09\x0B-\x1F\x7F]+/u', ' ', $v) ?? '';
    return mb_substr(trim($v), 0, $max, 'UTF-8');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'error' => 'method']);
}

// Cererea trebuie să vină de pe site (dacă browserul trimite antetul Origin).
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $allowed = [SITE_HOST, preg_replace('/^www\./', '', SITE_HOST), $_SERVER['HTTP_HOST'] ?? ''];
    if (!is_string($originHost) || !in_array($originHost, $allowed, true)) {
        respond(403, ['ok' => false, 'error' => 'origin']);
    }
}

// Capcană pentru roboți: câmpul „website” este ascuns și trebuie să rămână gol.
// Răspundem neutru, fără să trimitem nimic și fără să confirmăm trimiterea.
if (line('website', 200) !== '') {
    respond(400, ['ok' => false, 'error' => 'rejected']);
}

$nume     = line('nume', 100);
$telefon  = line('telefon', 30);
$email    = line('email', 150);
$pentru   = line('pentru', 20);
$varsta   = line('varsta', 40);
$serviciu = line('serviciu', 120);
$pagina   = line('pagina', 200);
$mesaj    = multiline('mesaj', 2000);
$acord    = line('acord', 5);

$errors = [];
if (mb_strlen($nume, 'UTF-8') < 2) {
    $errors[] = 'Lipsește numele.';
}
$digits = preg_replace('/[\s().\-\/]/', '', $telefon) ?? '';
if (!preg_match('/^(\+?4)?0[237]\d{8}$/', $digits) && !preg_match('/^\+\d{9,15}$/', $digits)) {
    $errors[] = 'Numărul de telefon nu este valid.';
}
if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    $errors[] = 'Adresa de email nu este validă.';
}
if (!in_array($pentru, ['copil', 'adolescent', 'adult'], true)) {
    $errors[] = 'Alegeți pentru cine este programarea.';
}
if ($acord !== 'da') {
    $errors[] = 'Lipsește acordul pentru prelucrarea datelor.';
}
if ($errors) {
    respond(422, ['ok' => false, 'error' => 'validation', 'message' => implode(' ', $errors)]);
}

// Adresa de destinație nu a fost încă configurată: nu pretindem că am trimis.
if (filter_var(CONTACT_EMAIL, FILTER_VALIDATE_EMAIL) === false
    || preg_match('/(exemplu|example|de-completat)/i', CONTACT_EMAIL)) {
    respond(503, ['ok' => false, 'error' => 'not_configured']);
}

$subject = 'Cerere de programare: ' . $nume . ' (' . $pentru . ')';
$body = "Cerere nouă de programare de pe site\n"
    . "------------------------------------\n"
    . 'Nume: ' . $nume . "\n"
    . 'Telefon: ' . $telefon . "\n"
    . 'Email: ' . ($email !== '' ? $email : '-') . "\n"
    . 'Pentru: ' . $pentru . "\n"
    . 'Vârsta copilului: ' . ($varsta !== '' ? $varsta : '-') . "\n"
    . 'Serviciu de interes: ' . ($serviciu !== '' ? $serviciu : '-') . "\n"
    . 'Pagina de pe care a scris: ' . ($pagina !== '' ? $pagina : '-') . "\n"
    . "Acord prelucrare date: da\n"
    . 'Data: ' . date('d.m.Y H:i') . "\n\n"
    . "Mesaj:\n" . ($mesaj !== '' ? $mesaj : '-') . "\n";

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: ' . mb_encode_mimeheader(SITE_NAME, 'UTF-8') . ' <' . FROM_EMAIL . '>',
    'X-Mailer: HappyMinds-site',
];
// Reply-To doar dacă adresa a trecut validarea (FILTER_VALIDATE_EMAIL nu acceptă CR/LF).
if ($email !== '') {
    $headers[] = 'Reply-To: ' . $email;
}

$sent = @mail(
    CONTACT_EMAIL,
    mb_encode_mimeheader($subject, 'UTF-8'),
    $body,
    implode("\r\n", $headers)
);

if (!$sent) {
    respond(502, ['ok' => false, 'error' => 'send']);
}
respond(200, ['ok' => true]);
