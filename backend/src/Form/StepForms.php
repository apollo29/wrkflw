<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Engine\IdempotencyGuard;
use WorkflowEngine\Engine\RequiredFieldCheck;

/**
 * Schritte als gewöhnliche HTML-Formulare, ohne JavaScript (ADR 19).
 *
 * Setzt auf {@see WorkflowApi::handle()} auf: Zugriff, Guard, Filter heikler Felder, Prüfung der
 * Eingaben und Vier-Augen-Prinzip gelten wie über die REST-API. Kennt kein Framework: Die
 * Host-App reicht die geparsten Formulardaten herein und schreibt das Ergebnis hinaus.
 *
 * Ob die Person diesen Durchlauf überhaupt sehen darf, entscheidet wie bei der API die Host-App.
 */
final readonly class StepForms
{
    public const string OTP_CODE = 'otpCode';

    private const string FIELD = 'wf_f';
    private const string EVENT = 'wf_event';
    private const string BACK = 'wf_back';
    private const string KEY = 'wf_key';
    private const string STEP = 'wf_step';

    private FormTemplateInterface $template;

    /**
     * @param HtmlSanitizerInterface|null $sanitizer nötig, sobald ein Schritt eine Seitenvorlage hat
     * @param FormUploadInterface|null    $uploads   ohne ihn zeigen Datei-Felder nur einen Hinweis
     */
    public function __construct(
        private WorkflowApi $api,
        private FormCsrfInterface $csrf,
        private FormMessages $messages = new FormMessages(),
        ?FormTemplateInterface $template = null,
        private ?HtmlSanitizerInterface $sanitizer = null,
        private ?FormUploadInterface $uploads = null,
    ) {
        $this->template = $template ?? new FormTemplate($messages);
    }

    /**
     * Der aktuelle Schritt: Formular, Wartetext oder Schluss.
     *
     * @param Access|null $access wer zuschaut; `null` heisst nicht angemeldet (401)
     * @param string      $url    Adresse der Seite; GET zeigt sie, POST geht an {@see submit()}
     */
    public function show(string $instanceId, ?Access $access, string $url): FormResult|ApiError
    {
        $step = $this->currentStep($instanceId, $access);

        return $step instanceof ApiError ? $step : $this->page($step, $access, $url);
    }

    /**
     * Nimmt ein Formular an. Ist es angenommen, leitet die Host-App mit 303 auf `$url` um; sonst
     * zeigt sie das HTML mit den Meldungen.
     *
     * @param array<mixed> $post  geparste Formulardaten, z. B. `$_POST`
     * @param array<mixed> $files Dateien nach Feldname, z. B. `$_FILES`
     */
    public function submit(string $instanceId, ?Access $access, array $post, array $files, string $url): FormResult|ApiError
    {
        $step = $this->currentStep($instanceId, $access);
        if ($step instanceof ApiError) {
            return in_array($step->status, [403, 404], true) && $this->wasSent($instanceId, $post)
                ? new FormResult(303, '', true, $instanceId)
                : $step;
        }
        if (!$this->hasValidToken($post)) {
            // Ohne die Eingaben: Sie können von einer fremden Seite stammen.
            return $this->page($step, $access, $url, 403, $this->messages->get('form.expired'));
        }

        $key = self::key($post) ?? self::newKey();
        // Der zweite Klick eines Doppelklicks kommt an, wenn der Schritt schon erledigt ist. Vor
        // dem Upload prüfen, sonst bliebe seine Datei ungenutzt liegen.
        $repeated = $this->isApplied($instanceId, $key);
        if ($repeated && !isset($post[self::BACK])) {
            return new FormResult(303, '', true, $instanceId);
        }
        if (!$repeated && (!$step->isForm() || ($post[self::STEP] ?? null) !== $step->name)) {
            return $this->page($step, $access, $url, 409, $this->messages->get('form.stepChanged'));
        }

        // Wiederholt nennt die Engine den Durchlauf, der weitergeht, und tut sonst nichts.
        if (isset($post[self::BACK]) && ($repeated || $step->canGoBack)) {
            return $this->send('POST /instances/{id}/back', $step, $access, $url, new FormInput($key));
        }

        $input = $this->read($step, $post, $key);
        $event = $post[self::EVENT] ?? null;
        if (!is_string($event) || !array_key_exists($event, $step->events)) {
            return $this->page($step, $access, $url, 422, $this->messages->get('form.noEvent'), $input);
        }
        if ($input->errors === []) {
            $input = $this->store($step, $files, $input, $this->skipsRequired($step, $event));
        }

        return $input->errors !== []
            ? $this->page($step, $access, $url, 422, null, $input)
            : $this->send('POST /instances/{id}/events', $step, $access, $url, $input, ['event' => $event, 'payload' => $input->payload]);
    }

    /**
     * Bestätigung ohne Angaben zum Durchlauf. Für die Seite nach dem Umleiten, wenn die Person ihn nicht
     * mehr sehen darf, weil jetzt jemand anderes dran ist.
     */
    public function sent(string $url): FormResult
    {
        return new FormResult(200, $this->template->render(new FormView(
            $url,
            'sent',
            '',
            $this->messages->get('runner.sent.title'),
            finished: true,
            text: $this->messages->get('runner.sent.text'),
        )));
    }

    /**
     * Hat der Durchlauf dieses Formular schon angenommen? Den Schlüssel darin kennt nur, wer es vor sich
     * hatte. Für Host-Apps, die das Recht vor {@see submit()} prüfen: Der zweite Klick eines Doppelklicks
     * kommt an, wenn es schon weg sein kann.
     *
     * @param array<mixed> $post
     */
    public function wasSent(string $instanceId, array $post): bool
    {
        $key = self::key($post);

        return $key !== null && $this->hasValidToken($post) && $this->isApplied($instanceId, $key);
    }

    /**
     * Eine einzelne Datei, wie sie `uploadFile` von `<wf-runner>` vor dem Absenden schickt. Ändert den
     * Durchlauf nicht; den Wert sendet der Runner danach mit dem Formular. Den CSRF-Schutz prüft hier
     * die Host-App, denn es gibt kein Formular mit Token.
     *
     * @param string $step Schritt, den die Person vor sich hat
     */
    public function upload(string $instanceId, ?Access $access, string $step, string $field, mixed $file): FormUploadResult|ApiError
    {
        $current = $this->currentStep($instanceId, $access);
        if ($current instanceof ApiError) {
            return $current;
        }
        if (!$current->isForm() || $current->name !== $step) {
            return FormUploadResult::rejected($this->messages->get('form.stepChanged'));
        }
        foreach ($current->fields as $candidate) {
            if ($candidate->type === 'file' && $candidate->name === $field && $this->uploads !== null) {
                return $this->storeFile($this->uploads, $current, $candidate, $file);
            }
        }

        return FormUploadResult::rejected($this->messages->get('runner.file.unavailable'));
    }

    private function storeFile(FormUploadInterface $uploads, FormStep $step, FormField $field, mixed $file): FormUploadResult
    {
        try {
            return $uploads->store($file, new FormUploadContext($field->handler, $step->instanceId, $step->name, $field->name));
        } catch (\Exception) {
            return FormUploadResult::rejected($this->messages->get('runner.file.failed'));
        }
    }

    /**
     * @param array<string, mixed> $body
     */
    private function send(string $route, FormStep $step, ?Access $access, string $url, FormInput $input, array $body = []): FormResult|ApiError
    {
        $result = $this->api->handle($route, new ApiRequest($access, ['id' => $step->instanceId], [], $body, $input->key));
        if (!$result instanceof ApiError) {
            $id = ApiRequest::assoc($result->payload)['id'] ?? null;

            return new FormResult(303, '', true, is_string($id) ? $id : $step->instanceId);
        }
        if (in_array($result->status, [401, 403, 404], true)) {
            return $result;
        }

        $fields = $result->code === 'input_rejected' && is_array($result->details['fields'] ?? null) ? $result->details['fields'] : [];
        $errors = [];
        foreach ($step->fields as $field) {
            $message = is_array($fields[$field->name] ?? null) ? $fields[$field->name][0] ?? null : null;
            if (is_string($message)) {
                $errors[$field->name] = $message;
            }
        }

        // Die Engine hat den Kontext auch bei einer Ablehnung gespeichert (z. B. eine Datei).
        $now = $this->currentStep($step->instanceId, $access);
        if ($now instanceof ApiError) {
            return $now;
        }

        return $now->name === $step->name
            ? $this->page($now, $access, $url, $result->status, $errors === [] ? $result->message : null, $input->withErrors($errors))
            : $this->page($now, $access, $url, $result->status, $result->message);
    }

    /**
     * Liest nur, was das Formular angeboten hat; alles andere bleibt liegen.
     *
     * @param array<mixed> $post
     */
    private function read(FormStep $step, array $post, string $key): FormInput
    {
        $payload = $errors = [];
        foreach ($step->fields as $i => $field) {
            if ($field->type === 'display' || $field->type === 'file') {
                continue;
            }
            $value = $post[self::FIELD . $i] ?? null;
            if ($field->type === 'boolean') {
                $payload[$field->name] = $value === '1';
            } elseif (is_string($value) && preg_match('//u', $value) === 1) {
                $payload[$field->name] = $value;
            } elseif ($value !== null) {
                $errors[$field->name] = $this->messages->get('form.invalidText');
            }
        }

        return new FormInput($key, $payload, $errors);
    }

    /**
     * @param array<mixed> $files
     * @param bool         $optional «Abbrechen» oder «Später»: Eine abgelehnte Datei fehlt dann einfach
     */
    private function store(FormStep $step, array $files, FormInput $input, bool $optional): FormInput
    {
        $stored = $errors = [];
        foreach ($step->fields as $i => $field) {
            $file = $files[self::FIELD . $i] ?? null;
            if ($field->type !== 'file' || $this->uploads === null || $file === null || (is_array($file) && ($file['error'] ?? null) === UPLOAD_ERR_NO_FILE)) {
                continue;
            }
            $result = $this->storeFile($this->uploads, $step, $field, $file);
            if ($result->value !== null) {
                $stored[$field->name] = $result->value;
            } elseif ($result->rejection !== null && !$optional) {
                $errors[$field->name] = $result->rejection;
            }
        }
        if ($errors !== []) {
            // Der Browser füllt Datei-Felder nicht wieder aus.
            $errors += array_fill_keys(array_keys($stored), $this->messages->get('form.file.again'));
            $stored = [];
        }

        return new FormInput($input->key, $input->payload + $stored, $errors);
    }

    private function page(FormStep $step, ?Access $access, string $url, int $status = 200, ?string $error = null, ?FormInput $input = null): FormResult
    {
        $statusText = $this->messages->get('status.instance.' . $step->status);
        if (!$step->isForm()) {
            return new FormResult($status, $this->template->render(new FormView(
                $url,
                $step->status,
                $statusText,
                $step->title,
                finished: $step->finished,
                text: $this->messages->get($step->stateMessageKey()),
                error: $error,
            )));
        }

        $csrf = $this->csrf->token();
        if ($csrf === '' || str_starts_with($this->csrf->fieldName(), 'wf_')) {
            throw new \LogicException('Der CSRF-Schutz der Host-App liefert kein brauchbares Token oder Feld.');
        }
        $buttons = [];
        foreach ($step->events as $event => $label) {
            $buttons[] = new FormButton(self::EVENT, (string) $event, $label);
        }

        return new FormResult($status, $this->template->render(new FormView(
            $url,
            $step->status,
            $statusText,
            $step->title,
            $step->description,
            pageHtml: $this->pageHtml($step, $access),
            error: $error,
            fields: array_map(fn (int $i): FieldView => $this->field($step, $i, $input), array_keys($step->fields)),
            hidden: [
                $this->csrf->fieldName() => $csrf,
                self::KEY => $input->key ?? self::newKey(),
                self::STEP => $step->name,
            ],
            buttons: $buttons,
            back: $step->canGoBack ? new FormButton(self::BACK, '1', $this->messages->get('runner.back')) : null,
        )));
    }

    private function field(FormStep $step, int $i, ?FormInput $input): FieldView
    {
        $field = $step->fields[$i];
        $value = $input !== null && array_key_exists($field->name, $input->payload) ? $input->payload[$field->name] : $step->context[$field->name] ?? null;
        $error = $input->errors[$field->name] ?? null;
        $hint = null;
        if ($field->type === 'file') {
            $stored = $step->context[$field->name] ?? null;
            $hint = match (true) {
                $this->uploads === null => $this->messages->get('runner.file.unavailable'),
                is_string($stored) && $stored !== '' => $this->messages->get('runner.file.stored'),
                default => null,
            };
        }

        return new FieldView(
            self::FIELD . $i,
            $field->name,
            $field->label,
            $field->type,
            $field->required,
            match (true) {
                $field->type === 'display' => $this->shown($field, $value),
                $field->type === 'file', $field->type === 'boolean' => '',
                // Ein abgelehnter Code ist verbraucht.
                $field->name === self::OTP_CODE && $error !== null => '',
                is_bool($value) && $field->type !== 'select' => '',
                default => FieldOptions::text($value) ?? '',
            },
            $field->type === 'boolean' && in_array(strtolower(trim(FieldOptions::text($value) ?? '')), ['1', 'true', 'ja', 'wahr', 'yes'], true),
            $hint,
            $error,
            $field->type !== 'file' || $this->uploads !== null,
            $field->choices,
        );
    }

    private function shown(FormField $field, mixed $value): string
    {
        $label = FieldOptions::label($field->options, $value);
        if ($label !== null) {
            return $label;
        }
        if (is_bool($value)) {
            return $this->messages->get($value ? 'runner.yes' : 'runner.no');
        }
        $text = FieldOptions::text($value) ?? '';

        return $text === '' ? $this->messages->get('runner.empty') : $text;
    }

    /** Seitenvorlage (F-53): Werte escapen, dann bereinigen. Eine gelöschte Vorlage fehlt einfach. */
    private function pageHtml(FormStep $step, ?Access $access): ?string
    {
        if ($step->template === null) {
            return null;
        }
        if ($this->sanitizer === null) {
            throw new \LogicException("Schritt '{$step->name}' zeigt eine Seitenvorlage: StepForms braucht dafür einen HtmlSanitizerInterface.");
        }
        $result = $this->api->handle('GET /templates/{id}', new ApiRequest($access, ['id' => $step->template]));
        $template = $result instanceof ApiError ? [] : ApiRequest::assoc($result->payload);
        if (($template['type'] ?? null) !== 'page' || !is_string($template['body'] ?? null)) {
            return null;
        }
        $html = preg_replace_callback(
            '/\{\{\s*([\w.]+)\s*\}\}/',
            static fn (array $m): string => htmlspecialchars(FieldOptions::text($step->context[$m[1]] ?? null) ?? '', ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8'),
            $template['body'],
        );

        return $this->sanitizer->sanitize((string) $html);
    }

    private function currentStep(string $instanceId, ?Access $access): FormStep|ApiError
    {
        $result = $this->api->handle('GET /instances/{id}/current-step', new ApiRequest($access, ['id' => $instanceId]));

        return $result instanceof ApiError ? $result : FormStep::fromPayload(ApiRequest::assoc($result->payload));
    }

    /**
     * @param array<mixed> $post
     */
    private function hasValidToken(array $post): bool
    {
        $token = $post[$this->csrf->fieldName()] ?? null;

        return is_string($token) && $token !== '' && $this->csrf->isValid($token);
    }

    /**
     * @param array<mixed> $post
     */
    private static function key(array $post): ?string
    {
        $key = $post[self::KEY] ?? null;

        return is_string($key) && preg_match('/^[a-f0-9]{32}$/D', $key) === 1 ? $key : null;
    }

    private function isApplied(string $instanceId, string $key): bool
    {
        $instance = $this->api->services()->workflows->findInstance($instanceId);

        return $instance !== null && (new IdempotencyGuard())->isApplied($instance, $key);
    }

    /** Darf dieses Ereignis Pflichtfelder überspringen (`skipRequired`, ADR 15)? */
    private function skipsRequired(FormStep $step, string $event): bool
    {
        $workflows = $this->api->services()->workflows;
        $instance = $workflows->findInstance($step->instanceId);
        $definition = $instance === null ? null : $workflows->findDefinition($instance->definitionId, $instance->definitionVersion);

        return $definition !== null && $definition->hasStep($step->name) && !RequiredFieldCheck::appliesTo($definition->step($step->name), $event);
    }

    private static function newKey(): string
    {
        return bin2hex(random_bytes(16));
    }
}
