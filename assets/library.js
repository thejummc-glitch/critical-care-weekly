(() => {
  "use strict";
  const STORAGE_KEY = "ccw-simulation-library-v1";
  const fileInput = document.getElementById("appFiles");
  const grid = document.getElementById("appGrid");
  const count = document.getElementById("appCount");
  const status = document.getElementById("uploadStatus");
  const viewer = document.getElementById("viewer");
  const frame = document.getElementById("appFrame");
  const viewerTitle = document.getElementById("viewerTitle");
  const viewerInfo = document.getElementById("viewerInfo");
  let apps = loadApps();

  function loadApps() {
    try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(value) ? value : []; }
    catch (_) { return []; }
  }
  function saveApps() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(apps)); return true; }
    catch (_) { status.textContent = "Browser storage is full. Export your library, then remove large apps or use smaller HTML files."; return false; }
  }
  function safeText(value) { return String(value || "").replace(/[<>]/g, "").slice(0, 100); }
  function render() {
    count.textContent = apps.length + (apps.length === 1 ? " app" : " apps");
    grid.replaceChildren();
    if (!apps.length) {
      const empty = document.createElement("div"); empty.className = "empty-state";
      empty.innerHTML = '<div class="empty-icon">＋</div><h3>Your simulation library is ready</h3><p>Load an HTML simulation from your device to add it here. Your existing apps will appear as launchable cards.</p>';
      grid.append(empty); return;
    }
    apps.forEach((app, index) => {
      const card = document.createElement("article"); card.className = "app-card";
      const heading = document.createElement("h3"); heading.textContent = app.title;
      const description = document.createElement("p"); description.textContent = app.description || app.filename || "Imported simulation";
      const actions = document.createElement("div"); actions.className = "app-actions";
      const open = document.createElement("button"); open.className = "primary"; open.textContent = "Open simulation"; open.addEventListener("click", () => launch(index));
      const remove = document.createElement("button"); remove.className = "secondary danger"; remove.textContent = "Remove"; remove.addEventListener("click", () => {
        if (!confirm("Remove this app from this browser's library? The original file on your device will not be affected.")) return;
        apps.splice(index, 1); saveApps(); render(); status.textContent = "Simulation removed from this browser.";
      });
      actions.append(open, remove); card.append(heading, description, actions); grid.append(card);
    });
  }
  function launch(index) {
    const app = apps[index]; if (!app) return;
    viewerTitle.textContent = app.title; viewerInfo.textContent = app.filename ? " · " + app.filename : "";
    frame.srcdoc = app.html;
    viewer.classList.add("open"); viewer.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden";
  }
  function closeViewer() {
    viewer.classList.remove("open"); viewer.setAttribute("aria-hidden", "true"); frame.srcdoc = ""; document.body.style.overflow = "";
  }
  function addApp(title, html, filename, description) {
    if (!html || !/<html[\s>]/i.test(html)) throw new Error(filename + " does not appear to be a complete HTML app.");
    if (html.length > 2_500_000) throw new Error(filename + " is larger than the 2.5 MB per-app limit.");
    apps.push({title: safeText(title || filename.replace(/\.(html?|json)$/i, "")) || "Untitled simulation", description: safeText(description || "Imported from your device"), filename: safeText(filename), html, addedAt: new Date().toISOString()});
  }
  async function importFile(file) {
    const content = await file.text();
    if (/\.json$/i.test(file.name)) {
      const bundle = JSON.parse(content);
      const entries = Array.isArray(bundle) ? bundle : (Array.isArray(bundle.apps) ? bundle.apps : [bundle]);
      entries.forEach(item => {
        if (typeof item.html !== "string") throw new Error("JSON bundle entries must contain an html field.");
        addApp(item.title || item.name || file.name, item.html, item.filename || file.name, item.description);
      });
    } else {
      addApp(file.name.replace(/\.(html?|json)$/i, ""), content, file.name, "Imported HTML simulation");
    }
  }
  fileInput.addEventListener("change", async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    let added = 0; const errors = [];
    for (const file of files) {
      try { await importFile(file); added++; } catch (error) { errors.push(error.message); }
    }
    if (added && saveApps()) status.textContent = added + " simulation app(s) added to this browser. " + (errors.length ? errors.join(" ") : "You can now open them from the library.");
    else if (errors.length) status.textContent = errors.join(" ");
    render(); fileInput.value = "";
  });
  document.getElementById("exportLibrary").addEventListener("click", () => {
    const bundle = {format: "critical-care-weekly-library-v1", apps};
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {type: "application/json"});
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = "critical-care-weekly-simulation-library.json"; link.click(); URL.revokeObjectURL(url);
  });
  document.getElementById("closeViewer").addEventListener("click", closeViewer);
  document.addEventListener("keydown", event => { if (event.key === "Escape" && viewer.classList.contains("open")) closeViewer(); });
  render();
})();