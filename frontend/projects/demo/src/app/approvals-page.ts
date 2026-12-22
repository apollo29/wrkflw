import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WfThemeService } from '@apollo29/workflow-client';
import { demoPerson } from './demo-person';

/** Rahmen der Host-App um `workflowApprovalRoutes`. */
@Component({
  selector: 'demo-approvals',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf', '[attr.data-theme]': 'theme.theme()' },
  template: `
    <main class="playground">
      <h1>Freigaben</h1>
      @if (!person) {
        <p>Oben eine Person mit Rolle wählen: Kim gibt Stufe 1 frei, Robin Stufe 2.</p>
      }
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
    }
    .playground {
      max-width: 720px;
      margin: 0 auto;
      padding: 24px 16px;
    }
  `,
})
export class ApprovalsPage {
  protected readonly theme = inject(WfThemeService);
  protected readonly person = demoPerson();
}
