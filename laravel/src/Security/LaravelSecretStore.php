<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Security;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Contracts\Encryption\Encrypter as EncrypterContract;
use Illuminate\Encryption\Encrypter;
use WorkflowEngine\Contracts\SecretStoreInterface;
use WorkflowEngine\Security\Secret;
use WorkflowEngine\Security\SecretException;

/**
 * Zugangsdaten der Datenquellen, verschlüsselt mit dem `APP_KEY` der Host-App. Nach einem Wechsel
 * liest Laravel sie mit `APP_PREVIOUS_KEYS`; `php artisan wrkflw:rotate-secrets` verschlüsselt sie
 * neu, danach kann der alte Schlüssel weg.
 */
final readonly class LaravelSecretStore implements SecretStoreInterface
{
    private const string PREFIX = 'laravel:';

    public function __construct(private EncrypterContract $encrypter, private string $cipher)
    {
    }

    public function encrypt(#[\SensitiveParameter] string $plaintext): string
    {
        return self::PREFIX . $this->encrypter->encrypt($plaintext, false);
    }

    public function decrypt(string $ciphertext): Secret
    {
        if (!str_starts_with($ciphertext, self::PREFIX)) {
            throw new SecretException('Unbekanntes Format verschlüsselter Zugangsdaten.');
        }

        return new Secret(self::open($this->encrypter, $ciphertext)
            ?? throw new SecretException('Zugangsdaten lassen sich nicht entschlüsseln: beschädigt oder mit einem anderen APP_KEY verschlüsselt (APP_PREVIOUS_KEYS).'));
    }

    public function needsReencryption(string $ciphertext): bool
    {
        if (!str_starts_with($ciphertext, self::PREFIX)) {
            return true;
        }

        // Nur mit dem heutigen Schlüssel, ohne die früheren.
        return self::open(new Encrypter($this->encrypter->getKey(), $this->cipher), $ciphertext) === null;
    }

    private static function open(EncrypterContract $encrypter, string $ciphertext): ?string
    {
        try {
            $plain = $encrypter->decrypt(substr($ciphertext, strlen(self::PREFIX)), false);
        } catch (DecryptException) {
            return null;
        }

        return is_string($plain) ? $plain : null;
    }
}
