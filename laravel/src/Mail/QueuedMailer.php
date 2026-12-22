<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Mail;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Mail\Factory;
use Illuminate\Contracts\Mail\MailQueue;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Exception\ExceptionInterface;
use WorkflowEngine\Contracts\EmailMessage;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Laravel\Support\Settings;

/**
 * Reiht Mails in die Queue ein (ADR 20). Für die Engine ist die Mail damit erledigt; die
 * Zustellung wiederholt nur die Queue. Adressen prüft der Adapter vorher, damit ein Tippfehler
 * im Durchlauf sichtbar wird und nicht erst im Worker.
 */
final readonly class QueuedMailer implements MailerInterface
{
    public function __construct(
        private Factory $mail,
        private Settings $settings,
        private Repository $config,
    ) {
    }

    public function send(EmailMessage $message): void
    {
        $connection = $this->settings->text('mail.queue_connection');
        $recipients = self::addresses(preg_split('/[,;]/', $message->to) ?: []);
        if ($recipients === []) {
            throw new InvalidAddressException('Die E-Mail hat keinen Empfänger.');
        }

        $mail = new WorkflowMail(
            recipients: $recipients,
            subject: $message->subject,
            body: $message->body,
            sender: self::addresses([$message->from])[0] ?? null,
            copies: self::addresses($message->cc),
            blindCopies: self::addresses($message->bcc),
            tries: max(1, $this->settings->int('mail.tries', 5)),
            backoff: $this->settings->ints('mail.backoff', [60, 300, 900, 3600]),
            announceFailure: !$this->isSync($connection),
        );
        $mail->onConnection($connection)->onQueue($this->settings->text('mail.queue'));

        $mailer = $this->mail->mailer($this->settings->text('mail.mailer'));
        if (!$mailer instanceof MailQueue) {
            throw new \LogicException('Der Mailer von Laravel kann keine Mails einreihen.');
        }
        $mailer->queue($mail);
    }

    /** Ohne Queue (`sync`) geht die Mail sofort hinaus, und ein Fehler kommt zur Engine zurück. */
    private function isSync(?string $connection): bool
    {
        $connection ??= $this->config->get('queue.default');

        return is_string($connection) && $this->config->get("queue.connections.{$connection}.driver") === 'sync';
    }

    /**
     * @param array<array-key, string> $raw `name@example.com` oder `Name <name@example.com>`
     *
     * @return list<Address>
     */
    private static function addresses(array $raw): array
    {
        $out = [];
        foreach ($raw as $text) {
            $text = trim($text);
            if ($text === '') {
                continue;
            }
            try {
                $out[] = Address::create($text);
            } catch (ExceptionInterface) {
                // Ohne die Adresse: Der Text steht im Verlauf und im Log.
                throw new InvalidAddressException('Die E-Mail hat eine ungültige Adresse.');
            }
        }

        return $out;
    }
}
