<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

use WorkflowEngine\Exception\ActionFailedException;
use WorkflowEngine\Exception\ApprovalDeniedException;
use WorkflowEngine\Exception\ExpressionException;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Exception\MissingInputException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\PublicationClosedException;
use WorkflowEngine\Exception\TaskDeniedException;
use WorkflowEngine\Model\DataModelException;
use WorkflowEngine\Publication\PublicationValidationException;
use WorkflowEngine\Rest\DataSourceValidationException;
use WorkflowEngine\Rest\RestSpecException;

/**
 * Fehlerobjekt der Anwendungsschicht im Format `{error: {code, message, details?}}`
 * (ADR 11). {@see fromThrowable()} übersetzt Ausnahmen an einer Stelle; bei 500 geht kein
 * Text hinaus, denn Meldungen unbekannter Fehler könnten Daten oder Zugangsdaten enthalten.
 */
final readonly class ApiError
{
    /**
     * @param array<string, mixed>|null $details
     * @param array<string, string>     $headers
     */
    public function __construct(
        public int $status,
        public string $code,
        public string $message,
        public ?array $details = null,
        public array $headers = [],
    ) {
    }

    public static function unauthorized(): self
    {
        return new self(401, 'unauthorized', 'Anmeldung erforderlich.', headers: ['WWW-Authenticate' => 'Bearer']);
    }

    public static function forbidden(string $message = 'Dafür fehlt das Recht.'): self
    {
        return new self(403, 'forbidden', $message);
    }

    public static function notFound(string $message = 'Diese Adresse gibt es nicht.'): self
    {
        return new self(404, 'not_found', $message);
    }

    /**
     * @param array<string> $allowed
     */
    public static function methodNotAllowed(array $allowed): self
    {
        return new self(405, 'method_not_allowed', 'Diese Methode ist hier nicht erlaubt.', headers: ['Allow' => implode(', ', $allowed)]);
    }

    public static function fromThrowable(\Throwable $e): self
    {
        return match (true) {
            $e instanceof NotFoundException => self::notFound($e->getMessage()),
            $e instanceof InputRejectedException => new self(422, 'input_rejected', $e->getMessage(), [
                'fields' => array_map(static fn (string $m): array => [$m], $e->fields),
            ]),
            $e instanceof TaskDeniedException => new self(403, 'task_denied', $e->getMessage()),
            $e instanceof ApprovalDeniedException => new self(403, 'approval_denied', $e->getMessage(), ['reason' => $e->reason->value]),
            $e instanceof ActionFailedException => new self(503, 'action_failed', $e->getMessage()),
            $e instanceof MissingInputException => new self(422, 'missing_input', $e->getMessage(), ['missing' => $e->missing]),
            $e instanceof InvalidDefinitionException => new self(422, 'invalid_definition', $e->getMessage(), [
                'errors' => self::definitionErrors($e),
            ]),
            $e instanceof RequestValidationException => new self(422, 'validation_error', $e->getMessage(), $e->errors === [] ? null : ['fields' => $e->errors]),
            $e instanceof DataSourceValidationException,
            $e instanceof PublicationValidationException => new self(422, 'validation_error', 'Bitte die markierten Angaben prüfen.', ['fields' => $e->errors]),
            $e instanceof PublicationClosedException => new self(410, 'gone', $e->getMessage()),
            $e instanceof RestSpecException, $e instanceof DataModelException, $e instanceof ExpressionException => new self(422, 'validation_error', $e->getMessage()),
            $e instanceof InvalidStateException => new self(409, 'invalid_state', $e->getMessage()),
            $e instanceof ConflictException => new self(409, $e->errorCode, $e->getMessage(), $e->details),
            default => new self(500, 'internal_error', 'Interner Serverfehler.'),
        };
    }

    /**
     * Prüffehler einer Definition als Liste `{code, message, step, transition}`.
     *
     * @return list<array<string, mixed>>
     */
    public static function definitionErrors(InvalidDefinitionException $e): array
    {
        return $e->report()?->toArray() ?? array_map(
            static fn (string $m): array => ['code' => 'invalid', 'message' => $m, 'step' => null, 'transition' => null],
            $e->errors(),
        );
    }

    /** Als Ergebnis, das ein Adapter wie jedes andere schreibt. */
    public function toResult(): ApiResult
    {
        $error = ['code' => $this->code, 'message' => $this->message];
        if ($this->details !== null) {
            $error['details'] = $this->details;
        }

        return new ApiResult($this->status, ['error' => $error], $this->headers);
    }
}
