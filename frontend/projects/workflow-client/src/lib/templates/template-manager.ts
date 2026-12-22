import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import type { WfTemplateEventDetail, WfTemplates } from '@apollo29/workflow-elements/templates';
import type { TemplateType } from '../api/models';
import { WfElementLoading } from '../elements/element-loading';
import { elementLinks } from '../elements/element-links';
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';
import type { WfUnsavedChanges } from '../shell/unsaved-changes';

/**
 * Reiter «Vorlagen» (9.11): Liste je Art, Formular mit HTML-Editor, Vorschau und Verwendung. Die
 * Anzeige ist `<wf-templates>` aus `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-template-manager',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'wf-tpl' },
  template: `
    @if (state() === 'ready') {
      <wf-templates
        #templates
        [config]="config"
        [type]="type()"
        [templateId]="templateId()"
        [editorUrl]="editorUrl()"
        [versionUrl]="versionUrl()"
        (wf-template-change)="onChange($any($event).detail)"
        (click)="links.follow($event)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfTemplateManager implements WfUnsavedChanges {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Art und Auswahl stehen in der Adresse (`?type=page&id=…`). */
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly type = computed<TemplateType>(() =>
    this.params().get('type') === 'page' ? 'page' : 'email',
  );
  protected readonly templateId = computed(() => this.params().get('id'));

  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements/templates'));
  protected readonly links = elementLinks();
  protected readonly editorUrl = this.links.url('..', 'workflows', '{id}');
  protected readonly versionUrl = this.links.url('..', 'workflows', '{id}', 'v', '{version}');
  private readonly element = viewChild<ElementRef<WfTemplates>>('templates');

  hasUnsavedChanges(): boolean {
    return this.element()?.nativeElement.dirty ?? false;
  }

  async save(): Promise<boolean> {
    return (await this.element()?.nativeElement.save()) ?? false;
  }

  /** Führt die Adresse nach; nur ein Wechsel der Art ist ein Schritt für «Zurück». */
  protected onChange({ type, templateId }: WfTemplateEventDetail): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { type, id: templateId },
      replaceUrl: templateId !== null || type === this.type(),
    });
  }
}
