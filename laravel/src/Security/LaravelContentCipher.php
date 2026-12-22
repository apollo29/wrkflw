<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Security;

use Illuminate\Contracts\Encryption\Encrypter;
use WorkflowEngine\Contracts\ContentCipherInterface;

/**
 * Inhalte der Durchläufe, verschlüsselt mit dem `APP_KEY` der Host-App wie bei `Crypt` (ADR 22). Nach
 * einem Wechsel liest Laravel sie mit `APP_PREVIOUS_KEYS`; der alte Schlüssel muss dort bleiben.
 */
final readonly class LaravelContentCipher implements ContentCipherInterface
{
    public function __construct(private Encrypter $encrypter)
    {
    }

    public function seal(#[\SensitiveParameter] string $plaintext): string
    {
        return $this->encrypter->encrypt($plaintext, false);
    }

    public function open(string $sealed): string
    {
        $plain = $this->encrypter->decrypt($sealed, false);

        return is_string($plain) ? $plain : throw new \UnexpectedValueException('Kein Text.');
    }
}
