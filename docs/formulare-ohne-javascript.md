# Formulare ohne JavaScript

`WorkflowEngine\Form\StepForms` zeigt den aktuellen Schritt eines Durchlaufs als gewöhnliches
HTML-Formular und nimmt es an. Gedacht für öffentliche Links und als Rückfall, wenn kein
JavaScript läuft; sonst ist [`<wf-runner>`](../frontend/projects/workflow-elements/README.md)
bequemer. Hintergrund: [ADR 19](adr/0019-client-architektur-v4.md).
Lauffähiges Beispiel: [Demo ohne Framework](demo.md#ohne-framework), Adresse `/formular/{id}`.

## Einrichten

```php
use WorkflowEngine\Form\{FormCsrfInterface, StepForms};

final class SessionCsrf implements FormCsrfInterface
{
    public function fieldName(): string { return '_token'; }
    public function token(): string { return $_SESSION['csrf'] ??= bin2hex(random_bytes(32)); }
    public function isValid(string $token): bool { return hash_equals($this->token(), $token); }
}

$forms = new StepForms(
    $workflowApi,               // WorkflowEngine\Api\WorkflowApi, wie für die REST-API
    new SessionCsrf(),          // Pflicht
    sanitizer: $sanitizer,      // nötig, sobald ein Schritt eine Seitenvorlage hat
    uploads: $uploads,          // nötig für Datei-Felder
);
```

Je Seite eine Adresse mit zwei Methoden:

```php
$access = new Access(new Actor($user->id, $user->name));
$result = $_SERVER['REQUEST_METHOD'] === 'POST'
    ? $forms->submit($instanceId, $access, $_POST, $_FILES, $url)
    : $forms->show($instanceId, $access, $url);

if ($result instanceof ApiError) {          // 401, 403, 404, 500: Fehlerseite der Host-App
    showErrorPage($result->status, $result->message);
} elseif ($result->accepted) {              // umleiten, damit Neuladen nichts nochmals sendet
    header('Location: ' . urlFor($result->instanceId), true, 303);
} else {
    http_response_code($result->status);    // 200, 403, 409, 422, 500 oder 503
    foreach (FormResult::HEADERS as $name => $value) {
        header("{$name}: {$value}");
    }
    echo $layout->wrap($result->html);      // Ausschnitt, kein ganzes Dokument
}
```

## Was die Host-App verantwortet

- **Wer den Durchlauf sehen darf.** Wie bei der REST-API prüft die Engine Anmeldung und Guard,
  nicht aber, ob dieser Durchlauf zu dieser Person gehört. Bei öffentlichen Links: eine nicht
  erratbare Adresse und eine eigene Actor-ID je Link, damit das Vier-Augen-Prinzip greift.
- **CSRF-Token** an die Sitzung binden. Ohne gültiges Token wird nichts übernommen; das Formular
  erscheint neu und leer (403).
- **Nicht zwischenspeichern** (`Cache-Control: no-store`): Das Formular enthält Token und Eingaben.

## Dateien

```php
final class Uploads implements FormUploadInterface
{
    public function store(mixed $file, FormUploadContext $context): FormUploadResult
    {
        // $file ist, was submit() bekam: ein Eintrag aus $_FILES oder ein UploadedFile.
        // $context->handler ist die Datei-Prüfung aus dem Editor.
        return $this->isAllowed($file, $context->handler)
            ? FormUploadResult::stored($this->save($file))
            : FormUploadResult::rejected('Nur PDF-Dateien bis 5 MB.');
    }
}
```

- `$files` ist nach Feldname geordnet, wie `$_FILES` oder in Laravel `$request->allFiles()`.
- Grösse, Typ (nach Inhalt, nicht nach Endung) und Zugriff auf die Datei prüft die Host-App.
- Eine Ausnahme aus `store()` erscheint als «Der Upload hat nicht geklappt»; protokollieren muss
  sie die Host-App.
- Lehnt `store()` eine von mehreren Dateien ab, sind alle nochmals zu wählen. Schon gespeicherte
  räumt die Host-App auf.
- Darf ein Knopf Pflichtfelder überspringen (`skipRequired`, etwa «Abbrechen»), hält ihn eine
  abgelehnte Datei nicht auf; sie fehlt dann.
- Treffen zwei Absendungen exakt gleichzeitig ein, kann `store()` für dieselbe Datei zweimal laufen;
  die Eingabe wirkt einmal. Dateien, die in keinem Durchlauf stehen, räumt die Host-App auf, etwa
  mit einem täglichen Job.
- Ohne `FormUploadInterface` steht am Feld nur ein Hinweis; ein Pflichtfeld lässt sich dann nicht
  ausfüllen.

Für `<wf-runner>` nimmt `$forms->upload($id, $access, $step, $field, $file)` eine einzelne Datei an: Es prüft,
dass der offene Schritt dieses Datei-Feld hat, und nimmt die Datei-Prüfung aus der Definition statt vom Browser.
Den CSRF-Schutz dieser Route stellt die Host-App.

## Seitenvorlagen

Hat ein Schritt eine Vorlage (`ui.template`), escapt der Renderer die Werte und gibt das HTML an
`HtmlSanitizerInterface`. Ohne ihn wirft er eine Ausnahme. Beispiel mit
`symfony/html-sanitizer`; das Laravel-Paket bringt diesen Filter fertig mit ([Laravel](laravel.md#oberfläche)):

```php
final class PageSanitizer implements HtmlSanitizerInterface
{
    public function sanitize(string $html): string
    {
        // Ohne -1 schneidet Symfony nach 20 000 Zeichen still ab.
        $config = (new HtmlSanitizerConfig())->allowRelativeLinks()->allowRelativeMedias()->withMaxInputLength(-1);
        foreach (self::ALLOWED_ELEMENTS as $element) {
            $config = $config->allowElement($element, self::ALLOWED_ATTRIBUTES);
        }
        $config = $config->forceAttribute('a', 'rel', 'noopener');

        return (new HtmlSanitizer($config))->sanitize($html);
    }
}
```

> **Die Host-App muss die Listen selbst anwenden.** Die Engine filtert nichts und prüft nicht, was der
> Sanitizer zurückgibt; sein HTML steht so auf der Seite.

Die beiden Listen gehören zu `HtmlSanitizerInterface` und sind dieselben wie in `<wf-runner>`; Links
bekommen dort ebenfalls fest `rel="noopener"`. Mit ihnen
zeigt eine Vorlage hier und dort dasselbe. `class` fehlt mit Absicht: Eine Vorlage soll Meldungen und Knöpfe
nicht nachahmen können. Nicht erlaubte Elemente entfernt Symfony samt Inhalt; der Runner lässt ihren Text
stehen.

## Aussehen und Texte

Das HTML trägt Klassen `wf-…` und bringt keine Stile mit. Einzelne Teile ersetzt eine Unterklasse:

```php
final class MyTemplate extends FormTemplate
{
    protected function button(FormButton $button): string
    {
        return '<button class="btn"' . self::attributes(['type' => 'submit', 'name' => $button->name, 'value' => $button->value]) . '>'
            . self::e($button->label) . '</button>';
    }
}
```

`self::e()` escapt; alle Texte der View sind roh, ausser `$pageHtml`. Eine ganz eigene Vorlage
(z. B. mit Blade) setzt `FormTemplateInterface` um und muss alle `$view->hidden` ausgeben. Texte
ersetzt `new FormMessages(['runner.back' => 'Zurück'])`.

**Eigenes CSS muss auch `select` begrenzen:** Es ist so breit wie seine längste Option und zieht auf dem Telefon sonst die
ganze Seite auseinander.

```css
.wf-field { min-width: 0; }
.wf-field input:not([type='checkbox']), .wf-field select { width: 100%; min-width: 0; box-sizing: border-box; }
```

Pflichtfelder tragen « *» und `aria-required`, aber kein `required`: Der Browser sperrte sonst auch
Knöpfe, die Pflichtfelder überspringen dürfen (`skipRequired`).

Datum, Zahl und Auswahl (ab 4.1) prüft der Server ([Schritt-UI](schritt-ui.md#datum-zahl-und-auswahl-ab-11)). Eine Zahl
ist ein Textfeld mit Zahlentastatur. Ein ungültiges Datum erscheint nach der Ablehnung in einem Textfeld, weil ein
Datumsfeld es nicht zeigte. Ein nur halb ausgefülltes Datum hält der Browser selbst zurück, auch bei «Abbrechen». Eigene
Vorlagen kennen dafür `$field->type` `date`, `number` und `select` mit `$field->choices`; wer nur die bisherigen Arten
behandelt, zeigt sie als Textfeld.

## Verhalten

| Lage | Antwort |
| --- | --- |
| Angenommen, auch der zweite Klick eines Doppelklicks (Absenden oder «Zurück») | `accepted`, 303 |
| Angenommen, aber die Person darf den Durchlauf danach nicht mehr sehen | Sache der Host-App, siehe unten |
| Angabe fehlt oder abgelehnt | 422, Meldung am Feld, Eingaben bleiben (ausser Dateien und Bestätigungscode) |
| Durchlauf ist inzwischen weiter | 409 mit dem aktuellen Schritt; nichts übernommen |
| Token fehlt oder ist abgelaufen | 403 mit neuem Formular; nichts übernommen |
| Aktion am Schritt scheitert (z. B. Mailserver) | 503, Eingaben bleiben, nochmals senden ist möglich |
| Schritt läuft im Hintergrund oder wartet | Text mit Link «Aktualisieren» |

**Ist danach jemand anderes dran,** ergäbe die Seite nach dem Umleiten 404, obwohl alles gespeichert ist. Prüft die
Host-App das Recht am Durchlauf, merkt sie sich beim Umleiten die ID für genau eine Anfrage in der Sitzung und zeigt dann
`$forms->sent($url)`: «Gespeichert», ohne Angaben zum Durchlauf. Weist sie ein Absenden ab, fragt sie vorher
`$forms->wasSent($instanceId, $_POST)`; `true` heisst zweiter Klick eines Doppelklicks, also ebenfalls umleiten. Das
Laravel-Paket macht beides selbst.
