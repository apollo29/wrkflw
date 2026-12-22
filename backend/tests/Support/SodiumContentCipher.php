<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\ContentCipherInterface;

/** Eine Umsetzung des Ports, wie sie eine Host-App ohne Laravel schreibt; auch für `approval-worker.php`. */
final readonly class SodiumContentCipher implements ContentCipherInterface
{
    private string $key;

    public function __construct(#[\SensitiveParameter] string $password = 'test')
    {
        $this->key = hash('sha256', $password, true);
    }

    public function seal(#[\SensitiveParameter] string $plaintext): string
    {
        $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);

        return base64_encode($nonce . sodium_crypto_secretbox($plaintext, $nonce, $this->key));
    }

    public function open(string $sealed): string
    {
        $raw = (string) base64_decode($sealed, true);
        $plain = strlen($raw) < SODIUM_CRYPTO_SECRETBOX_NONCEBYTES ? false : sodium_crypto_secretbox_open(
            substr($raw, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES),
            substr($raw, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES),
            $this->key,
        );

        return $plain === false ? throw new \RuntimeException('Falscher Schlüssel.') : $plain;
    }
}
