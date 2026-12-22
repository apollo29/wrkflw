import { Routes } from '@angular/router';
import { WfAdminShell } from './admin-shell';
import { WfWorkflowOverview } from '../overview/workflow-overview';
import { wfUnsavedChangesGuard } from './unsaved-changes';

/**
 * Routen der Admin-Oberfläche, unter einem beliebigen Pfad der Host-App einhängbar:
 *
 * ```ts
 * { path: 'admin', children: workflowAdminRoutes }
 * ```
 *
 * Die Host-App aktiviert `withComponentInputBinding()` im Router.
 */
/** Grosse Seiten werden erst bei Bedarf geladen (in Anwendungen, die die Quelle bündeln). */
const editor = () => import('../editor/components/workflow-editor').then((m) => m.WfWorkflowEditor);

export const workflowAdminRoutes: Routes = [
  {
    path: '',
    component: WfAdminShell,
    children: [
      { path: '', pathMatch: 'full', component: WfWorkflowOverview },
      {
        path: 'workflows/neu',
        loadComponent: editor,
        canDeactivate: [wfUnsavedChangesGuard],
      },
      {
        path: 'workflows/:id',
        loadComponent: editor,
        canDeactivate: [wfUnsavedChangesGuard],
      },
      {
        path: 'workflows/:id/v/:version',
        loadComponent: editor,
        canDeactivate: [wfUnsavedChangesGuard],
      },
      {
        path: 'instanzen',
        loadComponent: () => import('../instances/instance-list').then((m) => m.WfInstanceList),
      },
      {
        path: 'instanzen/:id',
        loadComponent: () => import('../runner/runner-page').then((m) => m.WfRunnerPage),
      },
      {
        path: 'vorlagen',
        loadComponent: () =>
          import('../templates/template-manager').then((m) => m.WfTemplateManager),
        canDeactivate: [wfUnsavedChangesGuard],
      },
      {
        path: 'oeffentlich',
        loadComponent: () =>
          import('../publications/publications-page').then((m) => m.WfPublicationsPage),
        canDeactivate: [wfUnsavedChangesGuard],
      },
      {
        path: 'datenquellen',
        loadComponent: () =>
          import('../data-sources/data-sources-page').then((m) => m.WfDataSourcesPage),
        canDeactivate: [wfUnsavedChangesGuard],
      },
    ],
  },
];

/**
 * «Meine Freigaben» und die einzelne Freigabe (`:id`), für Personen mit einer Rolle. Eigene Routen, weil
 * wer freigibt meist keinen Zugang zur Admin-Oberfläche hat:
 *
 * ```ts
 * { path: 'freigaben', children: workflowApprovalRoutes }
 * ```
 *
 * Auch hier braucht der Router `withComponentInputBinding()`; ohne es bleibt die Seite `:id` leer.
 */
export const workflowApprovalRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('../approvals/my-approvals').then((m) => m.WfMyApprovals),
  },
  {
    path: ':id',
    loadComponent: () => import('../approvals/approval-page').then((m) => m.WfApprovalPage),
  },
];
