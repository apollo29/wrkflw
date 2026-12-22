import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import type { WfRunner } from '@apollo29/workflow-elements';
import type { CurrentStep } from '../api/models';
import { WfElementsBridge } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';
import { WfTranslatePipe } from '../i18n/i18n';
import { WfBanner } from '../ui/banner';

/**
 * Generische Darstellung eines Durchlaufs (F-50, F-85): der interaktive Schritt mit
 * Seitenvorlage, Feldern und einem Knopf je Ereignis, sonst Warte- und Endzustände.
 * Die Anzeige ist `<wf-runner>` aus `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-workflow-runner',
  imports: [WfBanner, WfTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'wf-run' },
  template: `
    @switch (state()) {
      @case ('ready') {
        <wf-runner
          #runner
          [config]="config"
          [instanceId]="current()"
          (wf-step-change)="onStep()"
          (wf-finished)="onFinished()"
        />
      }
      @case ('failed') {
        <wf-banner tone="error">{{ 'elements.loadFailed' | wfT }}</wf-banner>
      }
      @default {
        <p class="wf-muted" aria-busy="true">{{ 'runner.loading' | wfT }}</p>
      }
    }
  `,
})
export class WfWorkflowRunner {
  readonly instanceId = input.required<string>();
  /** Der Durchlauf ist beendet (abgeschlossen, fehlgeschlagen oder abgebrochen). */
  readonly finished = output<CurrentStep>();
  /** Ein neuer Schritt ist da. */
  readonly stepChange = output<CurrentStep>();
  /**
   * «Zurück» führte aus einem Unter-Ablauf in den Eltern-Ablauf; der Runner zeigt ihn schon.
   * Die Host-App passt hier Adresse und `instanceId` an.
   */
  readonly instanceChange = output<string>();

  protected readonly config = inject(WfElementsBridge).config;
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements'));
  protected readonly current = linkedSignal(() => this.instanceId());
  private readonly runner = viewChild<ElementRef<WfRunner>>('runner');

  /** Holt den aktuellen Stand. */
  async refresh(): Promise<void> {
    await this.runner()?.nativeElement.refresh();
  }

  /** Ereignis senden; ein Doppelklick wirkt einmal (Q-04). */
  async send(event: string): Promise<void> {
    await this.runner()?.nativeElement.send(event);
  }

  async back(): Promise<void> {
    await this.runner()?.nativeElement.back();
  }

  protected onStep(): void {
    const element = this.runner()?.nativeElement;
    const step = element?.currentStep;
    if (!element || !step) {
      return;
    }
    if (step.instanceId !== this.current()) {
      this.current.set(step.instanceId);
      this.instanceChange.emit(step.instanceId);
    }
    this.stepChange.emit(step);
    void element.updateComplete.then(() => element.focus({ preventScroll: true }));
  }

  protected onFinished(): void {
    const step = this.runner()?.nativeElement.currentStep;
    if (step) {
      this.finished.emit(step);
    }
  }
}
