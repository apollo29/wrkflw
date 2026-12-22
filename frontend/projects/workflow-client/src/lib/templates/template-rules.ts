import type { DefinitionVersion } from '../api/models';
import { contextVariables } from '../editor/model/context-vars';
import { fromDefinition } from '../editor/model/definition-mapping';

/** Wie im Backend (`TemplateHandler`). */
export const TEMPLATE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;

/** Platzhalter und Beispielwerte aus den Abläufen, die eine Vorlage verwenden (9.14). */
export interface TemplateSuggestions {
  readonly placeholders: readonly string[];
  readonly samples: Readonly<Record<string, string>>;
}

export function templateSuggestions(
  definitions: readonly Pick<DefinitionVersion, 'id' | 'definition'>[],
): TemplateSuggestions {
  const placeholders = new Set<string>();
  const samples: Record<string, string> = {};
  for (const { id, definition } of definitions) {
    const model = fromDefinition({ ...definition, id });
    contextVariables(model).forEach((v) => placeholders.add(v.name));
    for (const input of model.inputs) {
      if (input.beispiel) {
        samples[input.name] = input.beispiel;
      }
    }
  }
  return { placeholders: [...placeholders], samples };
}
