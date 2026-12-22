<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Exception\ContentCipherException;

/**
 * Inhalte für die Spalten der Ablage, mit oder ohne Verschlüsselung (ADR 22). Jede Stelle, die
 * Eingaben oder freie Texte speichert oder liest, geht hier durch.
 *
 * - JSON-Spalte: `{"__sealed": "wf-sealed:1:…", "__startedBy": "user:7"}`. Lesbar bleiben nur die
 *   Schlüssel, nach denen die Engine sucht.
 * - Textspalte: `wf-sealed:1:…`.
 *
 * Unverschlüsselte Werte bleiben lesbar; verschlüsselt werden sie, wenn sie wieder gespeichert werden.
 *
 * @internal
 */
final readonly class SealedContent
{
    private const string KEY = '__sealed';

    private const string SEALED = 'wf-sealed:';

    private const string VERSION = '1:';

    /** Steht vor einem lesbaren Text, der selbst wie ein verschlüsselter beginnt. */
    private const string PLAIN = 'wf-plain:';

    public function __construct(private ?ContentCipherInterface $cipher)
    {
    }

    /**
     * Wert für eine JSON-Spalte.
     *
     * @param array<string, mixed> $data
     * @param list<string>         $searchable Schlüssel, die lesbar bleiben
     */
    public function json(#[\SensitiveParameter] array $data, array $searchable, ContentPurpose $purpose): string
    {
        if (self::looksSealed($data[self::KEY] ?? null)) {
            throw ContentCipherException::wouldOverwrite(self::where($purpose));
        }
        $readable = array_intersect_key($data, array_flip($searchable));
        $hidden = array_diff_key($data, $readable);
        if ($this->cipher === null || $hidden === []) {
            return Rows::encode($data);
        }

        return Rows::encode([self::KEY => $this->seal($this->cipher, Rows::encode($hidden), $purpose)] + $readable);
    }

    /**
     * Inhalt einer JSON-Spalte.
     *
     * @param array<string, mixed> $row
     *
     * @return array<string, mixed>
     *
     * @throws ContentCipherException
     */
    public function openJson(array $row, string $column, ContentPurpose $purpose): array
    {
        $data = Rows::stringKeys(Rows::json($row, $column));
        $sealed = $data[self::KEY] ?? null;
        if (!is_string($sealed) || !self::looksSealed($sealed)) {
            return $data;
        }
        unset($data[self::KEY]);
        $hidden = json_decode($this->open($sealed, $purpose), true);

        return is_array($hidden) ? Rows::stringKeys($hidden) + $data : throw ContentCipherException::unreadable(self::where($purpose));
    }

    /**
     * Wert für eine Textspalte.
     *
     * @param int|null $maxBytes kürzt einen längeren Text, bevor er verschlüsselt wird
     */
    public function text(#[\SensitiveParameter] ?string $text, ContentPurpose $purpose, ?int $maxBytes = null): ?string
    {
        if ($text === null || $text === '') {
            return $text;
        }
        if ($this->cipher === null) {
            return str_starts_with($text, self::SEALED) || str_starts_with($text, self::PLAIN) ? self::PLAIN . $text : $text;
        }
        if ($maxBytes !== null && strlen($text) > $maxBytes) {
            $text = mb_strcut($text, 0, $maxBytes, 'UTF-8') . ' …';
        }

        return $this->seal($this->cipher, $text, $purpose);
    }

    /**
     * Inhalt einer Textspalte.
     *
     * @param array<string, mixed> $row
     *
     * @throws ContentCipherException
     */
    public function openText(array $row, string $column, ContentPurpose $purpose): ?string
    {
        $text = Rows::nullableText($row, $column);
        if ($text === null) {
            return null;
        }
        if (str_starts_with($text, self::PLAIN)) {
            return substr($text, strlen(self::PLAIN));
        }

        return self::looksSealed($text) ? $this->open($text, $purpose) : $text;
    }

    /**
     * Ersetzt einen lesbaren Schlüssel einer JSON-Spalte und lässt den Rest, wie er gespeichert ist. So
     * geht es auch ohne den passenden Schlüssel.
     *
     * @param array<string, mixed> $row
     */
    public static function replaceReadable(array $row, string $column, string $key, mixed $value): string
    {
        $data = Rows::stringKeys(Rows::json($row, $column));
        if ($value === null) {
            unset($data[$key]);
        } else {
            $data[$key] = $value;
        }

        return Rows::encode($data);
    }

    private static function where(ContentPurpose $purpose): string
    {
        return match ($purpose->storage) {
            'approval' => "Freigabe {$purpose->id}",
            'audit' => "Protokoll zu '{$purpose->id}'",
            'publication' => "Veröffentlichung '{$purpose->id}'",
            default => "Durchlauf {$purpose->id}",
        };
    }

    private static function looksSealed(mixed $value): bool
    {
        return is_string($value) && str_starts_with($value, self::SEALED);
    }

    private function seal(ContentCipherInterface $cipher, #[\SensitiveParameter] string $plaintext, ContentPurpose $purpose): string
    {
        try {
            $sealed = $cipher->seal($plaintext, $purpose);
        } catch (\Throwable $e) {
            throw ContentCipherException::notSealed(self::where($purpose), get_debug_type($e));
        }

        return mb_check_encoding($sealed, 'ASCII')
            ? self::SEALED . self::VERSION . $sealed
            : throw ContentCipherException::notSealed(self::where($purpose), 'das Ergebnis ist kein ASCII-Text');
    }

    private function open(string $sealed, ContentPurpose $purpose): string
    {
        if ($this->cipher === null) {
            throw ContentCipherException::withoutCipher(self::where($purpose));
        }
        $prefix = self::SEALED . self::VERSION;
        if (!str_starts_with($sealed, $prefix)) {
            throw ContentCipherException::unreadable(self::where($purpose));
        }
        try {
            return $this->cipher->open(substr($sealed, strlen($prefix)), $purpose);
        } catch (\Throwable $e) {
            throw ContentCipherException::unreadable(self::where($purpose), $e);
        }
    }
}
