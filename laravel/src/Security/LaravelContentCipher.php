<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Security;

use Illuminate\Contracts\Encryption\Encrypter;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;

/**
 * Inhalte der Durchläufe, verschlüsselt mit dem `APP_KEY` der Host-App wie bei `Crypt` (ADR 22). Nach
 * einem Wechsel liest Laravel sie mit `APP_PREVIOUS_KEYS`; der alte Schlüssel muss dort bleiben.
 *
 * `Encrypter` kennt keine zusätzlichen Daten. Der Zweck steht darum verschlüsselt vor dem Inhalt.
 */
final readonly class LaravelContentCipher implements ContentCipherInterface
{
    public function __construct(private Encrypter $encrypter)
    {
    }

    public function seal(#[\SensitiveParameter] string $plaintext, ContentPurpose $purpose): string
    {
        return $this->encrypter->encrypt($purpose->toString() . "\n" . $plaintext, false);
    }

    public function open(string $sealed, ContentPurpose $purpose): string
    {
        $plain = $this->encrypter->decrypt($sealed, false);

        $prefix = $purpose->toString() . "\n";

        return is_string($plain) && str_starts_with($plain, $prefix)
            ? substr($plain, strlen($prefix))
            : throw new \UnexpectedValueException('Der Inhalt gehört an eine andere Stelle.');
    }
}
