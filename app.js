const STORAGE_KEY = "advanced_todo_app_tasks";
const body = document.body;
const taskForm = document.getElementById("taskForm");
const resetFormButton = document.getElementById("resetForm");
const searchInput = document.getElementById("searchInput");
const filterSelect = document.getElementById("filterSelect");
const sortSelect = document.getElementById("sortSelect");
const tasksList = document.getElementById("tasksList");
const totalCount = document.getElementById("totalCount");
const remainingCount = document.getElementById("remainingCount");
const completedCount = document.getElementById("completedCount");
const listLabel = document.getElementById("listLabel");
const themeToggle = document.getElementById("themeToggle");
const taskTemplate = document.getElementById("taskTemplate");
const editModal = document.getElementById("editModal");
const closeModal = document.getElementById("closeModal");
const editForm = document.getElementById("editForm");
const editTitle = document.getElementById("editTitle");
const editCategory = document.getElementById("editCategory");
const editDue = document.getElementById("editDue");
const editPriority = document.getElementById("editPriority");
const editDescription = document.getElementById("editDescription");

let tasks = [];
let activeEditTaskId = null;
let dragSourceTaskId = null;

const getTodayISO = () => new Date().toISOString().slice(0, 10);

function loadState() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (savedTasks) {
    try {
      tasks = JSON.parse(savedTasks).map((task) => ({
        ...task,
        dueDate: task.dueDate || "",
        createdAt: task.createdAt || new Date().toISOString(),
      }));
    } catch (error) {
      console.warn("Error parsing saved tasks", error);
      tasks = [];
    }
  }
  const savedTheme = localStorage.getItem("advanced_todo_app_theme");
  if (savedTheme === "dark") {
    body.dataset.theme = "dark";
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function saveTheme(theme) {
  localStorage.setItem("advanced_todo_app_theme", theme);
}

function createTask(taskData) {
  return {
    id: crypto.randomUUID(),
    title: taskData.title.trim(),
    description: taskData.description.trim(),
    category: taskData.category.trim(),
    dueDate: taskData.dueDate || "",
    priority: taskData.priority,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

function updateSummary() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  totalCount.textContent = total;
  completedCount.textContent = completed;
  remainingCount.textContent = pending;
}

function applyFilter(tasksToRender) {
  const filter = filterSelect.value;
  const now = getTodayISO();

  return tasksToRender.filter((task) => {
    if (filter === "active") return !task.completed;
    if (filter === "completed") return task.completed;
    if (filter === "today") return task.dueDate === now;
    if (filter === "overdue") return task.dueDate && task.dueDate < now && !task.completed;
    return true;
  });
}

function applySearch(tasksToRender) {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return tasksToRender;
  return tasksToRender.filter((task) => {
    return [task.title, task.description, task.category].some((value) =>
      value.toLowerCase().includes(query)
    );
  });
}

function applySort(tasksToRender) {
  const sort = sortSelect.value;
  return [...tasksToRender].sort((a, b) => {
    if (sort === "createdDesc") return new Date(b.createdAt) - new Date(a.createdAt);
    if (sort === "createdAsc") return new Date(a.createdAt) - new Date(b.createdAt);
    if (sort === "dueAsc") return (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31");
    if (sort === "dueDesc") return (b.dueDate || "0000-01-01").localeCompare(a.dueDate || "0000-01-01");
    if (sort === "priorityDesc") return priorityValue(b.priority) - priorityValue(a.priority);
    if (sort === "priorityAsc") return priorityValue(a.priority) - priorityValue(b.priority);
    return 0;
  });
}

function priorityValue(priority) {
  return priority === "high" ? 3 : priority === "medium" ? 2 : 1;
}

function formatDueDate(dueDate) {
  if (!dueDate) return "No due date";
  const date = new Date(dueDate);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function renderTasks() {
  const filteredTasks = applyFilter(applySearch(tasks));
  const sortedTasks = applySort(filteredTasks);
  tasksList.innerHTML = "";

  if (sortedTasks.length === 0) {
    tasksList.innerHTML = `<p class="empty-state">No tasks match your search or filter. Add a task to get started.</p>`;
    listLabel.textContent = `Showing 0 tasks`;
    updateSummary();
    return;
  }

  listLabel.textContent = `Showing ${sortedTasks.length} task${sortedTasks.length === 1 ? "" : "s"}`;

  sortedTasks.forEach((task) => {
    const node = taskTemplate.content.cloneNode(true);
    const card = node.querySelector(".task-card");
    const toggle = node.querySelector(".task-toggle");
    const title = node.querySelector(".task-title");
    const priority = node.querySelector(".task-priority");
    const meta = node.querySelector(".task-meta");
    const description = node.querySelector(".task-description");
    const editButton = node.querySelector(".button-edit");
    const deleteButton = node.querySelector(".button-delete");

    card.dataset.taskId = task.id;
    card.draggable = true;
    title.textContent = task.title;
    description.textContent = task.description || "No description added.";
    priority.textContent = task.priority;
    priority.className = `task-priority priority-${task.priority}`;

    const dateLabel = formatDueDate(task.dueDate);
    const categoryLabel = task.category ? ` · ${task.category}` : "";
    const statusLabel = task.completed ? "Completed" : "Pending";
    meta.textContent = `${dateLabel}${categoryLabel} · ${statusLabel}`;

    if (task.completed) {
      card.classList.add("completed");
    }

    toggle.addEventListener("click", () => toggleCompletion(task.id));
    editButton.addEventListener("click", () => openEditModal(task.id));
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    card.addEventListener("dragstart", handleDragStart);
    card.addEventListener("dragover", handleDragOver);
    card.addEventListener("dragleave", handleDragLeave);
    card.addEventListener("drop", handleDrop);
    card.addEventListener("dragend", handleDragEnd);

    tasksList.appendChild(node);
  });

  updateSummary();
}

function handleDragStart(event) {
  const card = event.currentTarget;
  dragSourceTaskId = card.dataset.taskId;
  card.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
}

function handleDragOver(event) {
  event.preventDefault();
  const card = event.currentTarget;
  card.classList.add("drag-over");
}

function handleDragLeave(event) {
  event.currentTarget.classList.remove("drag-over");
}

function handleDrop(event) {
  event.preventDefault();
  const targetId = event.currentTarget.dataset.taskId;
  if (!dragSourceTaskId || dragSourceTaskId === targetId) return;

  const sourceIndex = tasks.findIndex((task) => task.id === dragSourceTaskId);
  const targetIndex = tasks.findIndex((task) => task.id === targetId);
  const [movedTask] = tasks.splice(sourceIndex, 1);
  tasks.splice(targetIndex, 0, movedTask);
  saveState();
  renderTasks();
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove("dragging");
  document.querySelectorAll(".task-card").forEach((card) => card.classList.remove("drag-over"));
  dragSourceTaskId = null;
}

function toggleCompletion(taskId) {
  tasks = tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  saveState();
  renderTasks();
}

function deleteTask(taskId) {
  const confirmed = confirm("Delete this task? This cannot be undone.");
  if (!confirmed) return;
  tasks = tasks.filter((task) => task.id !== taskId);
  saveState();
  renderTasks();
}

function openEditModal(taskId) {
  activeEditTaskId = taskId;
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;

  editTitle.value = task.title;
  editCategory.value = task.category;
  editDue.value = task.dueDate;
  editPriority.value = task.priority;
  editDescription.value = task.description;
  editModal.classList.remove("hidden");
}

function closeEditModal() {
  editModal.classList.add("hidden");
  activeEditTaskId = null;
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const newTask = createTask({
    title: document.getElementById("taskTitle").value,
    description: document.getElementById("taskDescription").value,
    category: document.getElementById("taskCategory").value,
    dueDate: document.getElementById("taskDue").value,
    priority: document.getElementById("taskPriority").value,
  });

  tasks.unshift(newTask);
  saveState();
  renderTasks();
  taskForm.reset();
});

resetFormButton.addEventListener("click", () => {
  taskForm.reset();
});

searchInput.addEventListener("input", () => renderTasks());
filterSelect.addEventListener("change", () => renderTasks());
sortSelect.addEventListener("change", () => renderTasks());

themeToggle.addEventListener("click", () => {
  const currentTheme = body.dataset.theme === "dark" ? "light" : "dark";
  body.dataset.theme = currentTheme;
  saveTheme(currentTheme);
});

editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!activeEditTaskId) return;

  tasks = tasks.map((task) =>
    task.id === activeEditTaskId
      ? {
          ...task,
          title: editTitle.value.trim(),
          category: editCategory.value.trim(),
          dueDate: editDue.value,
          priority: editPriority.value,
          description: editDescription.value.trim(),
        }
      : task
  );

  saveState();
  renderTasks();
  closeEditModal();
});

closeModal.addEventListener("click", closeEditModal);
editModal.addEventListener("click", (event) => {
  if (event.target === editModal) closeEditModal();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !editModal.classList.contains("hidden")) {
    closeEditModal();
  }
});

loadState();
renderTasks();
