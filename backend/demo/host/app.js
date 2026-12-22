/** Skript der Demo ohne Framework: Einstellungen, passende Bundles und die Adresse der Seite. */
import { configureWorkflowElements } from '@apollo29/workflow-elements';

configureWorkflowElements({
  headers: () => ({
    'X-CSRF-Token': document.querySelector('meta[name=csrf-token]').content,
  }),
  // Eine echte Host-App prüft und speichert die Datei auf dem Server.
  uploadFile: async (file) =>
    file.type === 'application/pdf' && file.size <= 5 * 1024 * 1024
      ? { value: `demo-${file.name}` }
      : { rejected: 'Nur PDF-Dateien bis 5 MB.' },
});

// Die grossen Bundles nur dort, wo ihr Element steht.
for (const [tag, file] of [
  ['wf-templates', 'wf-templates.js'],
  ['wf-editor', 'wf-editor.js'],
  ['wf-admin-nav', 'wf-admin.js'],
]) {
  if (document.querySelector(tag)) {
    import(`/vendor/wrkflw/${file}`);
  }
}

const show = (url, change = 'replaceState') => history[change](history.state, '', url);

document.addEventListener('wf-step-change', ({ detail }) =>
  show(`/durchlauf/${encodeURIComponent(detail.instanceId)}`),
);
document.addEventListener('wf-definition-saved', ({ detail }) => {
  if (detail.created) {
    show(`/workflows/${encodeURIComponent(detail.definitionId)}`);
  }
});
/** Nur, was gesetzt ist, kommt in die Adresse. */
const query = (path, values, change) => {
  const set = Object.entries(values).filter(([, value]) => value);
  show(set.length > 0 ? `${path}?${new URLSearchParams(set)}` : path, change);
};
document.addEventListener('wf-template-change', ({ detail }) =>
  query('/vorlagen', { type: detail.type, id: detail.templateId }),
);
document.addEventListener('wf-instances-change', ({ detail }) =>
  query('/instanzen', { status: detail.status }),
);
document.addEventListener('wf-publication-change', ({ detail }) =>
  query('/oeffentlich', { name: detail.publication }),
);
// Ein anderer Bereich ist ein eigener Eintrag im Verlauf: «Zurück» führt vom Modell zur Verbindung.
const area = () => new URLSearchParams(location.search).get('area') ?? 'connections';
document.addEventListener('wf-source-change', ({ detail }) =>
  query(
    '/datenquellen',
    { area: detail.area, id: detail.sourceId },
    detail.area === area() ? 'replaceState' : 'pushState',
  ),
);
window.addEventListener('popstate', () => {
  const manager = document.querySelector('wf-source-manager');
  if (manager) {
    manager.area = area();
    manager.sourceId = new URLSearchParams(location.search).get('id');
  }
});
