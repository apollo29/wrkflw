<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;

/** Ein Schlüsseldienst, der die nächsten `$failures` Male nicht öffnet. */
final class FlakyContentCipher implements ContentCipherInterface
{
    public int $failures = 0;

    private readonly SodiumContentCipher $cipher;

    public function __construct()
    {
        $this->cipher = new SodiumContentCipher();
    }

    public function seal(#[\SensitiveParameter] string $plaintext, ContentPurpose $purpose): string
    {
        return $this->cipher->seal($plaintext, $purpose);
    }

    public function open(string $sealed, ContentPurpose $purpose): string
    {
        if ($this->failures > 0) {
            --$this->failures;
            throw new \RuntimeException('Dienst nicht erreichbar.');
        }

        return $this->cipher->open($sealed, $purpose);
    }
}
