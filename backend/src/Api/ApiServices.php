<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\InstanceQueryInterface;
use WorkflowEngine\Contracts\RoleCatalogInterface;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\UploadHandlerCatalogInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Model\DataCatalog;

/**
 * Was die API braucht, gebündelt. Die Host-App baut es einmal zusammen; ohne
 * Datenquellen-Teil fehlen die Routen `/data-sources/*`, ohne Veröffentlichungen die
 * Routen `/publications/*`. Gibt es Trigger oder Veröffentlichungen ausserhalb dieser Teile, gehört ein
 * `remover` dazu, der sie kennt: Er verhindert das Löschen eines Ablaufs, der noch gebraucht wird. Die Routen `/approvals*` gibt es, wenn die Engine Freigaben kennt,
 * jene der Aufgaben ebenso.
 *
 * `roles` liefert dem Editor die Rollen zur Auswahl. Mit `draftsOnly` speichert die API nur Entwürfe; das
 * Veröffentlichen übernimmt die Host-App (#109).
 */
readonly class ApiServices
{
    public function __construct(
        public WorkflowEngine $engine,
        public WorkflowRepositoryInterface $workflows,
        public DefinitionRepositoryInterface $definitions,
        public InstanceQueryInterface $instances,
        public TemplateRepositoryInterface $templates,
        public DefinitionValidator $validator,
        public ActionRegistry $actions,
        public DataCatalog $catalog,
        public ?UploadHandlerCatalogInterface $uploadHandlers = null,
        public ?DataSources $dataSources = null,
        public ?Publications $publications = null,
        public ?WorkflowRemover $remover = null,
        public ?RoleCatalogInterface $roles = null,
        public bool $draftsOnly = false,
    ) {
    }
}
