<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\ConfigurableActionInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\DataGateway;

/**
 * «Code prüfen» (ADR 13): vergleicht den eingegebenen Code mit dem Hash aus «Code
 * anfordern». Ein falscher Code lehnt die Eingabe am Feld ab, der Schritt bleibt. Der
 * richtige liest wie der Datencheck die ID und gewählte Felder des Datensatzes in den
 * Kontext.
 */
final readonly class OtpVerifyAction implements ActionInterface, ConfigurableActionInterface
{
    /** Name des Eingabefelds am Schritt. */
    public const string INPUT = 'otpCode';

    public const string WRONG = 'Der Code stimmt nicht.';

    public const string RENEW = 'Bitte einen neuen Code anfordern.';

    private const int DEFAULT_ATTEMPTS = 5;

    public function __construct(
        private DataGateway $data,
        private ClockInterface $clock = new SystemClock(),
    ) {
    }

    public function label(): string
    {
        return 'Code prüfen';
    }

    public function configSchema(): array
    {
        return [
            ['name' => 'fields', 'label' => 'Weitere Felder in den Kontext', 'type' => 'field-ref-list'],
            ['name' => 'as', 'label' => 'Ergebnis-Variable', 'type' => 'text'],
            ['name' => 'maxAttempts', 'label' => 'Versuche je Code', 'type' => 'number'],
        ];
    }

    public function execute(WorkflowInstance $instance, Step $step): ActionResult
    {
        $raw = $instance->context[self::INPUT] ?? '';
        $code = is_scalar($raw) ? preg_replace('/\s+/', '', (string) $raw) ?? '' : '';
        // Der eingegebene Code bleibt nicht im Kontext stehen.
        $cleared = [self::INPUT => null];

        $state = $instance->context[OtpRequestAction::STATE] ?? null;
        if (!is_array($state) || !is_string($state['hash'] ?? null) || !is_string($state['salt'] ?? null)) {
            return ActionResult::reject([self::INPUT => self::RENEW], $cleared);
        }

        $attempts = is_int($state['attempts'] ?? null) ? $state['attempts'] : 0;
        $expiresAt = is_string($state['expiresAt'] ?? null) ? new \DateTimeImmutable($state['expiresAt']) : null;
        if ($attempts >= self::maxAttempts($step->config['maxAttempts'] ?? null)
            || $expiresAt === null || $this->clock->now() >= $expiresAt) {
            return ActionResult::reject([self::INPUT => self::RENEW], $cleared);
        }

        $recordId = is_string($state['recordId'] ?? null) ? $state['recordId'] : null;
        if ($code === '' || !hash_equals($state['hash'], hash_hmac('sha256', $code, $state['salt'])) || $recordId === null) {
            $state['attempts'] = $attempts + 1;

            return ActionResult::reject([self::INPUT => self::WRONG], $cleared + [OtpRequestAction::STATE => $state]);
        }

        $as = is_string($step->config['as'] ?? null) && trim($step->config['as']) !== '' ? trim($step->config['as']) : 'bestaetigt';
        $entity = is_string($state['entity'] ?? null) ? $state['entity'] : '';
        $extra = CheckDataAction::fieldList($step->config['fields'] ?? null);
        $record = $extra !== [] && $entity !== '' ? $this->data->load($entity, $recordId) : null;

        $result = $cleared + [
            OtpRequestAction::STATE => null,
            $as => $recordId,
            $as . 'Verified' => true,
        ];
        foreach ($extra as $name) {
            $result[$as . '_' . $name] = $record?->get($name);
        }

        return ActionResult::of($result);
    }

    private static function maxAttempts(mixed $raw): int
    {
        return is_numeric($raw) ? max(1, (int) $raw) : self::DEFAULT_ATTEMPTS;
    }
}
