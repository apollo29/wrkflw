<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Action;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Action\SendEmailAction;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\StepType;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\ArrayMailer;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\InMemoryTemplateRepository;
use WorkflowEngine\Tests\Support\ThrowingLogger;

final class SendEmailActionTest extends TestCase
{
    private ArrayMailer $mailer;

    private InMemoryTemplateRepository $templates;

    private SendEmailAction $action;

    protected function setUp(): void
    {
        $this->mailer = new ArrayMailer();
        $this->templates = new InMemoryTemplateRepository();
        $this->action = new SendEmailAction($this->mailer, $this->templates, new PlaceholderRenderer(new FrozenClock()));
    }

    /**
     * @param array<string, mixed> $config
     */
    private function send(array $config): void
    {
        $instance = new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, [
            'name' => 'Muster',
            'mail' => 'p@example.org',
            'chef' => 'c@example.org',
            '__parent' => ['instanceId' => 'x'],
        ]);
        $result = $this->action->execute($instance, new Step('s', StepType::Automatic, 'send_email', $config));
        self::assertSame($this->mailer->last()->to, $result->context['lastEmailTo']);
    }

    public function testInlineContentWithPlaceholders(): void
    {
        $this->send([
            'to' => '{{mail}}',
            'cc' => '{{chef}}, b@example.org; ',
            'subject' => 'Hallo {{name}}',
            'body' => '<p>Am {{now}}</p>',
        ]);

        $mail = $this->mailer->sent[0];
        self::assertSame('p@example.org', $mail->to);
        self::assertSame('', $mail->from);
        self::assertSame(['c@example.org', 'b@example.org'], $mail->cc);
        self::assertSame([], $mail->bcc);
        self::assertSame('Hallo Muster', $mail->subject);
        self::assertSame('<p>Am 2026-10-31</p>', $mail->body);
        self::assertArrayNotHasKey('__parent', $mail->vars);
    }

    public function testValuesAreEscapedInTheHtmlBodyButNotInTheSubject(): void
    {
        $instance = new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, ['name' => '<script>x</script> & Co', 'mail' => 'p@example.org']);
        $this->action->execute($instance, new Step('s', StepType::Automatic, 'send_email', [
            'to' => '{{mail}}',
            'subject' => 'Für {{name}}',
            'body' => '<p>Hallo {{name}}</p>',
        ]));

        self::assertSame('Für <script>x</script> & Co', $this->mailer->sent[0]->subject);
        self::assertSame('<p>Hallo &lt;script&gt;x&lt;/script&gt; &amp; Co</p>', $this->mailer->sent[0]->body);
    }

    public function testDangerousAddressesNeverReachTheMail(): void
    {
        $button = '<a data-email-button href="%s">x</a>';
        $this->templates->saveTemplate(new Template('t', 'Vorlage', TemplateType::Email, 'B', sprintf($button, 'javascript:x()')));

        $this->send(['to' => 'x@example.org', 'templateId' => 't']);
        $this->send(['to' => 'x@example.org', 'body' => sprintf($button, 'java&#10;script:x()')]);

        self::assertSame(sprintf($button, '#'), $this->mailer->sent[0]->body);
        self::assertSame(sprintf($button, '#'), $this->mailer->sent[1]->body);
    }

    public function testAnAddressFromAPlaceholderIsCheckedAfterRendering(): void
    {
        $send = function (string $link): string {
            $instance = new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, ['link' => $link]);
            $this->action->execute($instance, new Step('s', StepType::Automatic, 'send_email', [
                'to' => 'x@example.org',
                'body' => '<a href="{{link}}">x</a>',
            ]));

            return $this->mailer->last()->body;
        };

        self::assertSame('<a href="#">x</a>', $send('javascript:x()'));
        self::assertSame('<a href="https://example.org/?a=1&amp;b=2">x</a>', $send('https://example.org/?a=1&b=2'));
    }

    public function testTextFromAPlaceholderNeverBecomesAnAttribute(): void
    {
        $instance = new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, [
            'name' => 'x href=a:b',
            'ort' => ' onerror=alert(1) style=position:fixed ',
        ]);
        $this->action->execute($instance, new Step('s', StepType::Automatic, 'send_email', [
            'to' => 'x@example.org',
            'body' => '<img alt="{{name}}" title="{{ort}}" src="https://firma.example/logo.png">',
        ]));

        self::assertSame(
            '<img alt="x href=a:b" title=" onerror=alert(1) style=position:fixed " src="https://firma.example/logo.png">',
            $this->mailer->last()->body,
        );
    }

    public function testTheResultTellsHowManyAddressesWereReplaced(): void
    {
        $instance = new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, []);
        $run = fn (string $body): array => $this->action->execute(
            $instance,
            new Step('s', StepType::Automatic, 'send_email', ['to' => 'x@example.org', 'body' => $body]),
        )->context;

        self::assertSame(['lastEmailTo' => 'x@example.org'], $run('<a href="https://a.example">x</a>'));
        self::assertSame(
            ['lastEmailTo' => 'x@example.org', 'emailAddressesReplaced' => 2],
            $run('<a href="msteams:/x">x</a><a href="webcal:x">x</a>'),
        );
    }

    public function testAReplacementIsLoggedWithoutTheAddress(): void
    {
        $logger = new ArrayLogger();
        $this->templates->saveTemplate(new Template(
            't',
            'Vorlage',
            TemplateType::Email,
            'x',
            '<a href="java&Tab;script:geheim">x</a><a href="JAVASCRIPT:y">x</a><a href="{{link}}">x</a>',
        ));
        $action = new SendEmailAction($this->mailer, $this->templates, logger: $logger);
        $send = static fn (string $templateId): mixed => $action->execute(
            new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, ['link' => 'Muster:7300']),
            new Step('s', StepType::Automatic, 'send_email', ['to' => 'x@example.org', 'templateId' => $templateId, 'body' => 'harmlos']),
        );

        $send('');
        self::assertSame([], $logger->records);

        $send('t');
        self::assertSame([[
            'level' => 'warning',
            'message' => 'workflow.email_address_replaced',
            'context' => [
                'definition' => 'w',
                'instanceId' => 'i',
                'step' => 's',
                'template' => 't',
                'schemes' => ['javascript'],
                'fromPlaceholder' => 1,
            ],
        ]], $logger->records);
    }

    public function testAFailingLoggerDoesNotStopTheMail(): void
    {
        $action = new SendEmailAction($this->mailer, logger: new ThrowingLogger());
        $action->execute(
            new WorkflowInstance('i', 'w', 1, 's', InstanceStatus::Running, []),
            new Step('s', StepType::Automatic, 'send_email', ['to' => 'x@example.org', 'body' => '<a href="javascript:x">x</a>']),
        );

        self::assertSame('<a href="#">x</a>', $this->mailer->last()->body);
    }

    public function testATemplateOverridesSubjectAndBody(): void
    {
        $this->templates->saveTemplate(new Template('t', 'Vorlage', TemplateType::Email, 'Für {{name}}', 'Inhalt'));

        $this->send(['to' => 'x@example.org', 'templateId' => 't', 'subject' => 'ignoriert', 'body' => 'ignoriert']);

        self::assertSame('Für Muster', $this->mailer->sent[0]->subject);
        self::assertSame('Inhalt', $this->mailer->sent[0]->body);
    }

    public function testMissingRecipientOrTemplateIsATechnicalError(): void
    {
        foreach ([['to' => '{{fehlt}}'], ['to' => 'x@example.org', 'templateId' => 'weg']] as $config) {
            try {
                $this->send($config);
                self::fail('Keine Exception: ' . json_encode($config));
            } catch (WorkflowException) {
                self::addToAssertionCount(1);
            }
        }
        self::assertSame([], $this->mailer->sent);
    }

    public function testDescribesItselfForTheEditor(): void
    {
        self::assertSame('E-Mail senden', $this->action->label());
        self::assertContains(
            ['name' => 'templateId', 'label' => 'Vorlage (optional)', 'type' => 'template-ref'],
            $this->action->configSchema(),
        );
    }
}
