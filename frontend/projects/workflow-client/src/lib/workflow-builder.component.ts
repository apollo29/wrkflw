import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { afterEveryRender, Component, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BuilderModel,
  BuilderStep,
  BuilderTransition,
  compileCondition,
  ConditionOp,
  emptyModel,
  emptyStep,
  fromDefinition,
  orderedStepNames,
  PreviewLane,
  previewFlow,
  removeStep as removeStepFromModel,
  toDefinition,
} from './definition-mapping';
import { forkPaths, LANE_H, mergePaths } from './flow-geometry';
import { HtmlEditorComponent } from './html-editor.component';
import {
  ActionCatalogEntry,
  ActionField,
  DataCatalogEntry,
  DefinitionSummary,
  StepType,
  TemplateDetail,
  TemplateSummary,
  UploadHandlerEntry,
  WorkflowLifecycle,
} from './workflow.models';
import { WorkflowService } from './workflow.service';

/** Action-Key hinter dem Builder-Schritt-Typ „Workflow" (verknüpfte Workflows). */
const START_WORKFLOW_ACTION = 'start_workflow';

/** Action-Key hinter dem Builder-Schritt-Typ „Datencheck". */
const CHECK_DATA_ACTION = 'check_data';

/** Action-Key hinter dem Builder-Schritt-Typ „Daten schreiben". */
const WRITE_DATA_ACTION = 'write_data';

/**
 * Ein Eintrag in `values` eines Schreib-Schritts. `wenn` und `sonst` sind
 * optional: ohne sie wird immer geschrieben, mit `wenn` nur dann, und ohne
 * `sonst` bleibt die Spalte im anderen Fall unberührt.
 */
interface WriteValue {
  wert: string;
  wenn?: string;
  sonst?: string;
}

/** Builder-Schritt-Art inkl. der Pseudo-Arten „workflow"/„datacheck"/„datawrite". */
type StepKind = StepType | 'workflow' | 'datacheck' | 'datawrite';

/** Eine Reihe von Schritten, die nacheinander laufen. */
interface FlowChain {
  kind: 'chain';
  steps: string[];
}

/**
 * Eine Verzweigung, fertig zum Zeichnen: die Spuren und die beiden
 * Linien-Buendel als SVG-Pfade.
 *
 * Die Geometrie steht hier und nicht in der Vorlage, weil sie von der Anzahl
 * der Spuren abhaengt: zwei Zweige brauchen andere Kurven als vier. Eine
 * Vorlage kann das nicht ausrechnen, und ein festes Bild je Anzahl waere eine
 * Grenze, die der Editor nicht hat — Uebergaenge sind beliebig viele.
 */
interface FlowFork {
  kind: 'fork';
  from: string;
  lanes: PreviewLane[];
  merge: string | null;
  /** Hoehe des Buendels in px — eine Spur je `LANE_H`. */
  height: number;
  forkPaths: string[];
  mergePaths: string[];
  /**
   * Der Schritt unmittelbar VOR der Verzweigung — null, wenn sie am Anfang
   * steht.
   *
   * GEMELDET: «daten_laden ist der Startschritt, dieser soll auch im Ablauf
   * drin sein.» Er stand in einer eigenen Reihe ueber dem Bild, und davor ein
   * «…», das fuer ihn stehen sollte — zwei Darstellungen desselben Schritts,
   * von denen keine ihn mit der Verzweigung verband. Jetzt steht er IM Bild,
   * und die Reihe darueber gibt ihn dafuer ab.
   */
  prev: string | null;
  /**
   * Die Schritte NACH der Zusammenfuehrung, in derselben Zeile.
   *
   * GEMELDET: «done kommt nach notify_complete als letzter Schritt.» Es stand
   * in einer eigenen Reihe darunter, ohne Pfeil, ohne Verbindung — als haette
   * es mit dem Ablauf darueber nichts zu tun. Laeuft es nach der
   * Zusammenfuehrung einspurig weiter, gehoert das in dieselbe Zeile.
   */
  tail: string[];
  /**
   * Geht es weiter, aber in einem eigenen Bild? Dann ein «…» am Zeilenende.
   *
   * GEMELDET: «am Ende der ersten Zeile fehlt …». Die Zusammenfuehrung der
   * ersten Verzweigung fuehrt direkt in die naechste; ohne Marke endet die
   * Zeile, als waere dort Schluss.
   */
  continues: boolean;
}

type FlowSection = FlowChain | FlowFork;



const OPERATORS: { op: ConditionOp; label: string }[] = [
  { op: '==', label: 'ist' },
  { op: '!=', label: 'ist nicht' },
  { op: '>', label: 'größer als' },
  { op: '<', label: 'kleiner als' },
  { op: '>=', label: 'größer/gleich' },
  { op: '<=', label: 'kleiner/gleich' },
];

const UNITS: { unit: string; label: string; factor: number }[] = [
  { unit: 'minutes', label: 'Minuten', factor: 60 },
  { unit: 'hours', label: 'Stunden', factor: 3600 },
  { unit: 'days', label: 'Tage', factor: 86400 },
];

const TYPE_LABELS: Record<StepType, string> = {
  automatic: 'Automatisch',
  interactive: 'Interaktiv',
  timer: 'Timer',
};

const TYPE_BADGES: Record<StepType, string> = {
  automatic: 'Automatisch · läuft im Hintergrund',
  interactive: 'Interaktiv · wartet auf Eingabe',
  timer: 'Timer · wartet',
};

/** Kurz-Label (Typ-Pille) inkl. der Pseudo-Arten „workflow"/„datacheck"/„datawrite". */
const KIND_LABELS: Record<StepKind, string> = {
  automatic: 'Automatisch',
  interactive: 'Interaktiv',
  timer: 'Timer',
  workflow: 'Workflow',
  datacheck: 'Datencheck',
  datawrite: 'Daten schreiben',
};

/**
 * No-Code-Builder für Workflow-Definitionen: geführte Schrittliste, Konfigurations-
 * formulare, Bedingungs-Assistent und read-only Ablauf-Vorschau. Erzeugt dieselbe
 * Definition-JSON wie der rohe Editor; ein Umschalter zeigt/bearbeitet JSON.
 *
 * Theming über CSS-Variablen (Defaults ergeben ein neutrales, helles Design):
 *   --wfb-primary, --wfb-border, --wfb-bg, --wfb-bg-soft, --wfb-text,
 *   --wfb-text-muted, --wfb-radius
 */
@Component({
  selector: 'wf-builder',
  standalone: true,
  imports: [FormsModule, HtmlEditorComponent, NgTemplateOutlet],
  templateUrl: './workflow-builder.component.html',
  styleUrls: ['./workflow-theme.css', './workflow-builder.component.css'],
})
export class WorkflowBuilderComponent implements OnInit {
  private readonly service = inject(WorkflowService);
  private readonly typePicker = viewChild<ElementRef<HTMLElement>>('typePicker');
  private readonly flowEl = viewChild<ElementRef<HTMLElement>>('flowEl');

  /**
   * Wo eine Reihe der Ablauf-Vorschau umbricht — `"<abschnitt>:<index>"` je
   * Plaettchen, das in einer neuen Zeile anfaengt.
   *
   * Reicht die Breite nicht, laeuft die Reihe weiter unten weiter. Ohne
   * Markierung ist dann nicht zu sehen, ob die naechste Zeile dieselbe Kette
   * fortsetzt oder etwas Neues ist — deshalb steht am Zeilenende ein «…» und
   * am Anfang der naechsten Zeile wieder eines, dort anstelle des Pfeils.
   *
   * GEMESSEN UND NICHT GERECHNET: wo der Umbruch faellt, haengt an der
   * Schriftbreite, der Fenstergroesse und den Namen der Schritte. Das weiss
   * nur der Browser, und er sagt es ueber `offsetTop`.
   */
  private readonly breaks = signal<ReadonlySet<string>>(new Set());

  readonly definitions = signal<DefinitionSummary[]>([]);
  readonly actions = signal<ActionCatalogEntry[]>([]);
  readonly uploadHandlers = signal<UploadHandlerEntry[]>([]);
  /** Das Archiv startet zugeklappt — es ist der Ablageort, nicht der Arbeitsplatz. */
  readonly archivOffen = signal(false);
  readonly templates = signal<TemplateSummary[]>([]);
  readonly dataEntities = signal<DataCatalogEntry[]>([]);
  /** Beschreibbare Entitäten — eine eigene, engere Liste (siehe Service). */
  readonly writeEntities = signal<DataCatalogEntry[]>([]);
  readonly model = signal<BuilderModel>(emptyModel());
  /**
   * Version der geladenen Definition — `null`, solange nichts geladen oder
   * gespeichert wurde.
   *
   * Sie steht bewusst NICHT im BuilderModel: das Modell ist der Entwurf, den
   * man bearbeitet, und die Version gehoert nicht dazu — sie entsteht erst
   * beim Speichern. Ein `version`-Feld im Modell laedt dazu ein, die alte
   * Nummer mitzuschicken, und der Server vergibt sie ohnehin selbst.
   */
  readonly loadedVersion = signal<number | null>(null);
  readonly selected = signal<number>(-1);
  readonly status = signal<WorkflowLifecycle>('active');
  readonly viewMode = signal<'visual' | 'json'>('visual');
  readonly jsonText = signal<string>('');
  readonly busy = signal<boolean>(false);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly operators = OPERATORS;
  readonly units = UNITS;

  constructor() {
    // Nach dem Rendern nachmessen: eine andere Fensterbreite, ein laengerer
    // Schrittname oder ein Schritt mehr aendern die Umbrueche. Die Zuweisung
    // passiert nur, wenn sich wirklich etwas geaendert hat — sonst stiesse
    // jedes Messen das naechste Rendern an.
    afterEveryRender(() => this.messeUmbrueche());
  }

  /** Bricht das Plaettchen `index` in Abschnitt `abschnitt` eine neue Zeile an? */
  bricht(abschnitt: number, index: number): boolean {
    return this.breaks().has(`${abschnitt}:${index}`);
  }

  private messeUmbrueche(): void {
    const wurzel = this.flowEl()?.nativeElement;
    if (!wurzel) {
      return;
    }

    const neu = new Set<string>();
    for (const reihe of Array.from(wurzel.querySelectorAll<HTMLElement>('.wfb__flow-row'))) {
      const abschnitt = reihe.dataset['row'] ?? '';
      const teile = Array.from(reihe.querySelectorAll<HTMLElement>('.wfb__flow-item'));
      teile.forEach((teil, i) => {
        // 5px Spielraum: Plaettchen derselben Zeile koennen sich um eine
        // Haaresbreite unterscheiden, eine neue Zeile liegt viel tiefer.
        if (i > 0 && teil.offsetTop > teile[i - 1].offsetTop + 5) {
          neu.add(`${abschnitt}:${i}`);
        }
      });
    }

    const alt = this.breaks();
    if (alt.size === neu.size && Array.from(neu).every((k) => alt.has(k))) {
      return;
    }
    this.breaks.set(neu);
  }

  /**
   * Der Ablauf als Abschnitte fuer die Vorschau: Reihen von Schritten, und
   * Verzweigungen als eigenes Bild.
   *
   * Aufeinanderfolgende Einzelschritte werden hier zu einer Reihe gebuendelt.
   * Das koennte auch die Vorlage, aber nur mit einem Blick auf den naechsten
   * Eintrag — und `@for` hat keinen. Die Zusammenfassung gehoert dorthin, wo
   * sich das in einem Satz sagen laesst.
   */
  flow(): FlowSection[] {
    const out: FlowSection[] = [];

    for (const node of previewFlow(this.model())) {
      if (node.kind === 'step') {
        const letzte = out[out.length - 1];
        if (letzte?.kind === 'chain') {
          letzte.steps.push(node.name);
        } else {
          out.push({ kind: 'chain', steps: [node.name] });
        }
        continue;
      }

      // Der letzte Schritt der Reihe davor wandert in das Bild der
      // Verzweigung — dort sagt er etwas (hier kommt der Ablauf her), in der
      // Reihe darueber stuende er nur herum. Bleibt die Reihe leer, faellt sie
      // weg, statt als leerer Kasten stehenzubleiben.
      const davor = out[out.length - 1];
      let prev: string | null = null;
      if (davor?.kind === 'chain') {
        prev = davor.steps.pop() ?? null;
        if (davor.steps.length === 0) {
          out.pop();
        }
      }

      const n = node.lanes.length;
      out.push({
        kind: 'fork',
        from: node.from,
        lanes: node.lanes,
        merge: node.merge,
        height: n * LANE_H,
        forkPaths: forkPaths(n),
        mergePaths: mergePaths(n),
        prev,
        tail: [],
        continues: false,
      });
    }

    this.haengeFortsetzungAn(out);

    return out;
  }

  /**
   * Was nach einer Zusammenfuehrung kommt, gehoert an sie.
   *
   * Laeuft es einspurig weiter, wandern die Schritte in dieselbe Zeile (`tail`)
   * und die eigene Reihe faellt weg. Verzweigt es gleich wieder, bleibt das ein
   * eigenes Bild — dann steht am Zeilenende ein «…», damit die Zeile nicht
   * aussieht, als waere dort Schluss.
   */
  private haengeFortsetzungAn(sections: FlowSection[]): void {
    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i];
      if (sec.kind !== 'fork' || sec.merge === null) {
        continue;
      }

      const naechste = sections[i + 1];
      if (!naechste) {
        continue;
      }
      if (naechste.kind === 'fork') {
        sec.continues = true;
        continue;
      }

      sec.tail = naechste.steps;
      sections.splice(i + 1, 1);
      // Nach dem Anhaengen kann DAHINTER wieder eine Verzweigung stehen.
      if (sections[i + 1]?.kind === 'fork') {
        sec.continues = true;
      }
    }
  }

  /**
   * Schritte in Ablauf-Reihenfolge (BFS ab Start-Schritt, wie die Vorschau) —
   * nicht erreichbare Schritte folgen am Ende in Original-Reihenfolge.
   * Liefert Paare mit dem Original-Index, damit Auswahl/Löschen weiter über
   * den model().steps-Index laufen.
   */
  orderedSteps(): { step: BuilderStep; index: number }[] {
    const model = this.model();
    const byName = new Map<string, { step: BuilderStep; index: number }>();
    model.steps.forEach((step, index) => {
      if (!byName.has(step.name)) {
        byName.set(step.name, { step, index });
      }
    });

    const out: { step: BuilderStep; index: number }[] = [];
    const seen = new Set<number>();
    for (const name of orderedStepNames(model)) {
      const entry = byName.get(name);
      if (entry && !seen.has(entry.index)) {
        out.push(entry);
        seen.add(entry.index);
      }
    }
    model.steps.forEach((step, index) => {
      if (!seen.has(index)) {
        out.push({ step, index });
      }
    });
    return out;
  }

  /**
   * Auswahl ueber den Namen — die Vorschau kennt Namen, die Auswahl einen
   * Index in `model().steps`.
   *
   * Dass ein Plaettchen anklickbar ist wie der Eintrag in der Liste links, ist
   * der Punkt der Vorschau: in einer Verzweigung steht ein Schritt, den man in
   * der Liste erst suchen muesste.
   */
  selectByName(name: string): void {
    const i = this.model().steps.findIndex((s) => s.name === name);
    if (i >= 0) {
      this.selected.set(i);
    }
  }

  selectedStep(): BuilderStep | null {
    const steps = this.model().steps;
    const i = this.selected();
    return i >= 0 && i < steps.length ? steps[i] : null;
  }

  stepByName(name: string): BuilderStep | null {
    return this.model().steps.find((s) => s.name === name) ?? null;
  }

  typeLabel(type: StepType): string {
    return TYPE_LABELS[type];
  }

  typeBadge(type: StepType): string {
    return TYPE_BADGES[type];
  }

  /** Kurz-Label (Typ-Pille) inkl. der Pseudo-Arten „workflow"/„datacheck". */
  kindLabel(step: BuilderStep): string {
    return KIND_LABELS[this.stepKind(step)];
  }

  /** Badge-Text inkl. der Pseudo-Arten „workflow"/„datacheck". */
  badgeText(step: BuilderStep): string {
    const kind = this.stepKind(step);
    if (kind === 'workflow') {
      return 'Workflow · stößt einen anderen Workflow an';
    }
    if (kind === 'datacheck') {
      return 'Datencheck · liest einen Wert aus einer Tabelle';
    }
    if (kind === 'datawrite') {
      return 'Daten schreiben · ändert Werte in einer Tabelle';
    }
    return this.typeBadge(step.type);
  }

  /** Kompilierter when-Ausdruck für die Vorschau-Zeile unter dem Assistenten. */
  compiledCondition(t: BuilderTransition): string {
    return t.mode === 'assistant' ? compileCondition(t.condition) : t.raw;
  }

  /** "Sonst"-Übergang: Assistent-Modus ohne Feld (== immer wahr). */
  isElse(t: BuilderTransition): boolean {
    return t.mode === 'assistant' && t.condition.field.trim() === '';
  }

  scrollToTypePicker(): void {
    this.typePicker()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  ngOnInit(): void {
    this.reloadDefinitions();
    this.service.listActions().subscribe({
      next: (res) => this.actions.set(res.actions),
      error: (err: unknown) => this.error.set(this.apiError(err)),
    });
    // Ein Fehlschlag bleibt hier still: Datei-Felder sind ein Sonderfall, und
    // eine rote Meldung über dem ganzen Editor wäre eine Überreaktion für
    // eine Auswahlliste, die die meisten Schritte gar nicht brauchen. Die
    // Liste bleibt dann leer, und das Feld sagt selbst, dass ohne Prüfung
    // nichts angenommen wird.
    this.service.listUploadHandlers().subscribe({
      next: (res) => this.uploadHandlers.set(res.handlers),
      error: () => this.uploadHandlers.set([]),
    });
    this.service.listTemplates().subscribe({
      next: (res) => this.templates.set(res.templates),
      error: (err: unknown) => this.error.set(this.apiError(err)),
    });
    this.service.dataCatalog().subscribe({
      next: (res) => this.dataEntities.set(res.entities),
      error: (err: unknown) => this.error.set(this.apiError(err)),
    });
    // Still wie die Datei-Prüfungen: eine Host-App ohne Schreib-Port hat den
    // Schritt gar nicht. Eine rote Meldung über dem ganzen Editor wäre dort
    // eine Fehlmeldung — die Liste bleibt leer, und das Feld sagt es selbst.
    this.service.writableDataCatalog().subscribe({
      next: (res) => this.writeEntities.set(res.entities),
      error: () => this.writeEntities.set([]),
    });
  }

  /**
   * Die Liste «Vorhandene laden», ohne das Archiv.
   *
   * Enthalten ist von jeder id die neueste Version — plus jede aeltere, an der
   * noch ein Durchlauf laeuft. Letztere gehoert nicht ins Archiv: sie ist in
   * Gebrauch, auch wenn sie nicht mehr die aktuelle ist.
   */
  aktuelleDefinitionen(): DefinitionSummary[] {
    const neueste = this.neuesteVersionen();

    return this.definitions().filter(
      (d) => d.version === neueste.get(d.id) || d.runningInstances > 0,
    );
  }

  /**
   * Das Archiv: alte Versionen, an denen nichts mehr laeuft.
   *
   * Der Editor sammelte mit jeder Aenderung eine weitere Zeile an; nach einem
   * halben Jahr stand dort ein Dutzend Eintraege zu einem einzigen Ablauf und
   * der aktuelle ging darin unter. Neueste zuerst — wer hier sucht, sucht
   * meistens das zuletzt Ersetzte.
   */
  archivierteDefinitionen(): DefinitionSummary[] {
    const neueste = this.neuesteVersionen();

    return this.definitions()
      .filter((d) => d.version !== neueste.get(d.id) && d.runningInstances === 0)
      .sort((a, b) => (a.id === b.id ? b.version - a.version : a.id.localeCompare(b.id)));
  }

  /**
   * Warum eine archivierte Version NICHT geloescht werden kann — leer, wenn
   * sie es kann.
   *
   * Abgeschlossene Durchlaeufe halten sie fest: ihre Schritte stehen in dieser
   * Definition, und ohne sie waere ihr Verlauf nicht mehr lesbar.
   */
  loeschsperre(def: DefinitionSummary): string {
    if (def.instances === 0) {
      return '';
    }

    return def.instances === 1
      ? 'Ein abgeschlossener Durchlauf verweist noch darauf.'
      : `${def.instances} abgeschlossene Durchläufe verweisen noch darauf.`;
  }

  toggleArchiv(): void {
    this.archivOffen.update((offen) => !offen);
  }

  deleteVersion(def: DefinitionSummary): void {
    if (this.loeschsperre(def) !== '' || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.resetMessages();
    this.service.deleteDefinitionVersion(def.id, def.version).subscribe({
      next: () => {
        this.busy.set(false);
        this.message.set(`${def.id} v${def.version} entfernt.`);
        this.reloadDefinitions();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.apiError(err));
        // Neu laden, statt die Zeile stehen zu lassen: die Absage kommt
        // meistens daher, dass sich inzwischen etwas geaendert hat.
        this.reloadDefinitions();
      },
    });
  }

  /** Je id die hoechste vorhandene Versionsnummer. */
  private neuesteVersionen(): Map<string, number> {
    const out = new Map<string, number>();
    for (const d of this.definitions()) {
      out.set(d.id, Math.max(out.get(d.id) ?? 0, d.version));
    }

    return out;
  }

  reloadDefinitions(): void {
    this.service.listDefinitions().subscribe({
      next: (res) => this.definitions.set(res.definitions),
      error: (err: unknown) => this.error.set(this.apiError(err)),
    });
  }

  newDefinition(): void {
    this.model.set(emptyModel());
    // Sonst truege der leere Entwurf die Version der zuletzt geoeffneten
    // Definition — und die Kopfleiste behauptete etwas, das es nicht gibt.
    this.loadedVersion.set(null);
    this.selected.set(-1);
    this.status.set('active');
    this.viewMode.set('visual');
    this.resetMessages();
  }

  loadDefinition(id: string): void {
    this.resetMessages();
    // Status der aktuellen Version aus der Liste übernehmen.
    const current = this.definitions().find((d) => d.id === id && d.active);
    this.status.set(current?.status ?? 'active');
    this.service.getDefinition(id).subscribe({
      next: (res) => {
        this.model.set(fromDefinition(res.definition));
        const v = res.definition['version'];
        this.loadedVersion.set(typeof v === 'number' ? v : null);
        this.selected.set(this.model().steps.length > 0 ? 0 : -1);
        this.viewMode.set('visual');
      },
      error: (err: unknown) => this.error.set(this.apiError(err)),
    });
  }

  // -- Schritte -----------------------------------------------------------

  addStep(type: StepType): void {
    const model = this.model();
    const name = this.uniqueStepName();
    const steps = [...model.steps, emptyStep(name, type)];
    const startStep = model.startStep === '' ? name : model.startStep;
    this.model.set({ ...model, steps, startStep });
    this.selected.set(steps.length - 1);
  }

  removeStep(index: number): void {
    // Die Kette schliesst `removeStep` aus definition-mapping — nur das
    // Element aus der Liste zu nehmen liess die Reihenfolge im Editor
    // durcheinander aussehen, weil die Uebergaenge auf den geloeschten Namen
    // zeigen blieben. Dort steht auch, warum das so und nicht anders geht.
    const model = removeStepFromModel(this.model(), index);
    this.model.set(model);
    this.selected.set(Math.min(index, model.steps.length - 1));
  }

  private uniqueStepName(): string {
    const existing = new Set(this.model().steps.map((s) => s.name));
    let n = existing.size + 1;
    let name = `schritt_${n}`;
    while (existing.has(name)) {
      n += 1;
      name = `schritt_${n}`;
    }
    return name;
  }

  stepNames(): string[] {
    return this.model().steps.map((s) => s.name);
  }

  /**
   * Alle Kontext-Variablen, die in diesem Ablauf entstehen — die Liste, aus der
   * sich `{{platzhalter}}` bedienen können.
   *
   * Sie sammelte lange NUR die Eingabefelder. Damit fehlten genau die
   * Schlüssel, die man am häufigsten braucht: der deklarierte Startkontext
   * (`trainer_id`, `name`, `mail` …) und die Ergebnisse eines Datenchecks.
   * Wer sie benutzen wollte, musste sie auswendig kennen — und ein Tippfehler
   * fiel erst auf, wenn eine Mail an eine leere Adresse ging.
   *
   * Anzeigefelder zählen NICHT mit: die zeigen einen Wert, sie erzeugen keinen.
   * Stünden sie hier, bestätigte sich eine Definition selbst.
   */
  kontextVariablen(): { name: string; herkunft: string }[] {
    const out = new Map<string, string>();

    for (const input of this.model().inputs) {
      if (input.name) {
        out.set(input.name, 'Startkontext');
      }
    }

    for (const step of this.model().steps) {
      if (this.isDataCheckStep(step)) {
        const as = this.configValue(step, 'as') || 'checkedValue';
        out.set(as, `Datencheck «${step.name}»`);
        out.set(`${as}Found`, `Datencheck «${step.name}»`);
        for (const spalte of this.configList(step, 'fields')) {
          out.set(`${as}_${spalte}`, `Datencheck «${step.name}»`);
        }
      }
      if (this.isDataWriteStep(step)) {
        const as = this.configValue(step, 'as') || 'written';
        out.set(as, `Schreib-Schritt «${step.name}»`);
        out.set(`${as}Count`, `Schreib-Schritt «${step.name}»`);
      }
      if (this.isWorkflowStep(step)) {
        out.set('startedWorkflow', `Workflow-Schritt «${step.name}»`);
        out.set('subWorkflow', `Workflow-Schritt «${step.name}»`);
      }
      for (const field of step.fields) {
        if (field.name && field.type !== 'display') {
          out.set(field.name, `Eingabe in «${step.name}»`);
        }
      }
    }

    return [...out.entries()].map(([name, herkunft]) => ({ name, herkunft }));
  }

  /** Nur die Namen — für die Vorschlagslisten und den HTML-Editor. */
  fieldSuggestions(): string[] {
    return this.kontextVariablen().map((v) => v.name);
  }

  bump(): void {
    this.model.set({ ...this.model() });
  }

  // -- Felder (interaktiv) ------------------------------------------------

  // -- Startkontext ------------------------------------------------------

  addInput(): void {
    const model = this.model();
    this.model.set({
      ...model,
      inputs: [...model.inputs, { name: '', label: '', required: true, beispiel: '' }],
    });
  }

  removeInput(index: number): void {
    const model = this.model();
    this.model.set({ ...model, inputs: model.inputs.filter((_, i) => i !== index) });
  }

  addField(step: BuilderStep): void {
    step.fields.push({ name: 'feld', label: 'Feld', type: 'text' });
    this.bump();
  }

  removeField(step: BuilderStep, index: number): void {
    step.fields.splice(index, 1);
    this.bump();
  }

  // -- Action-Config (automatisch) ---------------------------------------

  setType(step: BuilderStep, value: string): void {
    step.type = value as StepType;
    this.bump();
  }

  setAction(step: BuilderStep, value: string): void {
    step.action = value === '' ? null : value;
    this.bump();
  }

  setOp(t: BuilderTransition, value: string): void {
    t.condition.op = value as ConditionOp;
  }

  /**
   * `ui.public` als drei Auswahlmöglichkeiten statt als Häkchen: der
   * Vorgabefall ist NICHT «aus», sondern «die Regel der Anwendung gilt». Ein
   * Häkchen kann diesen Unterschied nicht zeigen — und genau er entscheidet,
   * ob beim Speichern ein Feld in der Definition landet.
   */
  publicChoice(step: BuilderStep): 'default' | 'show' | 'hide' {
    if (step.publicVisible === null) {
      return 'default';
    }

    return step.publicVisible ? 'show' : 'hide';
  }

  setPublicChoice(step: BuilderStep, value: string): void {
    step.publicVisible = value === 'show' ? true : value === 'hide' ? false : null;
    this.bump();
  }

  /** Der erklärende Satz zur gewählten Prüfung, falls es einen gibt. */
  handlerBeschreibung(key: string | undefined): string {
    return this.uploadHandlers().find((h) => h.key === key)?.description ?? '';
  }

  setFieldType(field: { type: string }, value: string): void {
    field.type = value;
  }

  actionSchema(step: BuilderStep): ActionField[] {
    return this.actions().find((a) => a.key === step.action)?.config ?? [];
  }

  /**
   * Bei gewählter Vorlage (templateId gesetzt) sind die Inline-Felder Betreff/Inhalt
   * überflüssig — die Vorlage liefert beide. Sie werden dann ausgeblendet.
   */
  isFieldHiddenByTemplate(step: BuilderStep, field: ActionField): boolean {
    return (
      (field.name === 'subject' || field.name === 'body') &&
      this.configValue(step, 'templateId') !== ''
    );
  }

  configValue(step: BuilderStep, name: string): string {
    const value = step.config[name];
    return value === undefined || value === null ? '' : String(value);
  }

  setConfig(step: BuilderStep, name: string, value: string): void {
    step.config[name] = value;
  }

  configBool(step: BuilderStep, name: string): boolean {
    return step.config[name] === true;
  }

  setConfigBool(step: BuilderStep, name: string, value: boolean): void {
    step.config[name] = value;
  }

  // -- Template-Filter nach Typ ------------------------------------------

  /** E-Mail-Vorlagen (für den 'template-ref'-Feldtyp der send_email-Action). */
  emailTemplates(): TemplateSummary[] {
    return this.templates().filter((t) => t.type === 'email');
  }

  /** Seiten-Vorlagen (für die 'Seitenvorlage' interaktiver Schritte). */
  pageTemplates(): TemplateSummary[] {
    return this.templates().filter((t) => t.type === 'page');
  }

  // -- Workflow-Schritt (Builder-Zucker über automatic + start_workflow) --

  /** Ist der Schritt ein „Workflow"-Schritt (verknüpft einen anderen Workflow)? */
  isWorkflowStep(step: BuilderStep): boolean {
    return step.type === 'automatic' && step.action === START_WORKFLOW_ACTION;
  }

  /** Ist der Schritt ein „Datencheck"-Schritt (liest einen Wert aus einer Tabelle)? */
  isDataCheckStep(step: BuilderStep): boolean {
    return step.type === 'automatic' && step.action === CHECK_DATA_ACTION;
  }

  /** Ist der Schritt ein „Daten schreiben"-Schritt (ändert Werte in einer Tabelle)? */
  isDataWriteStep(step: BuilderStep): boolean {
    return step.type === 'automatic' && step.action === WRITE_DATA_ACTION;
  }

  /** Anzeige-Art des Schritts inkl. der Pseudo-Arten „workflow"/„datacheck". */
  stepKind(step: BuilderStep): StepKind {
    if (this.isWorkflowStep(step)) {
      return 'workflow';
    }
    if (this.isDataCheckStep(step)) {
      return 'datacheck';
    }
    if (this.isDataWriteStep(step)) {
      return 'datawrite';
    }
    return step.type;
  }

  /** Icon-Symbol-Referenz für eine Schritt-Art. */
  kindIcon(kind: StepKind): string {
    switch (kind) {
      case 'interactive':
        return '#wfb-i-inter';
      case 'timer':
        return '#wfb-i-timer';
      case 'workflow':
        return '#wfb-i-flow';
      case 'datacheck':
        return '#wfb-i-db';
      case 'datawrite':
        return '#wfb-i-dbwrite';
      default:
        return '#wfb-i-auto';
    }
  }

  /** Felder der im Datencheck gewählten Entity (für den 'field-ref'-Feldtyp). */
  entityFields(step: BuilderStep): string[] {
    const entity = this.configValue(step, 'entity');
    return this.dataEntities().find((e) => e.entity === entity)?.fields ?? [];
  }

  /**
   * Die BESCHREIBBAREN Felder der im Schreib-Schritt gewählten Entity (für
   * 'field-value-map'). Aus dem Schreib-Katalog, nicht aus dem Lese-Katalog:
   * eine Spalte, die hier zur Auswahl steht, wird auch geschrieben.
   */
  writeEntityFields(step: BuilderStep): string[] {
    const entity = this.configValue(step, 'entity');
    return this.writeEntities().find((e) => e.entity === entity)?.fields ?? [];
  }

  /**
   * Der Wert eines Konfigurationsfeldes vom Typ `field-ref-list` — die Liste
   * der zusätzlich zu lesenden Spalten (`check_data`, `fields`).
   *
   * Robust gegen alles, was nicht danach aussieht: die Definition ist im
   * Editor bearbeitbar und kann aus einer älteren Version einen einzelnen
   * String tragen.
   */
  configList(step: BuilderStep, name: string): string[] {
    const value = step.config[name];
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  }

  isInConfigList(step: BuilderStep, name: string, spalte: string): boolean {
    return this.configList(step, name).includes(spalte);
  }

  /**
   * Eine Spalte an- oder abwählen.
   *
   * Die Auswahl folgt der Reihenfolge der Tabelle, nicht der des Anklickens —
   * sonst sähe dieselbe Auswahl je nach Bedienung anders aus und erzeugte
   * einen Diff, der nichts bedeutet.
   */
  toggleConfigList(step: BuilderStep, name: string, spalte: string, an: boolean): void {
    const gewaehlt = new Set(this.configList(step, name));
    if (an) {
      gewaehlt.add(spalte);
    } else {
      gewaehlt.delete(spalte);
    }
    const geordnet = this.entityFields(step).filter((f) => gewaehlt.has(f));
    if (geordnet.length > 0) {
      step.config[name] = geordnet;
    } else {
      // Ein leeres Feld gehört nicht in die Definition — es sähe aus wie eine
      // Einstellung, wäre aber keine.
      delete step.config[name];
    }
    this.bump();
  }

  // -- 'field-value-map': Spalte => Wert (Schreib-Schritt, `values`) --------

  /**
   * Der Wert eines Konfigurationsfeldes vom Typ `field-value-map` — welche
   * Spalte mit welchem Wert geschrieben wird.
   *
   * Robust gegen alles, was nicht danach aussieht: die Definition ist im
   * Editor bearbeitbar, und aus einer früheren Version kann an dieser Stelle
   * etwas anderes stehen.
   */
  configMap(step: BuilderStep, name: string): Record<string, WriteValue> {
    const value = step.config[name];
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return {};
    }
    const out: Record<string, WriteValue> = {};
    for (const [spalte, wert] of Object.entries(value as Record<string, unknown>)) {
      if (typeof wert === 'string' || typeof wert === 'number' || typeof wert === 'boolean') {
        out[spalte] = { wert: String(wert) };
        continue;
      }
      // Die bedingte Form {wert, wenn, sonst}. Nur die drei Schlüssel, und nur
      // als Text — was eine Definition sonst dort stehen hat, gehört nicht in
      // die Eingabefelder.
      if (typeof wert === 'object' && wert !== null && !Array.isArray(wert)) {
        const o = wert as Record<string, unknown>;
        const eintrag: WriteValue = { wert: typeof o['wert'] === 'string' ? o['wert'] : '' };
        if (typeof o['wenn'] === 'string') {
          eintrag.wenn = o['wenn'];
        }
        if (typeof o['sonst'] === 'string') {
          eintrag.sonst = o['sonst'];
        }
        out[spalte] = eintrag;
      }
    }
    return out;
  }

  isInConfigMap(step: BuilderStep, name: string, spalte: string): boolean {
    return spalte in this.configMap(step, name);
  }

  /** Ein Teil eines Eintrags — `wert`, `wenn` oder `sonst`. */
  configMapTeil(step: BuilderStep, name: string, spalte: string, teil: keyof WriteValue): string {
    return this.configMap(step, name)[spalte]?.[teil] ?? '';
  }

  /** Hat die Spalte eine Bedingung? Steuert, ob die zweite Zeile erscheint. */
  hatBedingung(step: BuilderStep, name: string, spalte: string): boolean {
    const e = this.configMap(step, name)[spalte];
    return e !== undefined && (e.wenn !== undefined || e.sonst !== undefined);
  }

  /** Bedingung an- oder abschalten. Abschalten wirft `wenn` und `sonst` weg. */
  toggleBedingung(step: BuilderStep, name: string, spalte: string, an: boolean): void {
    const vorher = this.configMap(step, name);
    const eintrag = vorher[spalte];
    if (!eintrag) {
      return;
    }
    if (an) {
      eintrag.wenn = eintrag.wenn ?? '';
    } else {
      delete eintrag.wenn;
      delete eintrag.sonst;
    }
    this.schreibeMap(step, name, vorher);
  }

  configMapValue(step: BuilderStep, name: string, spalte: string): string {
    return this.configMapTeil(step, name, spalte, 'wert');
  }

  /**
   * Eine Spalte zum Schreiben an- oder abwählen.
   *
   * Wie bei `field-ref-list` folgt die Reihenfolge der Tabelle und nicht der
   * des Anklickens — sonst erzeugte dieselbe Auswahl je nach Bedienung einen
   * Diff, der nichts bedeutet.
   */
  toggleConfigMap(step: BuilderStep, name: string, spalte: string, an: boolean): void {
    const vorher = this.configMap(step, name);
    if (an) {
      // Neu angehakt heisst: noch kein Wert. Ein vorhandener bleibt stehen,
      // damit ein versehentliches Abwählen nicht das Eingetippte wegwirft.
      vorher[spalte] = vorher[spalte] ?? { wert: '' };
    } else {
      delete vorher[spalte];
    }
    this.schreibeMap(step, name, vorher);
  }

  setConfigMapTeil(
    step: BuilderStep,
    name: string,
    spalte: string,
    teil: keyof WriteValue,
    wert: string,
  ): void {
    const vorher = this.configMap(step, name);
    const eintrag = vorher[spalte];
    if (!eintrag) {
      return;
    }
    eintrag[teil] = wert;
    this.schreibeMap(step, name, vorher);
  }

  setConfigMapValue(step: BuilderStep, name: string, spalte: string, wert: string): void {
    this.setConfigMapTeil(step, name, spalte, 'wert', wert);
  }

  private schreibeMap(step: BuilderStep, name: string, werte: Record<string, WriteValue>): void {
    // Nur Spalten, die der Schreib-Katalog nennt. Eine Spalte, die in einer
    // älteren Definition steht und inzwischen nicht mehr freigegeben ist, fällt
    // damit beim nächsten Bearbeiten heraus — sie würde ohnehin nicht
    // geschrieben, und so sagt die Definition dasselbe wie der Server.
    const geordnet: Record<string, string | WriteValue> = {};
    for (const spalte of this.writeEntityFields(step)) {
      if (!(spalte in werte)) {
        continue;
      }
      const e = werte[spalte];
      // Ohne Bedingung bleibt die kurze Form: `{"spalte": "wert"}`. Die lange
      // nur dort zu schreiben, wo sie etwas bedeutet, hält die Definition
      // lesbar — und einen Diff klein.
      geordnet[spalte] =
        e.wenn === undefined && e.sonst === undefined ? e.wert : { ...e };
    }
    if (Object.keys(geordnet).length > 0) {
      step.config[name] = geordnet;
    } else {
      // Ein leeres Feld gehört nicht in die Definition — es sähe aus wie eine
      // Einstellung, wäre aber keine.
      delete step.config[name];
    }
    this.bump();
  }

  stepIcon(step: BuilderStep): string {
    return this.kindIcon(this.stepKind(step));
  }

  /** Setzt die Schritt-Art aus dem Typ-Dropdown (inkl. „workflow"/„datacheck"). */
  setKind(step: BuilderStep, kind: string): void {
    if (kind === 'workflow') {
      step.type = 'automatic';
      step.action = START_WORKFLOW_ACTION;
    } else if (kind === 'datacheck') {
      step.type = 'automatic';
      step.action = CHECK_DATA_ACTION;
    } else if (kind === 'datawrite') {
      step.type = 'automatic';
      step.action = WRITE_DATA_ACTION;
    } else {
      if (
        step.action === START_WORKFLOW_ACTION ||
        step.action === CHECK_DATA_ACTION ||
        step.action === WRITE_DATA_ACTION
      ) {
        step.action = null;
      }
      step.type = kind as StepType;
    }
    this.bump();
  }

  /** Fügt einen „Workflow"-Schritt hinzu (automatic + start_workflow). */
  addWorkflowStep(): void {
    this.addActionStep(START_WORKFLOW_ACTION);
  }

  /** Fügt einen „Datencheck"-Schritt hinzu (automatic + check_data). */
  addDataCheckStep(): void {
    this.addActionStep(CHECK_DATA_ACTION);
  }

  /** Fügt einen „Daten schreiben"-Schritt hinzu (automatic + write_data). */
  addDataWriteStep(): void {
    this.addActionStep(WRITE_DATA_ACTION);
  }

  private addActionStep(action: string): void {
    this.addStep('automatic');
    const step = this.selectedStep();
    if (step) {
      step.action = action;
      this.bump();
    }
  }

  /**
   * Auswahlbare Ziel-Workflows (fuer den 'workflow-ref'-Feldtyp): je Definition-ID
   * ein Eintrag (aktiver/neuester Name), nach Name sortiert.
   */
  workflowOptions(): { id: string; name: string }[] {
    const byId = new Map<string, string>();
    for (const d of this.definitions()) {
      if (!byId.has(d.id) || d.active) {
        byId.set(d.id, d.name || d.id);
      }
    }
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // -- Template-Vorschau (template-ref) -----------------------------------

  private readonly templateDetails = signal<Record<string, TemplateDetail>>({});
  private readonly loadingTemplates = new Set<string>();

  /**
   * Liefert das vollständige Template zur ID (Betreff + Body) für die Inline-Vorschau.
   * Lädt es einmalig nach und cached es; bis dahin `null`.
   */
  templatePreview(id: string): TemplateDetail | null {
    if (!id) {
      return null;
    }
    const cached = this.templateDetails()[id];
    if (cached) {
      return cached;
    }
    if (!this.loadingTemplates.has(id)) {
      this.loadingTemplates.add(id);
      this.service.getTemplate(id).subscribe({
        next: (t) => this.templateDetails.update((m) => ({ ...m, [id]: t })),
        error: () => this.loadingTemplates.delete(id),
      });
    }
    return null;
  }

  // -- Timer --------------------------------------------------------------

  timerValue(step: BuilderStep): number {
    const seconds = step.delaySeconds ?? 0;
    for (const u of [...UNITS].reverse()) {
      if (seconds % u.factor === 0 && seconds >= u.factor) {
        return seconds / u.factor;
      }
    }
    return seconds;
  }

  timerUnit(step: BuilderStep): string {
    const seconds = step.delaySeconds ?? 0;
    for (const u of [...UNITS].reverse()) {
      if (seconds % u.factor === 0 && seconds >= u.factor) {
        return u.unit;
      }
    }
    return 'minutes';
  }

  setTimer(step: BuilderStep, value: number, unit: string): void {
    const factor = UNITS.find((u) => u.unit === unit)?.factor ?? 60;
    step.delaySeconds = Math.max(0, Math.round(value)) * factor;
    this.bump();
  }

  // -- Übergänge ----------------------------------------------------------

  addTransition(step: BuilderStep): void {
    const t: BuilderTransition = {
      to: '',
      event: step.type === 'interactive' ? 'submit' : null,
      mode: 'assistant',
      condition: { field: '', op: '==', value: '' },
      raw: 'true',
      label: '',
    };
    step.transitions.push(t);
    this.bump();
  }

  removeTransition(step: BuilderStep, index: number): void {
    step.transitions.splice(index, 1);
    this.bump();
  }

  toggleConditionMode(t: BuilderTransition): void {
    t.mode = t.mode === 'assistant' ? 'raw' : 'assistant';
    this.bump();
  }

  // -- JSON-Umschalter ----------------------------------------------------

  showJson(): void {
    this.jsonText.set(JSON.stringify(toDefinition(this.model()), null, 2));
    this.viewMode.set('json');
  }

  showVisual(): void {
    try {
      const parsed = JSON.parse(this.jsonText()) as Record<string, unknown>;
      this.model.set(fromDefinition(parsed));
      this.selected.set(this.model().steps.length > 0 ? 0 : -1);
      this.viewMode.set('visual');
      this.error.set(null);
    } catch {
      this.error.set('Ungültiges JSON – bitte korrigieren.');
    }
  }

  // -- Speichern ----------------------------------------------------------

  save(): void {
    this.resetMessages();

    let definition: Record<string, unknown>;
    let id: string;
    let name: string;

    if (this.viewMode() === 'json') {
      try {
        definition = JSON.parse(this.jsonText()) as Record<string, unknown>;
      } catch {
        this.error.set('Ungültiges JSON.');
        return;
      }
      id = String(definition['id'] ?? '');
      name = String(definition['name'] ?? id);
    } else {
      const model = this.model();
      definition = toDefinition(model);
      id = model.id.trim();
      name = model.name.trim() || id;
    }

    if (id === '') {
      this.error.set('Bitte eine ID für den Workflow angeben.');
      return;
    }

    this.busy.set(true);
    this.service.saveDefinition(id, name, definition, this.status()).subscribe({
      next: (res) => {
        this.busy.set(false);
        const label = res.status === 'active' ? 'aktiv' : res.status === 'draft' ? 'Entwurf' : 'inaktiv';
        this.loadedVersion.set(res.version);
        this.message.set(`Gespeichert: ${res.id} v${res.version} (${label}).`);
        this.reloadDefinitions();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.apiError(err));
      },
    });
  }

  private resetMessages(): void {
    this.message.set(null);
    this.error.set(null);
  }

  private apiError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { error?: { message?: string } } | null;
      if (body?.error?.message) {
        return body.error.message;
      }
      return `HTTP ${err.status}`;
    }
    return 'Unbekannter Fehler';
  }
}
