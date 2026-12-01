const $ = (selector) => document.querySelector(selector);
let tasks = [];
let activeFilter = "All";
let activeSchedule = "today";

const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function renderStats(stats) {
  $("#completedCount").textContent = stats.completed;
  $("#progressCount").textContent = stats.in_progress;
  $("#pendingCount").textContent = stats.pending;
  $("#totalCount").textContent = stats.total;
  $("#donutTotal").textContent = stats.total;
  $("#legendProgress").textContent = stats.in_progress;
  $("#legendCompleted").textContent = stats.completed;
  $("#legendPending").textContent = stats.pending;
  const total = stats.total || 1;
  const p1 = stats.in_progress / total * 100;
  const p2 = p1 + stats.completed / total * 100;
  const p3 = p2 + stats.pending / total * 100;
  $("#taskDonut").style.background = stats.total
    ? `conic-gradient(var(--blue) 0 ${p1}%, var(--aqua) ${p1}% ${p2}%, var(--amber) ${p2}% ${p3}%, #26334c ${p3}% 100%)`
    : "conic-gradient(#26334c 0 100%)";
}

function statusClass(status) { return status.replace(/\s+/g, "-"); }
function formatDate(value) {
  if (!value) return "Not set";
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function dateRelation(value) {
  if (!value) return "undated";
  const due = new Date(`${value}T00:00:00`);
  const now = new Date(); now.setHours(0,0,0,0);
  if (due < now) return "overdue";
  if (due.getTime() === now.getTime()) return "today";
  return "upcoming";
}

function renderTasks() {
  const query = $("#searchInput").value.trim().toLowerCase();
  const filtered = tasks.filter(task => {
    const matchesFilter = activeFilter === "All" || task.status === activeFilter;
    const matchesSearch = `${task.title} ${task.description || ""} ${task.assignee || ""}`.toLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  });
  $("#taskCountLabel").textContent = `${filtered.length} ${filtered.length === 1 ? "task" : "tasks"}`;
  const tbody = $("#taskTableBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-cell">${tasks.length ? "No tasks match your search or filter." : "No tasks yet. Add your first task to get started."}</td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(task => `
    <tr>
      <td><div class="task-name-cell"><button class="task-check ${task.status === "Completed" ? "checked" : ""}" data-action="toggle" data-id="${task.id}" title="Mark complete">${task.status === "Completed" ? "✓" : ""}</button><div>${escapeHTML(task.title)}${task.description ? `<span class="task-desc">${escapeHTML(task.description)}</span>` : ""}</div></div></td>
      <td>${formatDate(task.due_date)}</td>
      <td><span class="priority-badge priority-${task.priority}">${task.priority}</span></td>
      <td>${escapeHTML(task.assignee || "Shrutika")}</td>
      <td><span class="status-badge status-${statusClass(task.status)}">${task.status}</span></td>
      <td><div class="row-actions"><button class="row-action" data-action="edit" data-id="${task.id}">Edit</button><button class="row-action" data-action="delete" data-id="${task.id}">Delete</button></div></td>
    </tr>`).join("");
}

function renderSchedule() {
  const today = new Date(); today.setHours(0,0,0,0);
  const visible = tasks.filter(task => task.status !== "Completed").filter(task => {
    const relation = dateRelation(task.due_date);
    return activeSchedule === "today" ? relation === "today" :
      activeSchedule === "upcoming" ? relation === "upcoming" :
      relation === "overdue";
  }).slice(0, 4);
  const list = $("#scheduleList");
  if (!visible.length) {
    list.innerHTML = `<div class="empty-state">${activeSchedule === "today" ? "Nothing due today. Enjoy the breathing room." : activeSchedule === "upcoming" ? "No upcoming dated tasks yet." : "No overdue tasks. Nice work!"}</div>`;
    return;
  }
  list.innerHTML = visible.map(task => `<div class="schedule-item"><span class="schedule-bullet"></span><div class="schedule-copy"><strong>${escapeHTML(task.title)}</strong><small>${formatDate(task.due_date)} · ${task.status}</small></div><span class="schedule-priority">${task.priority}</span></div>`).join("");
}

async function refresh() {
  const [taskData, stats] = await Promise.all([api("/api/tasks"), api("/api/stats")]);
  tasks = taskData;
  renderTasks();
  renderStats(stats);
  renderSchedule();
}

function openModal(task = null) {
  $("#taskForm").reset();
  $("#taskId").value = task ? task.id : "";
  $("#modalTitle").textContent = task ? "Edit task" : "Create a task";
  $("#taskTitle").value = task?.title || "";
  $("#taskDescription").value = task?.description || "";
  $("#taskPriority").value = task?.priority || "Medium";
  $("#taskStatus").value = task?.status || "Pending";
  $("#taskDueDate").value = task?.due_date || "";
  $("#taskAssignee").value = task?.assignee || "Shrutika Khedekar";
  $("#formMessage").textContent = "";
  $("#taskModal").classList.add("open");
  $("#taskModal").setAttribute("aria-hidden", "false");
  setTimeout(() => $("#taskTitle").focus(), 50);
}
function closeModal() {
  $("#taskModal").classList.remove("open");
  $("#taskModal").setAttribute("aria-hidden", "true");
}

$("#openTaskForm").addEventListener("click", () => openModal());
$("#closeTaskForm").addEventListener("click", closeModal);
$("#cancelTaskForm").addEventListener("click", closeModal);
$("#taskModal").addEventListener("click", event => { if (event.target === $("#taskModal")) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });

$("#taskForm").addEventListener("submit", async event => {
  event.preventDefault();
  const id = $("#taskId").value;
  const payload = {
    title: $("#taskTitle").value,
    description: $("#taskDescription").value,
    priority: $("#taskPriority").value,
    status: $("#taskStatus").value,
    due_date: $("#taskDueDate").value || null,
    assignee: $("#taskAssignee").value
  };
  try {
    await api(id ? `/api/tasks/${id}` : "/api/tasks", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    closeModal();
    await refresh();
    showToast(id ? "Task updated successfully." : "Task created successfully.");
  } catch (error) { $("#formMessage").textContent = error.message; }
});

$("#taskTableBody").addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  try {
    if (button.dataset.action === "edit") openModal(task);
    if (button.dataset.action === "delete") {
      if (!confirm(`Delete "${task.title}"?`)) return;
      await api(`/api/tasks/${id}`, { method: "DELETE" });
      await refresh(); showToast("Task deleted.");
    }
    if (button.dataset.action === "toggle") {
      const nextStatus = task.status === "Completed" ? "Pending" : "Completed";
      await api(`/api/tasks/${id}`, { method: "PUT", body: JSON.stringify({ status: nextStatus }) });
      await refresh(); showToast(nextStatus === "Completed" ? "Task completed!" : "Task moved to pending.");
    }
  } catch (error) { showToast(error.message); }
});

document.querySelectorAll(".filter-pill").forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter-pill").forEach(item => item.classList.toggle("active", item === button));
  renderTasks();
}));
$("#searchInput").addEventListener("input", renderTasks);
document.querySelectorAll(".schedule-tab").forEach(button => button.addEventListener("click", () => {
  activeSchedule = button.dataset.schedule;
  document.querySelectorAll(".schedule-tab").forEach(item => item.classList.toggle("active", item === button));
  renderSchedule();
}));

document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", () => {
  document.querySelectorAll(".nav-link").forEach(item => item.classList.toggle("active", item === link));
  if (link.dataset.view === "profile") $("#profile").scrollIntoView({ behavior: "smooth" });
  if (link.dataset.view === "tasks") $("#tasks").scrollIntoView({ behavior: "smooth" });
  if (link.dataset.view === "dashboard") window.scrollTo({ top: 0, behavior: "smooth" });
  $("#sidebar").classList.remove("open");
}));
$("#profileShortcut").addEventListener("click", () => {
  $("#profile").scrollIntoView({ behavior: "smooth" });
  document.querySelectorAll(".nav-link").forEach(item => item.classList.toggle("active", item.dataset.view === "profile"));
});
$("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

refresh().catch(error => {
  $("#taskTableBody").innerHTML = `<tr><td colspan="6" class="empty-cell">${escapeHTML(error.message)}. Refresh the page to try again.</td></tr>`;
  showToast("Could not load tasks. Check that Flask is running.");
});
