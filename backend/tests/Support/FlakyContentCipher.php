<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;

/** Ein Schlüsseldienst, der die nächsten `$failures` Male nicht öffnet oder genau beim `$failAt`-ten Aufruf ausfällt. */
final class FlakyContentCipher implements ContentCipherInterface
{
    public int $failures = 0;

    /** Aufruf von `seal()` oder `open()`, der scheitert, ab 1 gezählt; 0 = keiner */
    public int $failAt = 0;

    public int $calls = 0;

    /** Lesen geht, Verschlüsseln nicht, etwa weil dem Dienst ein Recht fehlt */
    public bool $readOnly = false;

    private readonly SodiumContentCipher $cipher;

    public function __construct()
    {
        $this->cipher = new SodiumContentCipher();
    }

    public function seal(#[\SensitiveParameter] string $plaintext, ContentPurpose $purpose): string
    {
        $this->count();
        if ($this->readOnly) {
            throw new \RuntimeException('Kein Recht zum Verschlüsseln.');
        }

        return $this->cipher->seal($plaintext, $purpose);
    }

    public function open(string $sealed, ContentPurpose $purpose): string
    {
        $this->count();
        if ($this->failures > 0) {
            --$this->failures;
            throw new \RuntimeException('Dienst nicht erreichbar.');
        }

        return $this->cipher->open($sealed, $purpose);
    }

    private function count(): void
    {
        if (++$this->calls === $this->failAt) {
            throw new \RuntimeException('Dienst nicht erreichbar.');
        }
    }
}
