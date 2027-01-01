<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

use Psr\Clock\ClockInterface;
use Psr\Log\LoggerInterface;
use Psr\Log\LogLevel;
use Psr\Log\NullLogger;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\ConfigurableActionInterface;
use WorkflowEngine\Contracts\EmailMessage;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Contracts\OtpThrottleInterface;
use WorkflowEngine\Contracts\RequesterAwareOtpThrottleInterface;
use WorkflowEngine\Contracts\RequestOriginInterface;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\Duration;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\Condition;
use WorkflowEngine\Model\ConditionOperator;
use WorkflowEngine\Model\DataGateway;

/**
 * «Code anfordern» (ADR 13): sucht zur eingegebenen Kennung einen Datensatz und schickt an
 * dessen E-Mail-Adresse einen Bestätigungscode.
 *
 * Gibt es keinen eindeutigen Datensatz mit Adresse, geht keine Mail hinaus, der Ablauf
 * sieht aber gleich aus: wer Kennungen ausprobiert, erfährt nicht, welche es gibt. Der
 * Code selbst bleibt nie im Kontext; gespeichert wird nur ein Hash unter einem internen
 * Schlüssel, den weder API noch Verlauf zeigen.
 *
 * Auch ein Fehler nach der Suche (Bremse, Versand) sieht von aussen gleich aus. Er steht nur
 * im Log; ohne `logger` im Fehlerprotokoll von PHP.
 *
 * Vor jeder Mail fragt die Aktion die Bremse (`OtpThrottleInterface`): je Kennung und je
 * Adresse eine Mail pro `RESEND_SECONDS`, je Adresse höchstens `MAX_PER_HOUR` pro Stunde,
 * über Durchläufe hinweg. Kennt die Bremse den Anfragenden
 * (`RequesterAwareOtpThrottleInterface`, ab 3.5), gilt `MAX_PER_HOUR` je Adresse und
 * Anfragendem und je Adresse insgesamt `MAX_PER_HOUR_OVERALL`. Den Anfragenden nennt die
 * Host-App über `RequestOriginInterface`; ohne ihn teilen sich alle Anfragen ein
 * Kontingent. Gebremst sieht es nach aussen aus wie eine unbekannte Kennung. Ohne Bremse
 * gilt nur die Sperre im Kontext des Durchlaufs (Verhalten bis 3.2.0).
 */
final readonly class OtpRequestAction implements ActionInterface, ConfigurableActionInterface
{
    /** Name des Eingabefelds am Schritt. */
    public const string INPUT = 'otpIdentifier';

    /** Interner Zustand für «Code prüfen». */
    public const string STATE = '__otp';

    /** Innerhalb dieser Zeit geht an dieselbe Kennung und an dieselbe Adresse keine zweite Mail. */
    public const int RESEND_SECONDS = 60;

    /**
     * Höchstens so viele Mails gehen in einer Stunde an dieselbe Adresse; kennt die Bremse
     * den Anfragenden, je Anfragendem. Wer die Kennung einer Person kennt, braucht dann nur
     * sein eigenes Kontingent auf, nicht ihres.
     */
    public const int MAX_PER_HOUR = 5;

    /**
     * Kennt die Bremse den Anfragenden: höchstens so viele Mails gehen in einer Stunde an
     * dieselbe Adresse, von allen zusammen (gegen Spam über viele Anschlüsse).
     */
    public const int MAX_PER_HOUR_OVERALL = 20;

    private const int DEFAULT_MINUTES = 10;

    public function __construct(
        private DataGateway $data,
        private MailerInterface $mailer,
        private ?TemplateRepositoryInterface $templates = null,
        private PlaceholderRenderer $renderer = new PlaceholderRenderer(),
        private ClockInterface $clock = new SystemClock(),
        private ?OtpThrottleInterface $throttle = null,
        private ?RequestOriginInterface $origin = null,
        private LoggerInterface $logger = new NullLogger(),
    ) {
    }

    public function label(): string
    {
        return 'Code anfordern';
    }

    public function configSchema(): array
    {
        return [
            ['name' => 'entity', 'label' => 'Tabelle', 'type' => 'entity-ref'],
            ['name' => 'field', 'label' => 'Suchfeld (wird mit der Eingabe verglichen)', 'type' => 'field-ref'],
            ['name' => 'emailField', 'label' => 'E-Mail-Feld (erhält den Code)', 'type' => 'field-ref'],
            ['name' => 'templateId', 'label' => 'E-Mail-Vorlage (Platzhalter {{otpCode}})', 'type' => 'template-ref'],
            ['name' => 'validMinutes', 'label' => 'Gültigkeit in Minuten', 'type' => 'number'],
        ];
    }

    public function execute(WorkflowInstance $instance, Step $step): ActionResult
    {
        $entity = self::text($step->config, 'entity');
        $field = self::text($step->config, 'field');
        $emailField = self::text($step->config, 'emailField');
        if ($entity === '' || $field === '' || $emailField === '') {
            throw new WorkflowException("Schritt '{$step->name}': Tabelle, Suchfeld und E-Mail-Feld müssen gewählt sein.");
        }
        $model = $this->data->model($entity);
        $model->field($field);
        $model->field($emailField);

        $input = $instance->context[self::INPUT] ?? '';
        $input = is_scalar($input) ? trim((string) $input) : '';
        $inputHash = hash('sha256', $input);
        // Vor der Suche: Fehlt die Vorlage, scheitert der Schritt für jede Kennung gleich.
        $template = $this->template($step);
        $now = $this->clock->now();

        // Dieselbe Kennung kurz nacheinander: der vorige Code gilt weiter, keine zweite Mail.
        $previous = $instance->context[self::STATE] ?? null;
        $sameInput = is_array($previous) && ($previous['input'] ?? null) === $inputHash;
        if ($sameInput && is_string($previous['sentAt'] ?? null)
            && $now->getTimestamp() - (new \DateTimeImmutable($previous['sentAt']))->getTimestamp() < self::RESEND_SECONDS) {
            return ActionResult::of(['otpRequested' => true]);
        }

        $minutes = self::minutes($step->config['validMinutes'] ?? null);
        $code = sprintf('%06d', random_int(0, 999_999));
        $salt = bin2hex(random_bytes(16));
        $recordId = null;

        $hits = $input === '' ? [] : $this->data->find($entity, [new Condition($field, ConditionOperator::Eq, $input)], 2);
        if (count($hits) === 1) {
            $address = $hits[0]->get($emailField);
            $address = is_string($address) ? trim($address) : '';
            if (filter_var($address, \FILTER_VALIDATE_EMAIL) !== false) {
                try {
                    if ($this->mayMail($entity, $field, $input, $address, $now)) {
                        if ($this->send($instance, $step, $template, $address, $code, $minutes)) {
                            $recordId = $hits[0]->id;
                        }
                    } elseif ($sameInput) {
                        // Gebremst, aber der vorige Code dieser Kennung im selben Durchlauf gilt weiter.
                        return ActionResult::of(['otpRequested' => true]);
                    }
                } catch (\Throwable $e) {
                    // Einheitlich behandelt (ADR 13, Nachtrag 3.7.1): nur ins Log, der Ablauf geht weiter.
                    $this->logFailure($instance, $step, $e);
                }
            }
        }

        return ActionResult::of([
            'otpRequested' => true,
            self::STATE => [
                // Ohne Datensatz ein Hash, zu dem es keinen Code gibt: «Code prüfen» lehnt
                // dann so ab wie bei einem falschen Code.
                'hash' => $recordId !== null ? hash_hmac('sha256', $code, $salt) : bin2hex(random_bytes(32)),
                'salt' => $salt,
                'expiresAt' => Duration::elapsed($now, $minutes * 60)->format(\DATE_ATOM),
                'sentAt' => $now->format(\DATE_ATOM),
                'attempts' => 0,
                'entity' => $entity,
                'recordId' => $recordId,
                'input' => $inputHash,
            ],
        ]);
    }

    /**
     * Fragt die Bremse, ob jetzt eine Mail gehen darf. Sie sieht nur Hashes: die Kennung
     * zusammen mit Tabelle und Suchfeld, die Adresse klein geschrieben, den Anfragenden.
     */
    private function mayMail(string $entity, string $field, string $input, string $address, \DateTimeImmutable $now): bool
    {
        if ($this->throttle === null) {
            return true;
        }

        $identifierKey = hash('sha256', "otp-identifier\0{$entity}\0{$field}\0" . strtolower($input));
        $recipientKey = hash('sha256', "otp-recipient\0" . strtolower($address));
        if ($this->throttle instanceof RequesterAwareOtpThrottleInterface) {
            return $this->throttle->acquireFrom(
                $identifierKey,
                $recipientKey,
                hash('sha256', "otp-requester\0" . ($this->origin?->requester() ?? '')),
                $now,
                self::RESEND_SECONDS,
                self::MAX_PER_HOUR,
                self::MAX_PER_HOUR_OVERALL,
            );
        }

        // Eine Bremse wie in 3.3 kennt den Anfragenden nicht: je Adresse MAX_PER_HOUR.
        return $this->throttle->acquire($identifierKey, $recipientKey, $now, self::RESEND_SECONDS, self::MAX_PER_HOUR);
    }

    private function template(Step $step): ?Template
    {
        $id = self::text($step->config, 'templateId');
        if ($id === '') {
            return null;
        }

        return $this->templates?->findTemplate($id)
            ?? throw new WorkflowException("Schritt '{$step->name}': Vorlage '{$id}' nicht gefunden.");
    }

    /** Nur die Klasse des Fehlers: Sein Text nennt oft die Adresse. */
    private function logFailure(WorkflowInstance $instance, Step $step, \Throwable $e): void
    {
        $context = [
            'definition' => $instance->definitionId,
            'instanceId' => $instance->id,
            'step' => $step->name,
            'template' => self::text($step->config, 'templateId') ?: null,
            'error' => $e::class,
        ];
        if ($this->logger instanceof NullLogger) {
            error_log('wrkflw: workflow.otp_mail_failed ' . json_encode($context, \JSON_UNESCAPED_UNICODE | \JSON_PARTIAL_OUTPUT_ON_ERROR));

            return;
        }
        EmailAddresses::log($this->logger, LogLevel::ERROR, 'workflow.otp_mail_failed', $context);
    }

    /** @return bool ob die Mail hinausging */
    private function send(WorkflowInstance $instance, Step $step, ?Template $template, string $to, string $code, int $minutes): bool
    {
        $subject = 'Ihr Bestätigungscode';
        $body = '<p>Ihr Bestätigungscode lautet: <strong>{{otpCode}}</strong></p><p>Er gilt {{otpMinutes}} Minuten.</p>';
        $templateId = self::text($step->config, 'templateId');
        if ($template !== null) {
            $subject = $template->subject;
            $body = $template->body;
        }

        // Der Code steht nur in diesem lokalen Kontext, nie im Durchlauf.
        $context = ['otpCode' => $code, 'otpMinutes' => (string) $minutes] + $instance->publicContext();
        $html = $this->renderer->render($body, $context, html: true);
        try {
            $html = EmailAddresses::checkMail($html, $body, $this->logger, $instance, $step, $templateId);
        } catch (WorkflowException $e) {
            // Ein Fehler nach aussen verriete, dass es den Datensatz gibt. Darum nur ins Log.
            EmailAddresses::log($this->logger, LogLevel::ERROR, 'workflow.email_address_check_failed', [
                'definition' => $instance->definitionId,
                'instanceId' => $instance->id,
                'step' => $step->name,
                'template' => $templateId === '' ? null : $templateId,
                'error' => $e->getMessage(),
            ]);

            return false;
        }
        $this->mailer->send(new EmailMessage(
            to: $to,
            subject: $this->renderer->render($subject, $context),
            body: $html,
        ));

        return true;
    }

    private static function minutes(mixed $raw): int
    {
        $minutes = is_numeric($raw) ? (int) $raw : self::DEFAULT_MINUTES;

        return max(1, min(1440, $minutes));
    }

    /**
     * @param array<string, mixed> $config
     */
    private static function text(array $config, string $key): string
    {
        $value = $config[$key] ?? '';

        return is_string($value) ? trim($value) : '';
    }
}
