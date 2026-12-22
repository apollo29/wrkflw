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
]) {
  if (document.querySelector(tag)) {
    import(`/vendor/wrkflw/${file}`);
  }
}

const show = (url) => history.replaceState(history.state, '', url);

document.addEventListener('wf-step-change', ({ detail }) =>
  show(`/durchlauf/${encodeURIComponent(detail.instanceId)}`),
);
document.addEventListener('wf-definition-saved', ({ detail }) => {
  if (detail.created) {
    show(`/workflows/${encodeURIComponent(detail.definitionId)}`);
  }
});
document.addEventListener('wf-template-change', ({ detail }) =>
  show(`/vorlagen?${new URLSearchParams({ type: detail.type, id: detail.templateId ?? '' })}`),
);
