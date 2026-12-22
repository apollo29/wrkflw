<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Storage;

use Illuminate\Container\Container;
use Illuminate\Database\DatabaseManager;
use WorkflowEngine\Persistence\Schema\TableNames;

/**
 * Lässt die Engine vorübergehend mit einer anderen Ablage arbeiten, etwa je Mandant:
 *
 *     $switch->using('tenant', 'wf_', fn () => $app->make(WorkflowRunner::class)->tick());
 *
 * Dienste des Pakets innerhalb von `$work` neu aus dem Container holen; vorher geholte bleiben
 * bei ihrer Ablage.
 */
final class StorageSwitch
{
    private ?WorkflowStorage $current = null;

    /**
     * @param list<string> $services Dienste, die an der Ablage hängen
     *
     * @internal
     */
    public function __construct(
        private readonly Container $app,
        private readonly DatabaseManager $databases,
        private readonly array $services,
    ) {
    }

    /**
     * @template T
     *
     * @param string|null   $connection Name aus `config/database.php`; null = Standardverbindung
     * @param \Closure(): T $work
     *
     * @return T
     */
    public function using(?string $connection, string $prefix, \Closure $work): mixed
    {
        $previous = $this->current;
        $this->current = new WorkflowStorage($this->databases->connection($connection), new TableNames($prefix));
        $this->forget();
        try {
            return $work();
        } finally {
            $this->current = $previous;
            $this->forget();
        }
    }

    /** @internal */
    public function current(): ?WorkflowStorage
    {
        return $this->current;
    }

    private function forget(): void
    {
        $bindings = $this->app->getBindings();
        foreach ($this->services as $service) {
            // Ein fertiges Objekt ohne Bindung (`instance()`) käme nicht wieder.
            if (isset($bindings[$service])) {
                $this->app->forgetInstance($service);
            }
        }
    }
}
