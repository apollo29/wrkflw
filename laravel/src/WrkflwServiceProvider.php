<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Contracts\Auth\Access\Gate;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Contracts\Encryption\Encrypter;
use Illuminate\Contracts\Foundation\CachesRoutes;
use Illuminate\Contracts\Http\Kernel as HttpKernel;
use Illuminate\Contracts\Mail\Factory as MailFactory;
use Illuminate\Database\DatabaseManager;
use Illuminate\Database\DatabaseTransactionsManager;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Http\Kernel;
use Illuminate\Log\LogManager;
use Illuminate\Routing\Router;
use Illuminate\Support\ServiceProvider;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Action\ApiCallAction;
use WorkflowEngine\Action\CheckDataAction;
use WorkflowEngine\Action\OtpRequestAction;
use WorkflowEngine\Action\OtpVerifyAction;
use WorkflowEngine\Action\SendEmailAction;
use WorkflowEngine\Action\SubWorkflowAction;
use WorkflowEngine\Action\WriteDataAction;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\DataSources;
use WorkflowEngine\Api\Publications;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\AdminTriggerRepositoryInterface;
use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\DefinitionDeleteInterface;
use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\ExpressionCheckerInterface;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Contracts\InstanceQueryInterface;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Contracts\ModelUsageQueryInterface;
use WorkflowEngine\Contracts\OtpThrottleInterface;
use WorkflowEngine\Contracts\PersistenceInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Contracts\RequestOriginInterface;
use WorkflowEngine\Contracts\RestConnectionRepositoryInterface;
use WorkflowEngine\Contracts\RestEndpointRepositoryInterface;
use WorkflowEngine\Contracts\RestModelRepositoryInterface;
use WorkflowEngine\Contracts\RoleCatalogInterface;
use WorkflowEngine\Contracts\SecretStoreInterface;
use WorkflowEngine\Contracts\SubjectEraserInterface;
use WorkflowEngine\Contracts\TaskListenerInterface;
use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Contracts\TaskSupervisorInterface;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TriggerLockInterface;
use WorkflowEngine\Contracts\TriggerSourceInterface;
use WorkflowEngine\Contracts\UploadHandlerCatalogInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Contracts\WorkflowStarterInterface;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\KnownActionRule;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\ErasureException;
use WorkflowEngine\Form\FormMessages;
use WorkflowEngine\Form\FormTemplateInterface;
use WorkflowEngine\Form\FormUploadInterface;
use WorkflowEngine\Form\HtmlSanitizerInterface;
use WorkflowEngine\Form\StepForms;
use WorkflowEngine\Instance\SubjectMover;
use WorkflowEngine\Laravel\Access\ActorResolverInterface;
use WorkflowEngine\Laravel\Access\AdminRule;
use WorkflowEngine\Laravel\Access\StarterRule;
use WorkflowEngine\Laravel\Access\UserActor;
use WorkflowEngine\Laravel\Access\WorkflowAccess;
use WorkflowEngine\Laravel\Approval\NoApprovers;
use WorkflowEngine\Laravel\Console\CheckCommand;
use WorkflowEngine\Laravel\Console\EraseSubjectCommand;
use WorkflowEngine\Laravel\Console\ForgetCommand;
use WorkflowEngine\Laravel\Console\MigrateCommand;
use WorkflowEngine\Laravel\Console\MoveSubjectCommand;
use WorkflowEngine\Laravel\Console\RotateSecretsCommand;
use WorkflowEngine\Laravel\Console\RunCommand;
use WorkflowEngine\Laravel\Engine\OpenTransactions;
use WorkflowEngine\Laravel\Engine\TransactionAwareEngine;
use WorkflowEngine\Laravel\Exception\ConfigurationException;
use WorkflowEngine\Laravel\Form\CheckedUploads;
use WorkflowEngine\Laravel\Form\PageSanitizer;
use WorkflowEngine\Laravel\Form\SessionCsrf;
use WorkflowEngine\Laravel\Http\ApiFormat;
use WorkflowEngine\Laravel\Http\ApiRoutes;
use WorkflowEngine\Laravel\Http\FormRoutes;
use WorkflowEngine\Laravel\Mail\MailQueue;
use WorkflowEngine\Laravel\Mail\QueuedMailer;
use WorkflowEngine\Laravel\Security\LaravelContentCipher;
use WorkflowEngine\Laravel\Security\LaravelSecretStore;
use WorkflowEngine\Laravel\Storage\ConfigStorageLocator;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Laravel\Storage\WorkflowStorage;
use WorkflowEngine\Laravel\Support\LaravelClock;
use WorkflowEngine\Laravel\Support\LaravelRequestOrigin;
use WorkflowEngine\Laravel\Support\Reportable;
use WorkflowEngine\Laravel\Support\Settings;
use WorkflowEngine\Laravel\View\Frontend;
use WorkflowEngine\Model\DataCatalog;
use WorkflowEngine\Model\DataGateway;
use WorkflowEngine\Model\DataModelRegistry;
use WorkflowEngine\Model\DataModelSourceInterface;
use WorkflowEngine\Model\DataModelStepRule;
use WorkflowEngine\Persistence\DatabaseApprovalRepository;
use WorkflowEngine\Persistence\DatabaseDataSourceStore;
use WorkflowEngine\Persistence\DatabaseOtpThrottle;
use WorkflowEngine\Persistence\DatabasePublicationRepository;
use WorkflowEngine\Persistence\DatabaseTablePersistence;
use WorkflowEngine\Persistence\DatabaseTaskRepository;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseTriggerLock;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\PersistenceRegistry;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Privacy\SubjectEraser;
use WorkflowEngine\Publication\PublicationAdmin;
use WorkflowEngine\Rest\AdminTriggerSource;
use WorkflowEngine\Rest\ApiCallStepRule;
use WorkflowEngine\Rest\DataSourceAdmin;
use WorkflowEngine\Rest\RestClient;
use WorkflowEngine\Rest\RestDataModelSource;
use WorkflowEngine\Rest\RestOptions;
use WorkflowEngine\Rest\RestPersistence;
use WorkflowEngine\Security\SafeHttpClient;
use WorkflowEngine\Security\SecretRotation;
use WorkflowEngine\Security\UrlGuard;
use WorkflowEngine\Task\TaskGate;

/**
 * Verdrahtet die Engine in Laravel (ADR 20). Alle Dienste sind `scoped`, also neu je Anfrage und
 * Job, damit unter Octane und im Worker nichts von einer Person zur nächsten hängen bleibt. Die
 * Host-App ersetzt jeden Anschluss (`WorkflowEngine\Contracts\…`) mit einer eigenen Bindung in
 * ihrem Service Provider.
 */
final class WrkflwServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(self::path('config/wrkflw.php'), 'wrkflw');

        $services = $this->services();
        foreach ($services as $abstract => $factory) {
            $this->app->scoped($abstract, $factory);
        }
        $this->app->scoped(StorageSwitch::class, static fn (Application $app): StorageSwitch => new StorageSwitch(
            $app,
            $app->make(DatabaseManager::class),
            // Diese bindet die Host-App: Ein Listener liest oft aus der Ablage, und der Schlüssel kann je
            // Mandant verschieden sein.
            [...array_keys($services), ApprovalListenerInterface::class, TaskListenerInterface::class, TaskSupervisorInterface::class, ContentCipherInterface::class],
        ));

        // Vorgaben, die die App mit `Gate::define()` ersetzt; `wrkflw.admin` und `wrkflw.start` haben
        // keine und heissen darum nein. Als Klassenname, damit Octane den Container der Anfrage nimmt.
        $this->callAfterResolving(Gate::class, static function (Gate $gate): void {
            $rules = [
                WorkflowAccess::VIEW => StarterRule::class,
                WorkflowAccess::CONTINUE => StarterRule::class,
                WorkflowAccess::RESUME => AdminRule::class,
            ];
            foreach ($rules as $ability => $rule) {
                if (!$gate->has($ability)) {
                    $gate->define($ability, $rule);
                }
            }
        });

        // Erst füllen, wenn das Verzeichnis im Container liegt: So darf eine Aktion der Host-App
        // die Engine im Konstruktor verlangen, ohne dass sich beide im Kreis bauen.
        $this->app->resolving(ActionRegistry::class, self::registerActions(...));
    }

    public function boot(): void
    {
        // Nicht aus dem Container: Octane klont die gestartete App samt allem, was darin schon liegt.
        $settings = new Settings($this->app->make(Repository::class));
        if ($settings->bool('storage.migrations', true)) {
            $this->loadMigrationsFrom(self::path('database/migrations'));
        }
        $kernel = $this->app->bound(HttpKernel::class) ? $this->app->make(HttpKernel::class) : null;
        if ($kernel instanceof Kernel) {
            // Vor `auth` und CSRF, auch wenn diese in einer Gruppe der App weiter aussen stehen.
            $kernel->prependToMiddlewarePriority(ApiFormat::class);
        }
        if ($settings->bool('api.enabled', true) && !($this->app instanceof CachesRoutes && $this->app->routesAreCached())) {
            $router = $this->app->make(Router::class);
            $router->group([
                'prefix' => $settings->text('api.prefix') ?? 'wrkflw/api',
                'middleware' => $settings->strings('api.middleware', ['web', 'auth']),
            ], static fn () => ApiRoutes::register($router));
        }
        if ($settings->bool('forms.enabled', true) && !($this->app instanceof CachesRoutes && $this->app->routesAreCached())) {
            $router = $this->app->make(Router::class);
            $router->group([
                'prefix' => $settings->text('forms.prefix') ?? 'wrkflw/formular',
                'middleware' => $settings->strings('forms.middleware', ['web', 'auth']),
            ], static fn () => FormRoutes::register($router));
        }
        // Blade-Komponenten: <x-wrkflw::runner>
        $this->loadViewsFrom(self::path('resources/views'), 'wrkflw');
        if (!$this->app->runningInConsole()) {
            return;
        }

        $this->publishes([self::path('config/wrkflw.php') => $this->app->configPath('wrkflw.php')], 'wrkflw-config');
        // Unter `laravel-assets` holt eine übliche Laravel-App sie nach jedem `composer update` neu.
        $this->publishes([self::path('resources/dist') => $this->app->publicPath(Frontend::ASSETS)], ['wrkflw-assets', 'laravel-assets']);
        $this->commands([RunCommand::class, MigrateCommand::class, RotateSecretsCommand::class, CheckCommand::class, ForgetCommand::class, EraseSubjectCommand::class, MoveSubjectCommand::class]);
        $this->callAfterResolving(Schedule::class, self::schedule(...));
    }

    private static function schedule(Schedule $schedule, Application $app): void
    {
        $settings = $app->make(Settings::class);
        if ($settings->bool('runner.schedule', true)) {
            // Nach einem Absturz gälte die Sperre ohne Angabe 24 Stunden. Doppelt verarbeitet wird
            // auch ohne sie nichts (ADR 4); sie verhindert nur, dass sich Läufe stauen.
            $schedule->command(RunCommand::class)->everyMinute()->withoutOverlapping(10);
        }
        if ($settings->bool('runner.queue_worker', false)) {
            $connection = $settings->text('mail.queue_connection');
            $queue = $settings->text('mail.queue');
            $schedule->command('queue:work', array_filter([
                $connection,
                $queue === null ? null : "--queue={$queue}",
                '--stop-when-empty',
                '--max-time=50',
            ]))->everyMinute()->withoutOverlapping(10);
        }
    }

    private static function registerActions(ActionRegistry $actions, Application $app): void
    {
        $clock = $app->make(LaravelClock::class);
        $data = $app->make(DataGateway::class);
        $mailer = $app->make(MailerInterface::class);
        $templates = $app->make(TemplateRepositoryInterface::class);
        $renderer = $app->make(PlaceholderRenderer::class);
        $logger = $app->make(LogManager::class)->channel($app->make(Settings::class)->text('log.channel'));

        $actions->register('send_email', new SendEmailAction($mailer, $templates, $renderer, $logger));
        $actions->register('start_workflow', new SubWorkflowAction(static fn (): WorkflowEngine => $app->make(WorkflowEngine::class), $renderer));
        $actions->register('check_data', new CheckDataAction($data, $renderer));
        $actions->register('write_data', new WriteDataAction($data, $renderer, $app->make(ExpressionEvaluatorInterface::class)));
        $actions->register('otp_request', new OtpRequestAction(
            $data,
            $mailer,
            $templates,
            $renderer,
            $clock,
            $app->make(OtpThrottleInterface::class),
            $app->make(RequestOriginInterface::class),
            $logger,
        ));
        $actions->register('otp_verify', new OtpVerifyAction($data, $clock));
        $actions->register('api_call', new ApiCallAction(
            $app->make(RestEndpointRepositoryInterface::class),
            $app->make(RestConnectionRepositoryInterface::class),
            $app->make(RestClient::class),
            $renderer,
            $app->make(RestOptions::class),
        ));
        foreach ($app->make(Settings::class)->named('actions') as $key => $class) {
            $actions->register($key, self::make($app, "actions.{$key}", $class, ActionInterface::class));
        }
        foreach ($app->make(Settings::class)->strings('disabled_actions') as $key) {
            // Ein Tippfehler liesse die Aktion sonst unbemerkt eingeschaltet.
            if (!$actions->has($key)) {
                throw ConfigurationException::unknownAction($key);
            }
            $actions->remove($key);
        }
    }

    /**
     * @return array<class-string, \Closure(Application): object>
     */
    private function services(): array
    {
        $workflows = static fn (Application $app): DatabaseWorkflowRepository => $app->make(DatabaseWorkflowRepository::class);
        $dataSources = static fn (Application $app): DatabaseDataSourceStore => $app->make(DatabaseDataSourceStore::class);

        return [
            // ------------------------------------------------------------ Ablage
            Settings::class => static fn (Application $app): Settings => new Settings($app->make(Repository::class)),
            StorageLocatorInterface::class => static function (Application $app): StorageLocatorInterface {
                $class = $app->make(Settings::class)->text('storage.locator') ?? ConfigStorageLocator::class;

                return self::make($app, 'storage.locator', $class, StorageLocatorInterface::class);
            },
            WorkflowStorage::class => static function (Application $app): WorkflowStorage {
                $current = $app->make(StorageSwitch::class)->current();
                if ($current !== null) {
                    return $current;
                }
                $locator = $app->make(StorageLocatorInterface::class);

                return new WorkflowStorage(
                    $app->make(DatabaseManager::class)->connection($locator->connection()),
                    new TableNames($locator->prefix()),
                );
            },
            DatabaseWorkflowRepository::class => static function (Application $app): DatabaseWorkflowRepository {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseWorkflowRepository($s->connection, $app->make(LaravelClock::class), names: $s->names, cipher: self::cipher($app));
            },
            WorkflowRepositoryInterface::class => $workflows,
            DefinitionRepositoryInterface::class => $workflows,
            InstanceQueryInterface::class => $workflows,
            ModelUsageQueryInterface::class => $workflows,
            DatabaseDataSourceStore::class => static function (Application $app): DatabaseDataSourceStore {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseDataSourceStore($s->connection, $app->make(LaravelClock::class), $s->names, self::cipher($app));
            },
            RestConnectionRepositoryInterface::class => $dataSources,
            RestModelRepositoryInterface::class => $dataSources,
            RestEndpointRepositoryInterface::class => $dataSources,
            AdminTriggerRepositoryInterface::class => $dataSources,
            AuditLogInterface::class => $dataSources,
            TemplateRepositoryInterface::class => static function (Application $app): TemplateRepositoryInterface {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseTemplateRepository($s->connection, $s->names);
            },
            ApprovalRepositoryInterface::class => static function (Application $app): ApprovalRepositoryInterface {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseApprovalRepository($s->connection, $app->make(LaravelClock::class), $s->names, self::cipher($app));
            },
            TaskRepositoryInterface::class => static function (Application $app): TaskRepositoryInterface {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseTaskRepository($s->connection, $app->make(LaravelClock::class), $s->names, self::cipher($app));
            },
            PublicationRepositoryInterface::class => static function (Application $app): PublicationRepositoryInterface {
                $s = $app->make(WorkflowStorage::class);

                return new DatabasePublicationRepository($s->connection, $app->make(LaravelClock::class), $s->names, self::cipher($app));
            },
            OtpThrottleInterface::class => static function (Application $app): OtpThrottleInterface {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseOtpThrottle($s->connection, $s->names);
            },
            TriggerLockInterface::class => static function (Application $app): TriggerLockInterface {
                $s = $app->make(WorkflowStorage::class);

                return new DatabaseTriggerLock($s->connection, $s->names);
            },

            // ------------------------------------------------------------ Anschlüsse an Laravel
            LaravelClock::class => static fn (): LaravelClock => new LaravelClock(),
            RequestOriginInterface::class => static fn (Application $app): RequestOriginInterface => new LaravelRequestOrigin(
                $app,
                $app->runningInConsole() && !$app->runningUnitTests(),
            ),
            SecretStoreInterface::class => static function (Application $app): SecretStoreInterface {
                $cipher = $app->make(Repository::class)->get('app.cipher');

                return new LaravelSecretStore($app->make(Encrypter::class), is_string($cipher) ? $cipher : 'AES-256-CBC');
            },
            MailQueue::class => static fn (Application $app): MailQueue => new MailQueue($app->make(Settings::class), $app->make(Repository::class)),
            MailerInterface::class => static fn (Application $app): MailerInterface => new QueuedMailer(
                $app->make(MailFactory::class),
                $app->make(Settings::class),
                $app->make(MailQueue::class),
            ),
            ApproverResolverInterface::class => static function (Application $app): ApproverResolverInterface {
                $class = $app->make(Settings::class)->text('approvers') ?? NoApprovers::class;

                return self::make($app, 'approvers', $class, ApproverResolverInterface::class);
            },

            // ------------------------------------------------------------ Datenmodelle
            RestOptions::class => static fn (Application $app): RestOptions => $app->make(Settings::class)->restOptions(),
            UrlGuard::class => static fn (Application $app): UrlGuard => new UrlGuard(allowedHosts: $app->make(RestOptions::class)->allowedHosts),
            SafeHttpClient::class => static fn (Application $app): SafeHttpClient => new SafeHttpClient(
                null,
                $app->make(UrlGuard::class),
                $app->make(RestOptions::class),
            ),
            RestClient::class => static fn (Application $app): RestClient => new RestClient(
                $app->make(SafeHttpClient::class),
                $app->make(SecretStoreInterface::class),
            ),
            SecretRotation::class => static fn (Application $app): SecretRotation => new SecretRotation(
                $app->make(RestConnectionRepositoryInterface::class),
                $app->make(SecretStoreInterface::class),
            ),
            DataModelRegistry::class => static function (Application $app): DataModelRegistry {
                $sources = [];
                foreach ($app->make(Settings::class)->strings('models') as $class) {
                    $sources[] = self::make($app, 'models', $class, DataModelSourceInterface::class);
                }
                $sources[] = new RestDataModelSource($app->make(RestModelRepositoryInterface::class), $app->make(RestOptions::class));

                return new DataModelRegistry($sources);
            },
            PersistenceRegistry::class => static function (Application $app): PersistenceRegistry {
                $registry = new PersistenceRegistry([
                    'db' => new DatabaseTablePersistence($app->make(WorkflowStorage::class)->connection),
                    'rest' => new RestPersistence(
                        $app->make(SafeHttpClient::class),
                        $app->make(RestConnectionRepositoryInterface::class),
                        $app->make(RestModelRepositoryInterface::class),
                        $app->make(SecretStoreInterface::class),
                        $app->make(RestOptions::class),
                    ),
                ]);
                foreach ($app->make(Settings::class)->named('persistences') as $name => $class) {
                    $registry->register($name, self::make($app, "persistences.{$name}", $class, PersistenceInterface::class));
                }

                return $registry;
            },
            DataGateway::class => static fn (Application $app): DataGateway => new DataGateway(
                $app->make(DataModelRegistry::class),
                $app->make(PersistenceRegistry::class),
            ),

            // ------------------------------------------------------------ Engine
            ExpressionEvaluatorInterface::class => static fn (Application $app): SymfonyExpressionEvaluator => new SymfonyExpressionEvaluator($app->make(LaravelClock::class), limits: $app->make(Settings::class)->expressionLimits()),
            PlaceholderRenderer::class => static fn (Application $app): PlaceholderRenderer => new PlaceholderRenderer($app->make(LaravelClock::class)),
            ActionRegistry::class => static fn (): ActionRegistry => new ActionRegistry(),
            DefinitionValidator::class => static function (Application $app): DefinitionValidator {
                $expressions = $app->make(ExpressionEvaluatorInterface::class);

                return new DefinitionValidator($expressions instanceof ExpressionCheckerInterface ? $expressions : null, [
                    new KnownActionRule($app->make(ActionRegistry::class)),
                    new DataModelStepRule($app->make(DataModelRegistry::class)),
                    new ApiCallStepRule($app->make(RestEndpointRepositoryInterface::class)),
                ]);
            },
            ApprovalGate::class => static fn (Application $app): ApprovalGate => new ApprovalGate(
                $app->make(ApprovalRepositoryInterface::class),
                $app->make(ApproverResolverInterface::class),
                $app->make(AuditLogInterface::class),
                $app->bound(ApprovalListenerInterface::class) ? $app->make(ApprovalListenerInterface::class) : null,
            ),
            TaskGate::class => static fn (Application $app): TaskGate => new TaskGate(
                $app->make(TaskRepositoryInterface::class),
                $app->make(ApproverResolverInterface::class),
                $app->make(AuditLogInterface::class),
                $app->bound(TaskListenerInterface::class) ? $app->make(TaskListenerInterface::class) : null,
                $app->bound(TaskSupervisorInterface::class) ? $app->make(TaskSupervisorInterface::class) : null,
            ),
            WorkflowEngine::class => static fn (Application $app): WorkflowEngine => new TransactionAwareEngine(
                self::openTransactions($app),
                $app->make(ExceptionHandler::class),
                $app->make(WorkflowRepositoryInterface::class),
                $app->make(ActionRegistry::class),
                $app->make(ExpressionEvaluatorInterface::class),
                $app->make(LaravelClock::class),
                $app->make(Settings::class)->engineOptions(),
                $app->make(ApprovalGate::class),
                $app->make(TaskGate::class),
            ),
            WorkflowStarterInterface::class => static fn (Application $app): WorkflowStarterInterface => $app->make(WorkflowEngine::class),
            WorkflowRunner::class => static function (Application $app): WorkflowRunner {
                $settings = $app->make(Settings::class);
                $runner = new WorkflowRunner(
                    $app->make(WorkflowEngine::class),
                    $app->make(DatabaseWorkflowRepository::class),
                    $app->make(TriggerLockInterface::class),
                    $app->make(LaravelClock::class),
                    $app->make(LogManager::class)->channel($settings->text('log.channel')),
                    max(1, $settings->int('runner.batch_size', 50)),
                    max(1, $settings->int('runner.lease_seconds', 300)),
                );
                $runner->addTriggerSource(new AdminTriggerSource(
                    $app->make(AdminTriggerRepositoryInterface::class),
                    $app->make(DataGateway::class),
                    $app->make(RestOptions::class),
                ));
                foreach ($settings->strings('triggers') as $class) {
                    $runner->addTriggerSource(self::make($app, 'triggers', $class, TriggerSourceInterface::class));
                }

                return $runner;
            },

            // Dieselben Ablagen wie die Engine; eine eigene ohne den Port lehnt er laut ab (ADR 21).
            ActorEraser::class => static function (Application $app): ActorEraser {
                $tasks = $app->make(TaskRepositoryInterface::class);

                return new ActorEraser(
                    $app->make(WorkflowRepositoryInterface::class),
                    $app->make(ApprovalRepositoryInterface::class),
                    $app->make(AuditLogInterface::class),
                    $tasks instanceof ActorEraserInterface ? $tasks : throw ErasureException::unsupported($tasks),
                );
            },

            SubjectMover::class => static fn (Application $app): SubjectMover => new SubjectMover($app->make(WorkflowRepositoryInterface::class)),

            // Ebenso für die Inhalte eines Subjekts (ADR 23).
            SubjectEraser::class => static function (Application $app): SubjectEraser {
                $tasks = $app->make(TaskRepositoryInterface::class);

                return new SubjectEraser(
                    $app->make(WorkflowRepositoryInterface::class),
                    $app->make(ApprovalRepositoryInterface::class),
                    $app->make(AuditLogInterface::class),
                    $tasks instanceof SubjectEraserInterface ? $tasks : throw ErasureException::cannotEraseSubject($tasks, SubjectEraserInterface::class),
                );
            },

            // ------------------------------------------------------------ API und Rechte
            ActorResolverInterface::class => static function (Application $app): ActorResolverInterface {
                $class = $app->make(Settings::class)->text('actor') ?? UserActor::class;

                return self::make($app, 'actor', $class, ActorResolverInterface::class);
            },
            WorkflowAccess::class => static fn (Application $app): WorkflowAccess => new WorkflowAccess(
                $app->make(Gate::class),
                $app->make(ActorResolverInterface::class),
                $app->make(WorkflowRepositoryInterface::class),
            ),
            DataSourceAdmin::class => static fn (Application $app): DataSourceAdmin => new DataSourceAdmin(
                $app->make(RestConnectionRepositoryInterface::class),
                $app->make(RestModelRepositoryInterface::class),
                $app->make(AdminTriggerRepositoryInterface::class),
                $app->make(AuditLogInterface::class),
                $app->make(SecretStoreInterface::class),
                $app->make(UrlGuard::class),
                $app->make(SafeHttpClient::class),
                $app->make(DataModelRegistry::class),
                $app->make(DataGateway::class),
                $app->make(WorkflowRepositoryInterface::class),
                $app->make(ModelUsageQueryInterface::class),
                $app->make(RestOptions::class),
                $app->make(LaravelClock::class),
                $app->make(RestEndpointRepositoryInterface::class),
            ),
            DataCatalog::class => static fn (Application $app): DataCatalog => new DataCatalog($app->make(DataModelRegistry::class)),
            WorkflowApi::class => self::workflowApi(...),

            // ------------------------------------------------------------ Oberfläche
            Frontend::class => static fn (Application $app): Frontend => new Frontend(
                $app,
                $app->make(Settings::class),
                $app->make(FormMessages::class),
            ),
            FormMessages::class => static fn (Application $app): FormMessages => new FormMessages($app->make(Settings::class)->named('messages')),
            StepForms::class => self::stepForms(...),
        ];
    }

    /** Eine eigene Bindung der App gilt immer, sonst entscheidet `storage.encrypt` (ADR 22). */
    private static function cipher(Application $app): ?ContentCipherInterface
    {
        if ($app->bound(ContentCipherInterface::class)) {
            return $app->make(ContentCipherInterface::class);
        }

        return $app->make(Settings::class)->bool('storage.encrypt', false) ? new LaravelContentCipher($app->make(Encrypter::class)) : null;
    }

    private static function workflowApi(Application $app): WorkflowApi
    {
        $settings = $app->make(Settings::class);
        $url = $settings->text('publications.url');
        $uploads = $settings->text('uploads');
        $roles = $settings->text('roles');

        return new WorkflowApi(new ApiServices(
            engine: $app->make(WorkflowEngine::class),
            workflows: $app->make(WorkflowRepositoryInterface::class),
            definitions: $app->make(DefinitionRepositoryInterface::class),
            instances: $app->make(InstanceQueryInterface::class),
            templates: $app->make(TemplateRepositoryInterface::class),
            validator: $app->make(DefinitionValidator::class),
            actions: $app->make(ActionRegistry::class),
            catalog: $app->make(DataCatalog::class),
            roles: $roles === null ? null : self::make($app, 'roles', $roles, RoleCatalogInterface::class),
            draftsOnly: $settings->bool('editor.drafts_only', false),
            uploadHandlers: $uploads === null ? null : self::make($app, 'uploads', $uploads, UploadHandlerCatalogInterface::class),
            dataSources: $settings->bool('data_sources', true) ? new DataSources(
                $app->make(DataSourceAdmin::class),
                $app->make(RestConnectionRepositoryInterface::class),
                $app->make(RestModelRepositoryInterface::class),
                $app->make(AdminTriggerRepositoryInterface::class),
                $app->make(AuditLogInterface::class),
                $app->make(RestEndpointRepositoryInterface::class),
            ) : null,
            publications: $url === null ? null : new Publications(
                new PublicationAdmin(
                    $app->make(PublicationRepositoryInterface::class),
                    $app->make(DefinitionRepositoryInterface::class),
                    $settings->strings('publications.protected_inputs'),
                ),
                $app->make(PublicationRepositoryInterface::class),
                rtrim($url, '/') . '/',
            ),
            remover: self::remover($app),
        ), report: static fn (\Throwable $e) => $app->make(ExceptionHandler::class)->report(Reportable::of($e)));
    }

    /** Kennt Trigger und Veröffentlichungen auch, wenn ihre Verwaltung abgeschaltet ist: Starten können sie trotzdem. */
    private static function remover(Application $app): ?WorkflowRemover
    {
        $definitions = $app->make(DefinitionRepositoryInterface::class);

        return $definitions instanceof DefinitionDeleteInterface ? new WorkflowRemover(
            $definitions,
            $app->make(AdminTriggerRepositoryInterface::class),
            $app->make(PublicationRepositoryInterface::class),
        ) : null;
    }

    private static function stepForms(Application $app): StepForms
    {
        $settings = $app->make(Settings::class);
        $messages = $app->make(FormMessages::class);
        $template = $settings->text('forms.template');
        $sanitizer = $settings->text('forms.sanitizer');
        $uploads = $settings->text('forms.uploads');

        return new StepForms(
            $app->make(WorkflowApi::class),
            new SessionCsrf($app),
            $messages,
            $template === null ? null : self::make($app, 'forms.template', $template, FormTemplateInterface::class),
            new PageSanitizer($sanitizer === null ? null : self::make($app, 'forms.sanitizer', $sanitizer, HtmlSanitizerInterface::class)),
            $uploads === null ? null : new CheckedUploads(
                self::make($app, 'forms.uploads', $uploads, FormUploadInterface::class),
                $messages,
                $app->make(ExceptionHandler::class),
            ),
        );
    }

    private static function openTransactions(Application $app): OpenTransactions
    {
        return new OpenTransactions(
            $app->make(WorkflowStorage::class)->connection->getName(),
            $app->make(MailQueue::class)->databases(...),
            self::transactions($app),
        );
    }

    private static function transactions(Application $app): DatabaseTransactionsManager
    {
        $manager = $app->make('db.transactions');

        return $manager instanceof DatabaseTransactionsManager
            ? $manager
            : throw new \LogicException("'db.transactions' ist nicht der Transaktions-Verwalter von Laravel.");
    }

    /**
     * @template T of object
     *
     * @param class-string<T> $interface
     *
     * @return T
     */
    private static function make(Application $app, string $key, string $class, string $interface): object
    {
        if (!is_a($class, $interface, true)) {
            throw ConfigurationException::notA($key, $class, $interface);
        }

        return $app->make($class);
    }

    private static function path(string $path): string
    {
        return dirname(__DIR__) . '/' . $path;
    }
}
