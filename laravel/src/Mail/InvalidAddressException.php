<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Mail;

use WorkflowEngine\Contracts\PermanentFailureInterface;
use WorkflowEngine\Exception\WorkflowException;

/** Eine Adresse ist ungültig: Der Durchlauf schlägt sofort fehl, Wiederholen hilft nicht. */
final class InvalidAddressException extends WorkflowException implements PermanentFailureInterface
{
}
