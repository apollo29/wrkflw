<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use WorkflowEngine\Contracts\ContentCipherInterface;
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
     * @param string               $where      für die Fehlermeldung
     */
    public function json(#[\SensitiveParameter] array $data, array $searchable, string $where): string
    {
        if (self::looksSealed($data[self::KEY] ?? null)) {
            throw ContentCipherException::wouldOverwrite($where);
        }
        $readable = array_intersect_key($data, array_flip($searchable));
        $hidden = array_diff_key($data, $readable);
        if ($this->cipher === null || $hidden === []) {
            return Rows::encode($data);
        }

        return Rows::encode([self::KEY => $this->seal($this->cipher, Rows::encode($hidden), $where)] + $readable);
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
    public function openJson(array $row, string $column, string $where): array
    {
        $data = Rows::stringKeys(Rows::json($row, $column));
        $sealed = $data[self::KEY] ?? null;
        if (!is_string($sealed) || !self::looksSealed($sealed)) {
            return $data;
        }
        unset($data[self::KEY]);
        $hidden = json_decode($this->open($sealed, $where), true);

        return is_array($hidden) ? Rows::stringKeys($hidden) + $data : throw ContentCipherException::unreadable($where);
    }

    /**
     * Wert für eine Textspalte.
     *
     * @param int|null $maxBytes kürzt einen längeren Text, bevor er verschlüsselt wird
     */
    public function text(#[\SensitiveParameter] ?string $text, string $where, ?int $maxBytes = null): ?string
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

        return $this->seal($this->cipher, $text, $where);
    }

    /**
     * Inhalt einer Textspalte.
     *
     * @param array<string, mixed> $row
     *
     * @throws ContentCipherException
     */
    public function openText(array $row, string $column, string $where): ?string
    {
        $text = Rows::nullableText($row, $column);
        if ($text === null) {
            return null;
        }
        if (str_starts_with($text, self::PLAIN)) {
            return substr($text, strlen(self::PLAIN));
        }

        return self::looksSealed($text) ? $this->open($text, $where) : $text;
    }

    private static function looksSealed(mixed $value): bool
    {
        return is_string($value) && str_starts_with($value, self::SEALED);
    }

    private function seal(ContentCipherInterface $cipher, #[\SensitiveParameter] string $plaintext, string $where): string
    {
        try {
            $sealed = $cipher->seal($plaintext);
        } catch (\Throwable $e) {
            throw ContentCipherException::notSealed($where, get_debug_type($e));
        }

        return mb_check_encoding($sealed, 'ASCII')
            ? self::SEALED . self::VERSION . $sealed
            : throw ContentCipherException::notSealed($where, 'das Ergebnis ist kein ASCII-Text');
    }

    private function open(string $sealed, string $where): string
    {
        if ($this->cipher === null) {
            throw ContentCipherException::withoutCipher($where);
        }
        $prefix = self::SEALED . self::VERSION;
        if (!str_starts_with($sealed, $prefix)) {
            throw ContentCipherException::unreadable($where);
        }
        try {
            return $this->cipher->open(substr($sealed, strlen($prefix)));
        } catch (\Throwable $e) {
            throw ContentCipherException::unreadable($where, $e);
        }
    }
}
