import type { DefinitionSummary, StructureInput } from './models';

/** Womit neue Durchläufe starten; `null`: ausgeschaltet. Engines vor 4.1 kennen nur die neueste Version. */
export function activeVersionOf(
  d: Pick<DefinitionSummary, 'activeVersion' | 'version' | 'status'>,
): number | null {
  return d.activeVersion === undefined
    ? d.status === 'active'
      ? d.version
      : null
    : d.activeVersion;
}

/** Startkontext der aktiven Version, ohne eine solche der neuesten. */
export function startInputsOf(
  d: Pick<DefinitionSummary, 'activeInputs' | 'structure'> | undefined,
): readonly StructureInput[] | undefined {
  return d?.activeInputs ?? d?.structure?.inputs;
}
