<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/** Eine Rolle der Host-App, z. B. `leitung` mit der Bezeichnung «Leitung». */
final readonly class Role
{
    public string $label;

    /**
     * @param string $key   so steht sie in der Definition und so prüft sie {@see ApproverResolverInterface};
     *                      höchstens 64 Zeichen
     * @param string $label leer: Der Editor zeigt den Schlüssel
     */
    public function __construct(public string $key, string $label = '')
    {
        $this->label = $label === '' ? $key : $label;
    }
}
