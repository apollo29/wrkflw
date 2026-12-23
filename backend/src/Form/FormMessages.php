<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Texte des Renderers; die Host-App ersetzt einzelne oder alle. Schlüssel wie im Client. */
final readonly class FormMessages
{
    private const array DE = [
        'status.instance.running' => 'Läuft',
        'status.instance.waiting_event' => 'Wartet auf eine Rückmeldung',
        'status.instance.waiting_timer' => 'Wartet auf den nächsten Termin',
        'status.instance.completed' => 'Abgeschlossen',
        'status.instance.failed' => 'Fehlgeschlagen',
        'status.instance.cancelled' => 'Abgebrochen',
        'status.instance.rejected' => 'Abgelehnt',
        'status.instance.waitingText.running' => 'Läuft im Hintergrund …',
        'status.instance.waitingText.waiting_event' => 'Wartet auf eine Rückmeldung von aussen – hier ist gerade nichts zu tun.',
        'status.instance.waitingText.waiting_timer' => 'Wartet auf den nächsten Termin – es geht automatisch weiter.',
        'status.instance.finishedText.completed' => 'Der Ablauf ist abgeschlossen.',
        'status.instance.finishedText.failed' => 'Der Ablauf ist abgebrochen.',
        'status.instance.finishedText.cancelled' => 'Der Ablauf wurde abgebrochen.',
        'status.instance.finishedText.rejected' => 'Die Freigabe wurde abgelehnt.',
        'runner.interactive' => 'Bitte ausfüllen',
        'runner.waitingSub' => 'Wartet auf einen Unter-Ablauf – es geht automatisch weiter.',
        'runner.waitingTasks' => 'Wartet auf Aufgaben – sind alle erledigt, geht es automatisch weiter.',
        'runner.waitingApproval' => 'Wartet auf eine Freigabe – es geht danach automatisch weiter.',
        'runner.refresh' => 'Aktualisieren',
        'runner.sent.title' => 'Gespeichert',
        'runner.sent.text' => 'Hier gibt es nichts mehr zu tun.',
        'runner.back' => 'Ein Schritt zurück',
        'runner.yes' => 'Ja',
        'runner.no' => 'Nein',
        'runner.empty' => '—',
        'runner.select.none' => '— Bitte wählen —',
        'runner.date.format' => 'JJJJ-MM-TT',
        'runner.file.stored' => 'Bereits hochgeladen.',
        'runner.file.unavailable' => 'Datei-Upload nur über die Seite der Anwendung.',
        'runner.file.failed' => 'Der Upload hat nicht geklappt. Bitte nochmals versuchen.',
        'error.fieldsTitle' => 'Bitte die markierten Angaben prüfen.',
        'form.file.again' => 'Bitte die Datei nochmals wählen.',
        'form.invalidText' => 'Diese Angabe ist ungültig.',
        'form.expired' => 'Die Seite war zu lange offen. Bitte die Angaben nochmals senden.',
        'form.stepChanged' => 'Der Ablauf ist inzwischen weiter. Hier ist der aktuelle Stand; die Angaben wurden nicht übernommen.',
        'form.withoutScript' => 'Ohne JavaScript weiter',
        'form.noEvent' => 'Bitte einen der Knöpfe wählen.',
    ];

    /**
     * @param array<string, string> $overrides Schlüssel => Text
     */
    public function __construct(private array $overrides = [])
    {
    }

    public function get(string $key): string
    {
        return $this->overrides[$key] ?? self::DE[$key] ?? $key;
    }
}
