<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Database\Eloquent\Model;
use WorkflowEngine\Laravel\Exception\ConfigurationException;
use WorkflowEngine\Rest\Actor;

/**
 * Vorgabe: ID `<Modell>:<Schlüssel>` mit `getMorphClass()`, also dem Namen aus der Morph-Map oder
 * dem Klassennamen; Name aus dem Attribut `name`. Fehlt der Name, steht die ID da, nie ein anderes
 * Attribut wie die E-Mail.
 *
 * Eine Person hat genau eine ID, und eine ID gehört genau einer Person; daran hängen fremde
 * Durchläufe und das Vier-Augen-Prinzip. Wo das nicht sicher ist, lehnt die Klasse ab.
 */
final class UserActor implements ActorResolverInterface
{
    /** So lang ist die ID im Protokoll (`wf_audit.actor_id`). */
    private const int MAX_LENGTH = 64;

    /** @var array<class-string, true> geprüfte Modelle */
    private array $checked = [];

    public function __construct(private readonly Repository $config)
    {
    }

    public function actor(Authenticatable $user): Actor
    {
        if (!$user instanceof Model) {
            throw ConfigurationException::actorNeeded('Die angemeldete Person ist kein Eloquent-Modell.');
        }
        $this->assertUnique($user);

        $key = $user->getKey();
        if (!is_scalar($key) || (string) $key === '') {
            throw new \LogicException('Die angemeldete Person hat keinen Schlüssel.');
        }
        if (str_contains($user->getMorphClass(), ':')) {
            throw ConfigurationException::actorNeeded('Der Morph-Name der Person enthält einen Doppelpunkt.');
        }
        $id = $user->getMorphClass() . ':' . $key;
        if (strlen($id) > self::MAX_LENGTH) {
            throw ConfigurationException::actorNeeded(sprintf(
                'Die ID der Person ist länger als %d Zeichen; ein kurzer Name in der Morph-Map genügt.',
                self::MAX_LENGTH,
            ));
        }
        $name = $user->getAttribute('name');

        return new Actor($id, is_string($name) && $name !== '' ? $name : $id);
    }

    /**
     * Verglichen wird mit jedem Modell in config/auth.php: Wer sich über ein anderes anmelden kann,
     * darf dort weder die ID einer anderen Person noch für sich selbst eine zweite bekommen.
     */
    private function assertUnique(Model $user): void
    {
        // Nicht `newInstance()`: das übernimmt Tabelle und Verbindung.
        if (!self::sameTable($user, new ($user::class)())) {
            throw ConfigurationException::actorNeeded('Dasselbe Modell meldet Personen aus mehreren Tabellen oder Verbindungen an. '
                . 'Wechselt die App die Standardverbindung, etwa je Mandant, braucht das Modell eine feste ($connection).');
        }
        if (isset($this->checked[$user::class])) {
            return;
        }
        $providers = (array) $this->config->get('auth.providers', []);
        $listed = false;
        foreach ($providers as $provider) {
            $class = is_array($provider) ? $provider['model'] ?? null : null;
            if (!is_string($class) || !is_a($class, Model::class, true)) {
                continue;
            }
            $other = new $class();
            if ($other->getMorphClass() === $user->getMorphClass() && self::sameTable($user, $other)) {
                $listed = true;
                continue;
            }
            // Ohne Grossschreibung, wie MariaDB und MySQL die IDs vergleichen.
            if (strcasecmp($other->getMorphClass(), $user->getMorphClass()) === 0) {
                throw ConfigurationException::actorNeeded('Zwei Benutzermodelle haben denselben Morph-Namen, aber verschiedene Tabellen, Verbindungen oder Schlüssel.');
            }
            if (self::maybeSameTable($user, $other)) {
                throw ConfigurationException::actorNeeded('Zwei Benutzermodelle lesen wohl dieselbe Tabelle; eine Person bekäme zwei IDs. '
                    . 'Derselbe Morph-Name für beide genügt, wenn auch Verbindung und Schlüssel gleich sind.');
            }
        }
        if (!$listed && count($providers) > 1) {
            throw ConfigurationException::actorNeeded('Das Modell der angemeldeten Person steht bei keinem Provider in config/auth.php; '
                . 'ein anderer könnte dieselbe Person mit einer zweiten ID liefern.');
        }
        $this->checked[$user::class] = true;
    }

    /** Sicher dieselbe Person bei gleichem Schlüssel. */
    private static function sameTable(Model $a, Model $b): bool
    {
        return $a->getConnection()->getName() === $b->getConnection()->getName()
            && $a->getTable() === $b->getTable()
            && $a->getKeyName() === $b->getKeyName();
    }

    /**
     * Im Zweifel ja: Zwei Verbindungen führen oft in dieselbe Datenbank, unter anderem Benutzer oder
     * anderem Namen des Servers. Sicher verschieden sind nur Name der Tabelle oder der Datenbank.
     */
    private static function maybeSameTable(Model $a, Model $b): bool
    {
        [$databaseA, $tableA, $qualifiedA] = self::location($a);
        [$databaseB, $tableB, $qualifiedB] = self::location($b);

        return $tableA === $tableB && ($databaseA === $databaseB || $qualifiedA || $qualifiedB);
    }

    /**
     * @return array{string, string, bool} Datenbank, Tabelle mit Präfix, ob das Modell Schema oder Datenbank nennt
     */
    private static function location(Model $model): array
    {
        $connection = $model->getConnection();
        $table = $model->getTable();
        $dot = strrpos($table, '.');

        return [
            strtolower(basename($connection->getDatabaseName())), // bei SQLite ein Pfad, relativ oder absolut
            strtolower($connection->getTablePrefix() . ($dot === false ? $table : substr($table, $dot + 1))),
            $dot !== false,
        ];
    }
}
