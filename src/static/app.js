const apiStatus = document.getElementById("apiStatus");
const tasksDiv = document.getElementById("tasks");
const form = document.getElementById("taskForm");
const titleEl = document.getElementById("title");
const descEl = document.getElementById("description");

let filterDone = null; // null = all, true = done, false = open

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${txt}`);
  }
  // 204 no content
  if (res.status === 204) return null;
  return res.json();
}

async function checkHealth() {
  try {
    const data = await api("/health");
    apiStatus.textContent = data.status === "ok" ? "API OK" : "API not OK";
    apiStatus.className = "pill ok";
  } catch {
    apiStatus.textContent = "API DOWN";
    apiStatus.className = "pill danger";
  }
}

function taskCard(t) {
  const div = document.createElement("div");
  div.className = `task ${t.done ? "done" : ""}`;

  div.innerHTML = `
    <div class="row" style="justify-content:space-between;">
      <div class="title">${escapeHtml(t.title)} ${t.done ? '<span class="pill">done</span>' : '<span class="pill">open</span>'}</div>
      <div class="row">
        <button data-action="toggle">${t.done ? "Undo" : "Done"}</button>
        <button class="danger" data-action="delete">Delete</button>
      </div>
    </div>
    ${t.description ? `<div class="desc">${escapeHtml(t.description)}</div>` : ""}
    <div class="muted" style="font-size:12px;">${t.id}</div>
  `;

  div.querySelector('[data-action="toggle"]').onclick = async () => {
    await api(`/tasks/${t.id}`, {
      method: "PATCH",
      body: JSON.stringify({ done: !t.done }),
    });
    await loadTasks();
  };

  div.querySelector('[data-action="delete"]').onclick = async () => {
    await api(`/tasks/${t.id}`, { method: "DELETE" });
    await loadTasks();
  };

  return div;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

async function loadTasks() {
  tasksDiv.innerHTML = "Loading…";
  try {
    const url = filterDone === null ? "/tasks" : `/tasks?done=${filterDone}`;
    const data = await api(url);
    tasksDiv.innerHTML = "";
    if (data.tasks.length === 0) {
      tasksDiv.textContent = "No tasks yet.";
      return;
    }
    data.tasks.forEach((t) => tasksDiv.appendChild(taskCard(t)));
  } catch (e) {
    tasksDiv.innerHTML = `<pre>${escapeHtml(e.message)}</pre>`;
  }
}

form.onsubmit = async (e) => {
  e.preventDefault();
  const payload = {
    title: titleEl.value.trim(),
    description: descEl.value.trim() || null,
  };
  if (!payload.title) return;

  await api("/tasks", { method: "POST", body: JSON.stringify(payload) });
  titleEl.value = "";
  descEl.value = "";
  await loadTasks();
};

document.getElementById("refreshBtn").onclick = loadTasks;
document.getElementById("showAllBtn").onclick = async () => { filterDone = null; await loadTasks(); };
document.getElementById("showOpenBtn").onclick = async () => { filterDone = false; await loadTasks(); };
document.getElementById("showDoneBtn").onclick = async () => { filterDone = true; await loadTasks(); };

(async function init() {
  await checkHealth();
  await loadTasks();
})();

