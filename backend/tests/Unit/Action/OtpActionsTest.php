<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Action;

use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use Psr\Log\NullLogger;
use WorkflowEngine\Action\OtpRequestAction;
use WorkflowEngine\Action\OtpVerifyAction;
use WorkflowEngine\Contracts\EmailMessage;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Contracts\OtpThrottleInterface;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Exception\ActionFailedException;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\ThrowingLogger;

/**
 * Bestätigungscode (ADR 13): Kennung eingeben, Code per Mail an die Adresse des
 * Datensatzes, Code eingeben. Unbekannte Kennungen verraten nichts.
 */
final class OtpActionsTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->setUpWith(new FrozenClock());
    }

    private function setUpWith(FrozenClock $clock): void
    {
        $this->h = new EngineHarness(clock: $clock);
        $this->h->addModel(
            DataModel::define('person', 'Personen')
                ->text('name', 'Name')
                ->text('nummer', 'Nummer')
                ->text('email', 'E-Mail')
                ->build(),
        );
        $this->h->storage->seed('person', [
            ['id' => 'P-1', 'name' => 'Ina Test', 'nummer' => '4711', 'email' => 'ina@example.org'],
            ['id' => 'P-2', 'name' => 'Leo Leer', 'nummer' => '0815', 'email' => ''],
            ['id' => 'P-3', 'name' => 'Zwilling A', 'nummer' => '2222', 'email' => 'a@example.org'],
            ['id' => 'P-4', 'name' => 'Zwilling B', 'nummer' => '2222', 'email' => 'b@example.org'],
            ['id' => 'P-5', 'name' => 'Mia Mehr', 'nummer' => '5555', 'email' => 'mia@example.org'],
            // Zweiter Datensatz mit derselben Adresse wie P-1, anders geschrieben.
            ['id' => 'P-6', 'name' => 'Ina Zweitkonto', 'nummer' => '4712', 'email' => 'INA@example.org'],
        ]);
    }

    /** @param array<string, mixed> $request */
    private function start(array $request = []): string
    {
        $this->h->define([
            'id' => 'otp',
            'startStep' => 'anfordern',
            'steps' => [
                'anfordern' => [
                    'type' => 'interactive',
                    'action' => 'otp_request',
                    'actionOn' => ['senden'],
                    'config' => $request + ['entity' => 'person', 'field' => 'nummer', 'emailField' => 'email'],
                    'ui' => ['fields' => [['name' => OtpRequestAction::INPUT, 'label' => 'Ihre Nummer', 'type' => 'text']]],
                    'transitions' => [['to' => 'pruefen', 'event' => 'senden']],
                ],
                'pruefen' => [
                    'type' => 'interactive',
                    'action' => 'otp_verify',
                    'actionOn' => ['bestaetigen'],
                    'config' => ['fields' => ['name'], 'as' => 'person'],
                    'ui' => ['fields' => [['name' => OtpVerifyAction::INPUT, 'label' => 'Code', 'type' => 'text']]],
                    'transitions' => [
                        ['to' => 'ok', 'event' => 'bestaetigen'],
                        ['to' => 'anfordern', 'event' => 'neu'],
                    ],
                ],
                'ok' => [],
            ],
        ]);

        return $this->h->engine->start('otp')->id;
    }

    private function request(string $id, string $kennung): WorkflowInstance
    {
        return $this->h->engine->handleEvent($id, 'senden', [OtpRequestAction::INPUT => $kennung]);
    }

    private function mailsSent(): int
    {
        return count($this->h->mailer->sent);
    }

    private function mailsTo(string $address): int
    {
        return count(array_filter($this->h->mailer->sent, static fn ($m): bool => $m->to === $address));
    }

    private function sentCode(): string
    {
        self::assertSame(1, preg_match('/\b(\d{6})\b/', $this->h->mailer->last()->body, $m));

        return $m[1];
    }

    /** @return list<string> */
    private function rejection(string $id, string $code): array
    {
        try {
            $this->h->engine->handleEvent($id, 'bestaetigen', [OtpVerifyAction::INPUT => $code]);
        } catch (InputRejectedException $e) {
            return array_values($e->fields);
        }
        self::fail('Der Code hätte abgelehnt werden müssen.');
    }

    public function testSendsASixDigitCodeToTheAddressOfTheRecord(): void
    {
        $id = $this->start();

        $instance = $this->request($id, ' 4711 ');

        self::assertSame('pruefen', $instance->currentStep);
        self::assertCount(1, $this->h->mailer->sent);
        self::assertSame('ina@example.org', $this->h->mailer->last()->to);
        self::assertMatchesRegularExpression('/^\d{6}$/', $this->sentCode());
        self::assertTrue($instance->publicContext()['otpRequested']);
    }

    public function testTheCodeNeverLeavesTheEngine(): void
    {
        $id = $this->start();
        $instance = $this->request($id, '4711');
        $code = $this->sentCode();

        $public = json_encode($instance->publicContext(), \JSON_THROW_ON_ERROR);
        self::assertStringNotContainsString($code, $public);
        self::assertStringNotContainsString('ina@example.org', $public);
        $history = json_encode(array_map(static fn (HistoryEntry $e): array => $e->detail, $this->h->repo->findHistory($id)), \JSON_THROW_ON_ERROR);
        self::assertStringNotContainsString($code, $history);
        self::assertStringNotContainsString('ina@example.org', $history);
        self::assertStringNotContainsString($code, json_encode($instance->context, \JSON_THROW_ON_ERROR), 'Nur ein Hash darf gespeichert werden.');
    }

    public function testTheRightCodeConfirmsAndReadsTheRecord(): void
    {
        $id = $this->start();
        $this->request($id, '4711');

        $instance = $this->h->engine->handleEvent($id, 'bestaetigen', [OtpVerifyAction::INPUT => $this->sentCode()]);

        self::assertSame('ok', $instance->currentStep);
        self::assertSame('P-1', $instance->context['person']);
        self::assertTrue($instance->context['personVerified']);
        self::assertSame('Ina Test', $instance->context['person_name']);
        self::assertNull($instance->context[OtpVerifyAction::INPUT]);
        self::assertNull($instance->context[OtpRequestAction::STATE] ?? null, 'Der Zustand wird nach der Bestätigung verworfen.');
    }

    public function testAWrongCodeIsRejectedAtTheFieldAndTheStepStays(): void
    {
        $id = $this->start();
        $this->request($id, '4711');
        $code = $this->sentCode();

        self::assertSame(['Der Code stimmt nicht.'], $this->rejection($id, $code === '000000' ? '111111' : '000000'));

        $stored = $this->h->reload($id);
        self::assertSame('pruefen', $stored->currentStep);
        self::assertNull($stored->context[OtpVerifyAction::INPUT]);
        self::assertSame('ok', $this->h->engine->handleEvent($id, 'bestaetigen', [OtpVerifyAction::INPUT => $code])->currentStep);
    }

    public function testAfterTooManyAttemptsEvenTheRightCodeNeedsANewOne(): void
    {
        $id = $this->start();
        $this->request($id, '4711');
        $code = $this->sentCode();
        $wrong = $code === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->rejection($id, $wrong);
        }

        self::assertSame(['Bitte einen neuen Code anfordern.'], $this->rejection($id, $code));
    }

    public function testTheCodeExpires(): void
    {
        $id = $this->start(['validMinutes' => 5]);
        $this->request($id, '4711');
        $code = $this->sentCode();

        $this->h->clock->advance('+6 minutes');

        self::assertSame(['Bitte einen neuen Code anfordern.'], $this->rejection($id, $code));
    }

    /** Auch über die Zeitumstellungen vom 28.3.2027 und 31.10.2027 gilt der Code genau so lange wie eingestellt. */
    public function testTheCodeExpiresOnTimeAcrossAClockChange(): void
    {
        foreach (['2027-03-28 00:55:00', '2027-10-31 00:55:00'] as $now) {
            foreach (['Europe/Zurich', 'UTC'] as $zone) {
                $clock = FrozenClock::atUtc($now, $zone);
                $this->setUpWith($clock);
                $id = $this->start(['validMinutes' => 10]);
                $this->request($id, '4711');
                $code = $this->sentCode();

                $clock->elapse(599);
                self::assertNotSame(['Bitte einen neuen Code anfordern.'], $this->rejection($id, $code === '000000' ? '111111' : '000000'), 'noch gültig');
                $clock->elapse(1);
                self::assertSame(['Bitte einen neuen Code anfordern.'], $this->rejection($id, $code));
            }
        }
    }

    /** @return iterable<string, array{string}> */
    public static function nothingToSend(): iterable
    {
        yield 'unbekannt' => ['9999'];
        yield 'ohne Adresse' => ['0815'];
        yield 'mehrdeutig' => ['2222'];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('nothingToSend')]
    public function testWithoutAClearRecipientNothingIsSentButTheFlowLooksTheSame(string $kennung): void
    {
        $id = $this->start();

        $instance = $this->request($id, $kennung);

        self::assertSame('pruefen', $instance->currentStep);
        self::assertSame([], $this->h->mailer->sent);
        self::assertTrue($instance->publicContext()['otpRequested']);
        self::assertSame(['Der Code stimmt nicht.'], $this->rejection($id, '123456'));
    }

    public function testANewCodeWithinAMinuteSendsNoSecondMail(): void
    {
        $id = $this->start();
        $this->request($id, '4711');
        $first = $this->sentCode();

        $this->h->engine->handleEvent($id, 'neu');
        $this->request($id, '4711');
        self::assertSame(1, $this->mailsSent());

        $this->h->clock->advance('+61 seconds');
        $this->h->engine->handleEvent($id, 'neu');
        $this->request($id, '4711');
        self::assertSame(2, $this->mailsSent());
        $second = $this->sentCode();

        if ($first !== $second) {
            self::assertSame(['Der Code stimmt nicht.'], $this->rejection($id, $first));
        }
        self::assertSame('ok', $this->h->engine->handleEvent($id, 'bestaetigen', [OtpVerifyAction::INPUT => $second])->currentStep);
    }

    public function testSwitchingIdentifiersSendsNoSecondMailWithinTheLock(): void
    {
        $id = $this->start();
        $this->request($id, '4711');

        foreach (['5555', '4711', '5555', '4711'] as $kennung) {
            $this->h->engine->handleEvent($id, 'neu');
            $instance = $this->request($id, $kennung);
            self::assertSame('pruefen', $instance->currentStep);
            self::assertTrue($instance->publicContext()['otpRequested']);
        }

        self::assertSame(1, $this->mailsTo('ina@example.org'));
        self::assertSame(1, $this->mailsTo('mia@example.org'));
    }

    public function testANewFlowSendsNoSecondMailWithinTheLock(): void
    {
        $this->request($this->start(), '4711');
        $code = $this->sentCode();

        $second = $this->start();
        $instance = $this->request($second, '4711');

        self::assertSame(1, $this->mailsSent());
        self::assertSame('pruefen', $instance->currentStep);
        self::assertTrue($instance->publicContext()['otpRequested']);
        self::assertSame(['Der Code stimmt nicht.'], $this->rejection($second, $code), 'Gesperrt sieht aus wie eine unbekannte Kennung.');

        $this->h->clock->advance('+61 seconds');
        $this->request($this->start(), '4711');
        self::assertSame(2, $this->mailsSent());
    }

    public function testIdentifiersOfTheSameAddressShareTheLock(): void
    {
        $this->request($this->start(), '4711');
        $this->request($this->start(), '4712');

        self::assertSame(1, $this->mailsSent());
    }

    public function testAtMostFiveMailsPerHourGoToOneAddressFromOneRequester(): void
    {
        for ($i = 0; $i < 7; $i++) {
            $this->request($this->start(), $i % 2 === 0 ? '4711' : '4712');
            $this->h->clock->advance('+61 seconds');
        }
        self::assertSame(OtpRequestAction::MAX_PER_HOUR, $this->mailsSent());
        self::assertSame(0, $this->mailsTo('mia@example.org'));

        $this->request($this->start(), '5555');
        self::assertSame(1, $this->mailsTo('mia@example.org'), 'Die Obergrenze gilt je Adresse.');

        $this->h->clock->advance('+1 hour');
        $this->request($this->start(), '4711');
        self::assertSame(7, $this->mailsSent());
    }

    /**
     * Wer die Kennung einer Person kennt, braucht ihr Kontingent nicht mehr auf: Er hat
     * sein eigenes. Die Person bekommt von ihrem Anschluss aus weiter einen Code.
     */
    public function testAThirdPartyCannotUseUpThePersonsQuota(): void
    {
        $this->h->origin->requester = 'angreifer';
        for ($i = 0; $i < OtpRequestAction::MAX_PER_HOUR + 2; $i++) {
            $this->request($this->start(), '4711');
            $this->h->clock->advance('+61 seconds');
        }
        self::assertSame(OtpRequestAction::MAX_PER_HOUR, $this->mailsTo('ina@example.org'));

        $this->h->origin->requester = 'ina';
        $id = $this->start();
        $this->request($id, '4711');

        self::assertSame(OtpRequestAction::MAX_PER_HOUR + 1, $this->mailsTo('ina@example.org'));
        self::assertSame('ok', $this->h->engine->handleEvent($id, 'bestaetigen', [OtpVerifyAction::INPUT => $this->sentCode()])->currentStep);
    }

    /** Gegen Spam über viele Anschlüsse: je Adresse insgesamt höchstens 20 pro Stunde. */
    public function testAtMostTwentyMailsPerHourGoToOneAddressOverall(): void
    {
        $requesters = intdiv(OtpRequestAction::MAX_PER_HOUR_OVERALL, OtpRequestAction::MAX_PER_HOUR) + 1;
        for ($r = 0; $r < $requesters; $r++) {
            $this->h->origin->requester = "anschluss-{$r}";
            for ($i = 0; $i < OtpRequestAction::MAX_PER_HOUR; $i++) {
                $this->request($this->start(), '4711');
                $this->h->clock->advance('+61 seconds');
            }
        }

        self::assertSame(OtpRequestAction::MAX_PER_HOUR_OVERALL, $this->mailsTo('ina@example.org'));
    }

    /** Eine Bremse wie in 3.3 (nur `OtpThrottleInterface`) läuft weiter: je Adresse `MAX_PER_HOUR`. */
    public function testAThrottleFrom33StillGetsThePerAddressLimit(): void
    {
        $throttle = new class () implements OtpThrottleInterface {
            /** @var list<int> */
            public array $perHour = [];

            public function acquire(string $identifierKey, string $recipientKey, \DateTimeImmutable $now, int $resendSeconds, int $perHour): bool
            {
                $this->perHour[] = $perHour;

                return true;
            }
        };
        $this->h->origin->requester = 'angreifer';
        $this->h->actions->register('otp_request', new OtpRequestAction(
            $this->h->data,
            $this->h->mailer,
            $this->h->templates,
            clock: $this->h->clock,
            throttle: $throttle,
            origin: $this->h->origin,
        ));

        $this->request($this->start(), '4711');

        self::assertSame([OtpRequestAction::MAX_PER_HOUR], $throttle->perHour);
        self::assertSame(1, $this->mailsSent());
    }

    public function testWhileLockedThePreviousCodeOfTheSameFlowStillHolds(): void
    {
        $first = $this->start();
        $this->request($first, '4711');
        $code = $this->sentCode();

        // Ein zweiter Durchlauf (etwa ein zweiter Tab) holt eine Minute später einen Code.
        $this->h->clock->advance('+61 seconds');
        $this->request($this->start(), '4711');
        $this->h->engine->handleEvent($first, 'neu');
        $this->request($first, '4711');

        self::assertSame(2, $this->mailsSent());
        self::assertSame('ok', $this->h->engine->handleEvent($first, 'bestaetigen', [OtpVerifyAction::INPUT => $code])->currentStep);
    }

    public function testTheThrottleSeesOnlyHashes(): void
    {
        $this->request($this->start(), '4711');

        self::assertCount(1, $this->h->otpThrottle->sent);
        $entry = $this->h->otpThrottle->sent[0];
        self::assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $entry['identifier']);
        self::assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $entry['recipient']);
        self::assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $entry['requester']);
        self::assertNotSame($entry['identifier'], $entry['recipient']);
    }

    public function testATemplateCanCarryTheCode(): void
    {
        $this->h->templates->saveTemplate(new Template('otp-mail', 'Code', TemplateType::Email, 'Ihr Code für {{name}}', '<p>Code: {{otpCode}}</p><a href="javascript:x()">x</a>'));
        $id = $this->start(['templateId' => 'otp-mail']);

        $this->request($id, '4711');

        self::assertStringStartsWith('Ihr Code', $this->h->mailer->last()->subject);
        self::assertStringContainsString('<p>Code: ' . $this->sentCode() . '</p><a href="#">x</a>', $this->h->mailer->last()->body);
    }

    public function testVerifyNeedsARequestInTheSameFlow(): void
    {
        $this->expectExceptionMessageMatches('/Code anfordern/');
        $this->h->define([
            'id' => 'nur-pruefen', 'startStep' => 'pruefen',
            'steps' => [
                'pruefen' => [
                    'type' => 'interactive', 'action' => 'otp_verify',
                    'ui' => ['fields' => [['name' => OtpVerifyAction::INPUT]]],
                    'transitions' => [['to' => 'ok', 'event' => 'bestaetigen']],
                ],
                'ok' => [],
            ],
        ]);
    }

    public function testTheValidatorChecksTablesAndFields(): void
    {
        $this->expectExceptionMessageMatches('/gibtsnicht/');
        $this->start(['emailField' => 'gibtsnicht']);
    }

    public function testAReplacedAddressIsLoggedWithoutTheCode(): void
    {
        $logger = new ArrayLogger();
        $id = $this->startWithDangerousTemplate($logger);
        $this->request($id, '4711');

        self::assertStringContainsString('<a href="#">x</a>', $this->h->mailer->last()->body);
        self::assertSame([[
            'level' => 'warning',
            'message' => 'workflow.email_address_replaced',
            'context' => [
                'definition' => 'otp',
                'instanceId' => $id,
                'step' => 'anfordern',
                'template' => 'otp-mail',
                'schemes' => ['javascript'],
                'fromPlaceholder' => 0,
            ],
        ]], $logger->records);
    }

    public function testAFailingLoggerDoesNotTellWhetherTheRecordExists(): void
    {
        $known = $this->request($this->startWithDangerousTemplate(new ThrowingLogger()), '4711');
        $unknown = $this->request($this->startWithDangerousTemplate(new ThrowingLogger()), '9999');

        self::assertSame(1, $this->mailsSent());
        self::assertSame($unknown->currentStep, $known->currentStep);
        self::assertSame($unknown->publicContext()['otpRequested'], $known->publicContext()['otpRequested']);
    }

    /** Lässt sich die Mail nicht prüfen, geht sie nicht hinaus, und nach aussen sieht alles gleich aus. */
    // Eigener Prozess: Schon mit JIT übersetzte Ausdrücke stossen nicht an die Grenze.
    #[RunInSeparateProcess]
    public function testAFailingCheckDoesNotTellWhetherTheRecordExists(): void
    {
        $logger = new ArrayLogger();
        // Eine so lange Adresse, dass nur diese Prüfung an die Grenze stösst, nicht schon jene der Mailadresse.
        $body = '<a href="' . str_repeat('x', 100_000) . '">x</a>';
        $ids = [$this->startWithDangerousTemplate($logger, $body), $this->startWithDangerousTemplate($logger, $body)];
        $jit = ini_set('pcre.jit', '0');
        $limit = ini_set('pcre.backtrack_limit', '10000');
        try {
            $known = $this->request($ids[0], '4711');
            $unknown = $this->request($ids[1], '9999');
        } finally {
            ini_set('pcre.jit', (string) $jit);
            ini_set('pcre.backtrack_limit', (string) $limit);
        }

        self::assertSame(0, $this->mailsSent());
        self::assertSame(['workflow.email_address_check_failed'], array_column($logger->records, 'message'));
        self::assertSame('pruefen', $known->currentStep);
        self::assertSame($unknown->currentStep, $known->currentStep);
        self::assertSame($unknown->status, $known->status);
        self::assertSame(array_keys($unknown->context), array_keys($known->context));
    }

    private function startWithDangerousTemplate(LoggerInterface $logger, string $more = ''): string
    {
        $this->h->templates->saveTemplate(new Template('otp-mail', 'Code', TemplateType::Email, 'Code', '{{otpCode}}<a href="javascript:x()">x</a>' . $more));
        $this->h->actions->register('otp_request', new OtpRequestAction(
            $this->h->data,
            $this->h->mailer,
            $this->h->templates,
            clock: $this->h->clock,
            logger: $logger,
        ));

        return $this->start(['templateId' => 'otp-mail']);
    }

    /** Fehler beim Versand: einheitlich behandelt, nur im Log (ADR 13, Nachtrag 3.7.1). */
    public function testAFailingMailerIsOnlyLogged(): void
    {
        $logger = new ArrayLogger();
        $this->registerRequest(logger: $logger);
        $this->h->mailer->failNext(1);
        $id = $this->start();

        $this->assertSameOutcomeAsWithoutMail($this->request($id, '4711'));

        self::assertSame(0, $this->mailsSent());
        self::assertSame([[
            'level' => 'error',
            'message' => 'workflow.otp_mail_failed',
            'context' => ['definition' => 'otp', 'instanceId' => $id, 'step' => 'anfordern', 'template' => null, 'error' => \RuntimeException::class],
        ]], $logger->records);
        self::assertCount(1, $this->rejection($id, '000000'));
    }

    public function testAnErrorOfTheMailerIsLoggedWithoutItsText(): void
    {
        $mailer = new class () implements MailerInterface {
            public function send(EmailMessage $message): void
            {
                throw new \TypeError('an ina@example.org');
            }
        };
        $logger = new ArrayLogger();
        $this->registerRequest(mailer: $mailer, logger: $logger);

        $this->assertSameOutcomeAsWithoutMail($this->request($this->start(), '4711'));

        self::assertSame(['workflow.otp_mail_failed'], array_column($logger->records, 'message'));
        self::assertStringNotContainsString('ina@example.org', (string) json_encode($logger->records));
    }

    public function testAFailingThrottleIsOnlyLogged(): void
    {
        $throttle = new class () implements OtpThrottleInterface {
            public function acquire(string $identifierKey, string $recipientKey, \DateTimeImmutable $now, int $resendSeconds, int $perHour): bool
            {
                throw new \RuntimeException('Tabelle fehlt');
            }
        };
        $logger = new ArrayLogger();
        $this->registerRequest(throttle: $throttle, logger: $logger);

        $this->assertSameOutcomeAsWithoutMail($this->request($this->start(), '4711'));

        self::assertSame(0, $this->mailsSent());
        self::assertSame(['workflow.otp_mail_failed'], array_column($logger->records, 'message'));
    }

    /** Eine fehlende Vorlage ist ein Fehler der Einrichtung. Er trifft alle Kennungen gleich. */
    public function testAMissingTemplateFailsForEveryIdentifier(): void
    {
        foreach (['4711', '9999', ''] as $identifier) {
            $id = $this->start(['templateId' => 'gibtsnicht']);
            try {
                $this->request($id, $identifier);
                self::fail("Kennung «{$identifier}» hätte scheitern müssen.");
            } catch (ActionFailedException $e) {
                self::assertStringContainsString('gibtsnicht', (string) $e->getPrevious()?->getMessage());
            }
        }
        self::assertSame(0, $this->mailsSent());
    }

    /** Ohne eigenes Log darf der Fehler nicht spurlos verschwinden. */
    public function testWithoutALoggerTheFailureGoesToThePhpErrorLog(): void
    {
        $file = (string) tempnam(sys_get_temp_dir(), 'wf');
        $previous = ini_set('error_log', $file);
        try {
            $this->registerRequest();
            $this->h->mailer->failNext(1);
            $this->request($this->start(), '4711');
            $log = (string) file_get_contents($file);
        } finally {
            ini_set('error_log', (string) $previous);
            unlink($file);
        }

        self::assertStringContainsString('workflow.otp_mail_failed', $log);
        self::assertStringNotContainsString('4711', $log);
        self::assertStringNotContainsString('ina@example.org', $log);
    }

    private function assertSameOutcomeAsWithoutMail(WorkflowInstance $known): void
    {
        $unknown = $this->request($this->start(), '9999');

        self::assertSame('pruefen', $known->currentStep);
        self::assertSame($unknown->currentStep, $known->currentStep);
        self::assertSame($unknown->status, $known->status);
        self::assertSame(array_keys($unknown->context), array_keys($known->context));
        self::assertSame(
            $this->h->repo->historyKinds($unknown->id),
            $this->h->repo->historyKinds($known->id),
        );
    }

    private function registerRequest(?MailerInterface $mailer = null, ?OtpThrottleInterface $throttle = null, LoggerInterface $logger = new NullLogger()): void
    {
        $this->h->actions->register('otp_request', new OtpRequestAction(
            $this->h->data,
            $mailer ?? $this->h->mailer,
            $this->h->templates,
            clock: $this->h->clock,
            throttle: $throttle,
            logger: $logger,
        ));
    }
}
