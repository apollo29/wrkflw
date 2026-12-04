<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\OtpThrottleInterface;

/** Bremse für Bestätigungscodes im Arbeitsspeicher, mit denselben Regeln wie PdoOtpThrottle. */
final class InMemoryOtpThrottle implements OtpThrottleInterface
{
    /** @var list<array{identifier: string, recipient: string, at: int}> */
    public array $sent = [];

    public function acquire(string $identifierKey, string $recipientKey, \DateTimeImmutable $now, int $resendSeconds, int $perHour): bool
    {
        $at = $now->getTimestamp();
        $lastHour = 0;
        foreach ($this->sent as $entry) {
            $age = $at - $entry['at'];
            if ($age < $resendSeconds && ($entry['identifier'] === $identifierKey || $entry['recipient'] === $recipientKey)) {
                return false;
            }
            if ($age < 3600 && $entry['recipient'] === $recipientKey) {
                $lastHour++;
            }
        }
        if ($lastHour >= $perHour) {
            return false;
        }
        $this->sent[] = ['identifier' => $identifierKey, 'recipient' => $recipientKey, 'at' => $at];

        return true;
    }
}
