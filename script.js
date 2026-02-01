let tasks = JSON.parse(localStorage.getItem("tasks")) || [
  "Exercise",
  "Study",
  "Coding"
];

let draggedTask = null;
let rightClickedTask = null;

const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");

const monthSelect = document.getElementById("monthSelect");
const yearSelect = document.getElementById("yearSelect");
const tableBody = document.querySelector("#tracker tbody");
const tableHeadRow = document.getElementById("tableHeadRow");
const analyticsDiv = document.getElementById("analytics");
const contextMenu = document.getElementById("contextMenu");

const months = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

// Populate months
months.forEach((m, i) => {
  const opt = document.createElement("option");
  opt.value = i;
  opt.textContent = m;
  monthSelect.appendChild(opt);
});

// Populate years
const currentYear = new Date().getFullYear();
for (let y = currentYear - 2; y <= currentYear + 2; y++) {
  const opt = document.createElement("option");
  opt.value = y;
  opt.textContent = y;
  yearSelect.appendChild(opt);
}

monthSelect.value = new Date().getMonth();
yearSelect.value = currentYear;

// Add task
addTaskBtn.addEventListener("click", () => {
  const task = taskInput.value.trim();
  if (!task || tasks.includes(task)) return;

  tasks.push(task);
  localStorage.setItem("tasks", JSON.stringify(tasks));
  taskInput.value = "";
  loadTable();
});

monthSelect.addEventListener("change", loadTable);
yearSelect.addEventListener("change", loadTable);

// Hide context menu on click anywhere
document.addEventListener("click", () => {
  contextMenu.style.display = "none";
});

loadTable();

// ---------------- MAIN ----------------
function loadTable() {
  const month = +monthSelect.value;
  const year = +yearSelect.value;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  tableBody.innerHTML = "";
  tableHeadRow.innerHTML = "<th>Task / Date</th>";

  for (let d = 1; d <= daysInMonth; d++) {
    const th = document.createElement("th");
    th.textContent = d;
    tableHeadRow.appendChild(th);
  }

  tasks.forEach(task => {
    const tr = document.createElement("tr");
    tr.setAttribute("draggable", "true");

    // Drag logic
    tr.addEventListener("dragstart", () => {
      draggedTask = task;
      tr.classList.add("dragging");
    });

    tr.addEventListener("dragend", () => {
      draggedTask = null;
      tr.classList.remove("dragging");
    });

    tr.addEventListener("dragover", e => {
      e.preventDefault();
      tr.classList.add("drag-over");
    });

    tr.addEventListener("dragleave", () => {
      tr.classList.remove("drag-over");
    });

    tr.addEventListener("drop", () => {
      tr.classList.remove("drag-over");
      if (draggedTask === task) return;

      const from = tasks.indexOf(draggedTask);
      const to = tasks.indexOf(task);

      tasks.splice(from, 1);
      tasks.splice(to, 0, draggedTask);

      localStorage.setItem("tasks", JSON.stringify(tasks));
      loadTable();
    });

    // Task cell (RIGHT-CLICK DELETE)
    const taskCell = document.createElement("td");
    taskCell.textContent = task;

    taskCell.addEventListener("contextmenu", e => {
      e.preventDefault();
      rightClickedTask = task;

      contextMenu.style.top = `${e.pageY}px`;
      contextMenu.style.left = `${e.pageX}px`;
      contextMenu.style.display = "block";
    });

    tr.appendChild(taskCell);

    // Day cells
    for (let d = 1; d <= daysInMonth; d++) {
      const td = document.createElement("td");
      const key = `${task}-${year}-${month}-${d}`;

      if (localStorage.getItem(key) === "done") {
        td.classList.add("completed");
        td.textContent = "✔";
      }

      td.addEventListener("click", () => {
        td.classList.toggle("completed");
        td.textContent = td.classList.contains("completed") ? "✔" : "";
        localStorage.setItem(
          key,
          td.classList.contains("completed") ? "done" : ""
        );
        updateAnalytics(daysInMonth, year, month);
      });

      tr.appendChild(td);
    }

    tableBody.appendChild(tr);
  });

  updateAnalytics(daysInMonth, year, month);
}

// Context menu delete
contextMenu.addEventListener("click", () => {
  if (!rightClickedTask) return;

  if (!confirm(`Delete task "${rightClickedTask}"?`)) return;

  const month = +monthSelect.value;
  const year = +yearSelect.value;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  tasks = tasks.filter(t => t !== rightClickedTask);
  localStorage.setItem("tasks", JSON.stringify(tasks));

  for (let d = 1; d <= daysInMonth; d++) {
    localStorage.removeItem(`${rightClickedTask}-${year}-${month}-${d}`);
  }

  contextMenu.style.display = "none";
  loadTable();
});

// ---------------- ANALYTICS ----------------
function updateAnalytics(days, year, month) {
  let total = tasks.length * days;
  let done = 0;

  let html = `<h3>📊 ${months[month]} ${year}</h3>`;

  tasks.forEach(task => {
    let streak = 0, maxStreak = 0;

    for (let d = 1; d <= days; d++) {
      if (localStorage.getItem(`${task}-${year}-${month}-${d}`) === "done") {
        done++;
        streak++;
        maxStreak = Math.max(maxStreak, streak);
      } else {
        streak = 0;
      }
    }

    html += `<p><strong>${task}</strong> → 🔥 ${maxStreak} day streak</p>`;
  });

  const percent = total ? Math.round((done / total) * 100) : 0;
  html += `<hr><p><strong>Overall Completion:</strong> ${percent}%</p>`;

  analyticsDiv.innerHTML = html;
}
