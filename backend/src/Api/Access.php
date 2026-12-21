<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

use WorkflowEngine\Rest\Actor;

/**
 * Wer anfragt und mit welchem Recht. Ermittelt die Host-App (z. B. über
 * {@see \WorkflowEngine\Http\AccessResolverInterface} im Slim-Adapter oder über die eigene
 * Anmeldung in Laravel); `null` heisst «nicht angemeldet» (401).
 *
 * Nicht `final`, damit {@see \WorkflowEngine\Http\Access} (3.x) bis 5.0 darauf aufbauen kann.
 */
readonly class Access
{
    public function __construct(
        public Actor $actor,
        public bool $admin = false,
    ) {
    }
}
