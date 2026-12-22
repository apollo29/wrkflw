<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/**
 * Bereinigt das HTML einer Seitenvorlage (`ui.template`), bevor es ins Formular kommt. Muss
 * Skripte, Ereignis-Attribute, `javascript:`-Adressen, Stile und Formularelemente entfernen,
 * z. B. mit `symfony/html-sanitizer`. Die beiden Listen wirken nicht von selbst: Die Umsetzung muss
 * sie anwenden. Die Werte der Platzhalter sind schon escapt.
 */
interface HtmlSanitizerInterface
{
    /** Elemente, die `<wf-runner>` in einer Seitenvorlage zeigt; so sieht sie überall gleich aus. */
    public const array ALLOWED_ELEMENTS = [
        'a', 'abbr', 'address', 'article', 'aside', 'b', 'bdi', 'bdo', 'blockquote', 'br', 'caption',
        'center', 'cite', 'code', 'col', 'colgroup', 'dd', 'del', 'details', 'dfn', 'div', 'dl', 'dt', 'em',
        'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'ins', 'kbd', 'li',
        'mark', 'ol', 'p', 'pre', 'q', 's', 'samp', 'section', 'small', 'span', 'strike', 'strong', 'sub',
        'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'time', 'tr', 'tt', 'u', 'ul',
        'var',
    ];

    /**
     * Attribute dazu. Kein `class`: Vorlagen sollen die Bedienung nicht nachahmen können. Links
     * bekommen fest `rel="noopener"`, was auch immer in der Vorlage steht.
     */
    public const array ALLOWED_ATTRIBUTES = [
        'href', 'src', 'alt', 'title', 'width', 'height', 'colspan', 'rowspan', 'scope', 'lang', 'dir',
        'start', 'target', 'align', 'valign', 'bgcolor', 'border', 'cellpadding', 'cellspacing',
        'datetime', 'open',
    ];

    public function sanitize(string $html): string;
}
