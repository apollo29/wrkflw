<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Freiwillig: die Rollen der Host-App, damit der Editor sie bei einer Freigabe zur Auswahl anbietet (#109).
 * Ohne diesen Port ist die Rolle ein Textfeld. Wer eine Rolle hat, sagt weiterhin {@see ApproverResolverInterface}.
 */
interface RoleCatalogInterface
{
    /**
     * @return list<Role>
     */
    public function roles(): array;
}
