<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/**
 * Die Aktion eines interaktiven Schritts ist technisch gescheitert. Der Durchlauf bleibt
 * unverändert, die Person kann es erneut versuchen. Die Meldung nennt bewusst keine
 * Einzelheiten: sie geht an die Oberfläche, und der ursprüngliche Fehler kann Daten
 * enthalten. Er steht in `getPrevious()` für das Log der Host-App.
 */
final class ActionFailedException extends WorkflowException
{
    public function __construct(string $stepName, \Throwable $previous)
    {
        parent::__construct("Schritt '{$stepName}' konnte gerade nicht ausgeführt werden. Bitte später erneut versuchen.", 0, $previous);
    }
}
