import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import type { WfOverview } from '@apollo29/workflow-elements';
import { WfElementLoading } from '../elements/element-loading';
import { elementLinks } from '../elements/element-links';
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';
import type { WfOverviewInfo } from './overview-info';

/**
 * Übersicht «Workflows» (9.2, E-60 bis E-68). Die Anzeige ist `<wf-overview>` aus
 * `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-workflow-overview',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'wf-ov' },
  template: `
    @if (state() === 'ready') {
      <wf-overview
        #overview
        [config]="config"
        [editorUrl]="editorUrl()"
        [versionUrl]="versionUrl()"
        [newUrl]="newUrl()"
        (click)="links.follow($event)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfWorkflowOverview {
  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements'));
  protected readonly links = elementLinks();
  protected readonly editorUrl = this.links.url('workflows', '{id}');
  protected readonly versionUrl = this.links.url('workflows', '{id}', 'v', '{version}');
  protected readonly newUrl = this.links.url('workflows', 'neu');
  private readonly element = viewChild<ElementRef<WfOverview>>('overview');
  private deleted = (
    inject(Router).currentNavigation()?.extras.info as Partial<WfOverviewInfo> | undefined
  )?.wfDeleted;

  constructor() {
    effect(() => {
      const element = this.element()?.nativeElement;
      if (element && this.deleted !== undefined) {
        element.showDeleted(this.deleted);
        this.deleted = undefined;
      }
    });
  }
}
