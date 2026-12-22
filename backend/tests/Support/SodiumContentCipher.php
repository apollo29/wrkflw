<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;

/** Eine Umsetzung des Ports, wie sie eine Host-App ohne Laravel schreibt; auch für `approval-worker.php`. */
final readonly class SodiumContentCipher implements ContentCipherInterface
{
    private string $key;

    public function __construct(#[\SensitiveParameter] string $password = 'test')
    {
        $this->key = hash('sha256', $password, true);
    }

    public function seal(#[\SensitiveParameter] string $plaintext, ContentPurpose $purpose): string
    {
        $nonce = random_bytes(SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES);

        return base64_encode($nonce . sodium_crypto_aead_xchacha20poly1305_ietf_encrypt($plaintext, $purpose->toString(), $nonce, $this->key));
    }

    public function open(string $sealed, ContentPurpose $purpose): string
    {
        $raw = (string) base64_decode($sealed, true);
        $plain = strlen($raw) < SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES ? false : sodium_crypto_aead_xchacha20poly1305_ietf_decrypt(
            substr($raw, SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES),
            $purpose->toString(),
            substr($raw, 0, SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES),
            $this->key,
        );

        return $plain === false ? throw new \RuntimeException('Falscher Schlüssel.') : $plain;
    }
}
