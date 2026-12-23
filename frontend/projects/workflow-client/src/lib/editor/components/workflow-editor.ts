import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import type {
  WfDefinitionDeletedDetail,
  WfDefinitionEventDetail,
  WfEditor,
} from '@apollo29/workflow-elements/editor';
import { WfElementLoading } from '../../elements/element-loading';
import { elementLinks } from '../../elements/element-links';
import { elementsConfig } from '../../elements/elements-api';
import { loadElement } from '../../elements/load-element';
import type { WfOverviewInfo } from '../../overview/overview-info';
import type { WfUnsavedChanges } from '../../shell/unsaved-changes';

/**
 * Der Editor als eigene Seite (9.3). Die Anzeige ist `<wf-editor>` aus
 * `@apollo29/workflow-elements` (ADR 19).
 *
 * Routen: `workflows/neu`, `workflows/:id`, `workflows/:id/v/:version` (schreibgeschützt).
 */
@Component({
  selector: 'wf-workflow-editor',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'wf-ed' },
  template: `
    @if (state() === 'ready') {
      <!-- Je Adresse ein eigenes Element: Die Rückfrage hat der Router schon gestellt. -->
      @for (open of [target()]; track open) {
        <wf-editor
          #editor
          [config]="config"
          [definitionId]="open.id"
          [version]="open.version"
          [overviewUrl]="open.version === null ? overviewUrl() : versionOverviewUrl()"
          (wf-definition-saved)="onSaved($any($event).detail)"
          (wf-definition-deleted)="onDeleted($any($event).detail)"
          (click)="links.follow($event)"
        />
      }
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfWorkflowEditor implements WfUnsavedChanges {
  /** Aus der Route (`withComponentInputBinding`). Fehlt sie, ist es ein neuer Workflow. */
  readonly id = input<string | undefined>(undefined);
  readonly version = input<string | undefined>(undefined);

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly target = computed(() => ({
    id: this.id() || null,
    version: this.version() || null,
  }));
  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements/editor'));
  protected readonly links = elementLinks();
  protected readonly overviewUrl = this.links.url('../..');
  protected readonly versionOverviewUrl = this.links.url('../../../..');
  private readonly element = viewChild<ElementRef<WfEditor>>('editor');

  hasUnsavedChanges(): boolean {
    return this.element()?.nativeElement.dirty ?? false;
  }

  /** Für den Schutz vor Verlust (E-08). */
  async save(): Promise<boolean> {
    return (await this.element()?.nativeElement.save()) ?? false;
  }

  /** Den Workflow gibt es nicht mehr; seine Adresse bleibt auch nicht im Verlauf des Browsers. */
  protected onDeleted({ definitionId, name }: WfDefinitionDeletedDetail): void {
    if (definitionId === this.id() && this.router.currentNavigation() === null) {
      void this.router.navigate(['../..'], {
        relativeTo: this.route,
        replaceUrl: true,
        info: { wfDeleted: name } satisfies WfOverviewInfo,
      });
    }
  }

  /** Der neue Workflow bekommt seine eigene Adresse (E-07), ausser die Person verlässt ihn gerade. */
  protected onSaved({ definitionId }: WfDefinitionEventDetail): void {
    if (definitionId !== this.id() && this.router.currentNavigation() === null) {
      void this.router.navigate(['..', definitionId], {
        relativeTo: this.route,
        replaceUrl: true,
      });
    }
  }
}
