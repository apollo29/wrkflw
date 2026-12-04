<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\RequesterAwareOtpThrottleInterface;

/** Bremse für Bestätigungscodes im Arbeitsspeicher, mit denselben Regeln wie PdoOtpThrottle. */
final class InMemoryOtpThrottle implements RequesterAwareOtpThrottleInterface
{
    /** @var list<array{identifier: string, recipient: string, requester: string, at: int}> */
    public array $sent = [];

    public function acquire(
        string $identifierKey,
        string $recipientKey,
        \DateTimeImmutable $now,
        int $resendSeconds,
        int $perHour,
    ): bool {
        return $this->acquireFrom($identifierKey, $recipientKey, '', $now, $resendSeconds, $perHour, $perHour);
    }

    public function acquireFrom(
        string $identifierKey,
        string $recipientKey,
        string $requesterKey,
        \DateTimeImmutable $now,
        int $resendSeconds,
        int $perRequesterHour,
        int $perHour,
    ): bool {
        $at = $now->getTimestamp();
        $lastHour = 0;
        $fromRequester = 0;
        foreach ($this->sent as $entry) {
            $age = $at - $entry['at'];
            if ($age < $resendSeconds && ($entry['identifier'] === $identifierKey || $entry['recipient'] === $recipientKey)) {
                return false;
            }
            if ($age < 3600 && $entry['recipient'] === $recipientKey) {
                $lastHour++;
                if ($entry['requester'] === $requesterKey) {
                    $fromRequester++;
                }
            }
        }
        if ($fromRequester >= $perRequesterHour || $lastHour >= $perHour) {
            return false;
        }
        $this->sent[] = ['identifier' => $identifierKey, 'recipient' => $recipientKey, 'requester' => $requesterKey, 'at' => $at];

        return true;
    }
}
