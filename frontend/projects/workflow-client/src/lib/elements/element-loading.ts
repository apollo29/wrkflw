import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { WfTranslatePipe } from '../i18n/i18n';
import { WfBanner } from '../ui/banner';

/** Steht da, bis der Code eines Elements geladen ist, oder wenn das nicht klappt. */
@Component({
  selector: 'wf-element-loading',
  imports: [WfBanner, WfTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (failed()) {
      <wf-banner tone="error">{{ 'elements.loadFailed' | wfT }}</wf-banner>
    } @else {
      <p class="wf-muted" aria-busy="true">{{ 'runner.loading' | wfT }}</p>
    }
  `,
})
export class WfElementLoading {
  readonly failed = input.required<boolean>();
}
