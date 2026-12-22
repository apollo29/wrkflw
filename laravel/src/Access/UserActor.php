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
 * Zwei Personen dürfen nie dieselbe ID bekommen. Wo das nicht sicher ist, lehnt die Klasse ab.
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

    /** Modell und Schlüssel sind nur eindeutig, wenn hinter dem Namen des Modells eine Tabelle steht. */
    private function assertUnique(Model $user): void
    {
        // Nicht `newInstance()`: das übernimmt Tabelle und Verbindung.
        if (self::table($user) !== self::table(new ($user::class)())) {
            throw ConfigurationException::actorNeeded('Dasselbe Modell meldet Personen aus mehreren Tabellen an.');
        }
        if (isset($this->checked[$user::class])) {
            return;
        }
        foreach ((array) $this->config->get('auth.providers', []) as $provider) {
            $class = is_array($provider) ? $provider['model'] ?? null : null;
            if (!is_string($class) || !is_a($class, Model::class, true)) {
                continue;
            }
            $other = new $class();
            if ($other->getMorphClass() === $user->getMorphClass() && self::table($other) !== self::table($user)) {
                throw ConfigurationException::actorNeeded('Zwei Modelle in config/auth.php haben denselben Morph-Namen, aber verschiedene Tabellen.');
            }
        }
        $this->checked[$user::class] = true;
    }

    /**
     * @return array{string|null, string}
     */
    private static function table(Model $model): array
    {
        return [$model->getConnection()->getName(), $model->getTable()];
    }
}
