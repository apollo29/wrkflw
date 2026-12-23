// projects/workflow-elements/src/config.ts
var KEY = /* @__PURE__ */ Symbol.for("@apollo29/workflow-elements");
var page = globalThis;
var shared = page[KEY] ??= { config: {}, listeners: /* @__PURE__ */ new Set() };
function configureWorkflowElements(config) {
  shared.config = { ...shared.config, ...config };
  for (const listener of [...shared.listeners]) {
    listener();
  }
}

// projects/workflow-elements/src/laravel/index.ts
var BUNDLES = [
  ["wf-runner wf-approvals wf-approval wf-overview", () => import("./wf-elements.js?v=16316b1e9951")],
  ["wf-templates", () => import("./wf-templates.js?v=30d9eaa0e667")],
  ["wf-editor", () => import("./wf-editor.js?v=b320bb9dbc66")],
  ["wf-admin-nav wf-instances wf-publication-manager wf-source-manager", () => import("./wf-admin.js?v=54fff46cb052")]
];
function page2() {
  const content = document.querySelector('meta[name="wrkflw-config"]')?.content;
  return content ? JSON.parse(content) : {};
}
function fill(url, values) {
  return url.replace(
    /\{(\w+)\}/g,
    (all, name) => name in values ? encodeURIComponent(String(values[name] ?? "")) : all
  );
}
function csrf() {
  const token = page2().csrf;
  return token ? { "X-CSRF-TOKEN": token } : {};
}
async function uploadFile(file, context) {
  const body = new FormData();
  body.set("file", file);
  body.set("step", context.step);
  body.set("field", context.field);
  const response = await fetch(fill(page2().uploadUrl ?? "", { id: context.instanceId }), {
    method: "POST",
    credentials: "same-origin",
    headers: { ...csrf(), Accept: "application/json" },
    body
  });
  const result = await response.json();
  if (response.ok && typeof result.value === "string") {
    return { value: result.value };
  }
  const reason = response.ok ? result.rejected : result.error?.message;
  if (typeof reason !== "string") {
    throw new Error(`Upload: ${response.status}`);
  }
  return { rejected: reason };
}
function settings() {
  const { uploadUrl, fileUrl, fileOrigins, messages, locale } = page2();
  return {
    headers: csrf,
    uploadFile: uploadUrl ? uploadFile : void 0,
    fileUrl: fileUrl ? (file) => fill(page2().fileUrl ?? "", { ...file }) : void 0,
    fileOrigins,
    messages,
    locale
  };
}
var loaded = /* @__PURE__ */ new Set();
function scan() {
  for (const [tags, load] of BUNDLES) {
    if (!loaded.has(tags) && document.querySelector(tags.replaceAll(" ", ","))) {
      loaded.add(tags);
      load().catch((error) => {
        loaded.delete(tags);
        console.error(error);
      });
    }
  }
}
var EVENTS = {
  "wf-step-change": (d) => ({ id: d["instanceId"] }),
  "wf-definition-saved": (d) => d["created"] ? { id: d["definitionId"] } : null,
  "wf-template-change": (d) => ({ id: d["templateId"], type: d["type"] }),
  "wf-instances-change": (d) => ({ status: d["status"] }),
  "wf-publication-change": (d) => ({ id: d["publication"] }),
  "wf-source-change": (d) => ({ id: d["sourceId"], area: d["area"] })
};
for (const [name, values] of Object.entries(EVENTS)) {
  document.addEventListener(name, (event) => {
    const url = event.target instanceof HTMLElement ? event.target.dataset["url"] : void 0;
    const detail = url && values(event.detail);
    if (!url || !detail) {
      return;
    }
    const next = new URL(fill(url, { ...detail }), location.href);
    if (next.origin === location.origin && next.href !== location.href) {
      if (name === "wf-source-change") {
        followSource(event.target, detail, next);
      } else {
        history.replaceState(history.state, "", next);
      }
    }
  });
}
var entry = (source) => ({ ...history.state, wrkflw: source });
function followSource(el, source, url) {
  const area = el.getAttribute("area") || "connections";
  if (area === source.area) {
    history.replaceState(entry(source), "", url);
  } else {
    history.replaceState(entry({ area, id: el.getAttribute("source-id") }), "");
    history.pushState(entry(source), "", url);
  }
}
window.addEventListener("popstate", ({ state }) => {
  const { wrkflw, turbo } = state ?? {};
  const el = document.querySelector("wf-source-manager[data-url]");
  if (el && wrkflw && !turbo) {
    el.setAttribute("area", wrkflw.area);
    el.setAttribute("source-id", wrkflw.id ?? "");
  }
});
new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener("turbo:load", () => configureWorkflowElements(settings()));
configureWorkflowElements(settings());
scan();
