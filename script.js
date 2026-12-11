// =============================================
// 1. LOCAL STORAGE
// =============================================

const TASKS_KEY = "studyflow_tasks";
const SUBJECTS_KEY = "studyflow_subjects";
const USERNAME_KEY = "studyflow_username"

function loadData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

let tasks = loadData(TASKS_KEY);
let subjects = loadData(SUBJECTS_KEY);

let currentSubjectId = null;

function saveData() {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    localStorage.setItem(SUBJECTS_KEY, JSON.stringify(subjects));
    localStorage.setItem(USERNAME_KEY, username.textContent);
}

function generateId() {
    return Date.now().toString(36) +
        Math.random().toString(36).substring(2);
}


// =============================================
// 2. HELPER FUNCTIONS
// =============================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(date) {
    if (!date) return "No deadline";

    const options = {
        month: "short",
        day: "numeric",
        year: "numeric"
    };

    return new Date(date + "T00:00:00")
        .toLocaleDateString("en-US", options);
}

function getSubject(subjectId) {
    return subjects.find(subject => subject.id === subjectId);
}

function getSubjectName(subjectId) {
    const subject = getSubject(subjectId);

    return subject ? subject.name : "Unknown Subject";
}

function isOverdue(task) {
    return !task.completed &&
        task.deadline < getToday();
}

function isDueSoon(task) {
    if (task.completed) return false;

    const today = new Date(getToday() + "T00:00:00");
    const deadline = new Date(task.deadline + "T00:00:00");

    const difference = Math.round(
        (deadline - today) / (1000 * 60 * 60 * 24)
    );

    return difference >= 0 && difference <= 7;
}

function getDateLabel(task) {
    if (task.completed) {
        return "Completed";
    }

    if (isOverdue(task)) {
        return "Overdue";
    }

    if (task.deadline === getToday()) {
        return "Due today";
    }

    return formatDate(task.deadline);
}

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


// =============================================
// 3. PAGE NAVIGATION
// =============================================

const views = document.querySelectorAll(".view");
const navLinks = document.querySelectorAll(".nav-link[data-view]");

const breadcrumbCurrent = document.getElementById("breadcrumbCurrent");

const pageNames = {
    dashboard: "Dashboard",
    tasks: "All tasks",
    deadlines: "Deadlines",
    subjects: "My subjects",
    settings: "Data & settings",
    "subject-detail": "Subject details"
};

function showView(viewName) {

    views.forEach(view => {
        view.classList.remove("active");
    });

    const selectedView = document.getElementById(
        `view-${viewName}`
    );

    if (!selectedView) return;

    selectedView.classList.add("active");

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.view === viewName
        );
    });

    breadcrumbCurrent.textContent =
        pageNames[viewName] || "StudyFlow";

    document.getElementById("sidebar").classList.remove("open");

    renderAll();
}

navLinks.forEach(link => {
    link.addEventListener("click", () => {
        showView(link.dataset.view);
    });
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        showView(button.dataset.goto);
    });
});

document.getElementById("menuToggle")
    .addEventListener("click", () => {

        document.getElementById("sidebar")
            .classList.toggle("open");
    });


// =============================================
// 4. MODAL FUNCTIONS
// =============================================

function openModal(id) {
    const modal = document.getElementById(id);

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

function closeModal(id) {
    const modal = document.getElementById(id);

    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        closeModal(button.dataset.close);
    });
});

document.querySelectorAll(".modal-backdrop").forEach(backdrop => {

    backdrop.addEventListener("click", event => {

        if (event.target === backdrop) {
            closeModal(backdrop.id);
        }

    });

});


// =============================================
// 5. SUBJECT MANAGEMENT
// =============================================

const subjectForm = document.getElementById("subjectForm");

function openSubjectModal(subjectId = null) {

    subjectForm.reset();

    document.getElementById("subjectId").value =
        subjectId || "";

    document.getElementById("subjectModalTitle").textContent =
        subjectId ? "Edit subject" : "Add a subject";

    const subject = subjects.find(
        item => item.id === subjectId
    );

    if (subject) {

        document.getElementById("subjectName").value =
            subject.name;

        const colorInput = document.querySelector(
            `input[name="subjectColor"][value="${subject.color}"]`
        );

        if (colorInput) {
            colorInput.checked = true;
        }
    }

    openModal("subjectModal");
}

document.getElementById("sidebarAddSubject")
    .addEventListener("click", () => {
        openSubjectModal();
    });

document.getElementById("subjectsAddSubject")
    .addEventListener("click", () => {
        openSubjectModal();
    });

subjectForm.addEventListener("submit", event => {

    event.preventDefault();

    const id = document.getElementById("subjectId").value;

    const name = document.getElementById("subjectName")
        .value.trim();

    const color = document.querySelector(
        'input[name="subjectColor"]:checked'
    ).value;

    if (!name) return;

    if (id) {

        const subject = subjects.find(item => item.id === id);

        if (!subject) return;

        subject.name = name;
        subject.color = color;

        showToast("Subject updated successfully!");

    } else {

        subjects.push({
            id: generateId(),
            name,
            color,
            createdAt: new Date().toISOString()
        });

        showToast("Subject added successfully!");
    }

    saveData();

    closeModal("subjectModal");

    renderAll();
});

function editSubject(id) {
    openSubjectModal(id);
}

function deleteSubject(id) {

    const hasTasks = tasks.some(
        task => task.subjectId === id
    );

    if (hasTasks) {
        showToast("Delete or reassign this subject's tasks first.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this subject?"
    );

    if (!confirmed) return;

    subjects = subjects.filter(
        subject => subject.id !== id
    );

    saveData();

    showToast("Subject deleted.");

    showView("subjects");
}

function renderSidebarSubjects() {

    const container =
        document.getElementById("sidebarSubjects");

    if (subjects.length === 0) {

        container.innerHTML = `
            <p class="muted tiny sidebar-empty">
                Your subjects will appear here.
            </p>
        `;

        return;
    }

    container.innerHTML = subjects.map(subject => `

        <button class="sidebar-subject"
            onclick="openSubjectDetail('${subject.id}')">

            <span class="subject-dot"
                style="background:${escapeHTML(subject.color)}">
            </span>

            ${escapeHTML(subject.name)}

        </button>

    `).join("");
}

function createSubjectCard(subject) {

    const subjectTasks = tasks.filter(
        task => task.subjectId === subject.id
    );

    const completed = subjectTasks.filter(
        task => task.completed
    ).length;

    const total = subjectTasks.length;

    const progress = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    return `
        <article class="subject-card"
            onclick="openSubjectDetail('${subject.id}')">

            <div class="subject-card-top">

                <span class="subject-color-mark"
                    style="background:${escapeHTML(subject.color)}20;
                    color:${escapeHTML(subject.color)}">

                    ▤

                </span>

                <span class="subject-menu">•••</span>

            </div>

            <h3>${escapeHTML(subject.name)}</h3>

            <p>${total} task${total === 1 ? "" : "s"}</p>

            <div class="subject-progress">
                <span style="
                    width:${progress}%;
                    background:${escapeHTML(subject.color)};
                "></span>
            </div>

            <div class="subject-progress-meta">
                <span>${completed} completed</span>
                <span>${progress}%</span>
            </div>

        </article>
    `;
}

function renderSubjects() {

    const dashboardContainer =
        document.getElementById("dashboardSubjects");

    const subjectsContainer =
        document.getElementById("subjectsGrid");

    if (subjects.length === 0) {

        const empty = `
            <div class="empty-state">
                <div class="empty-icon">▤</div>
                <strong>No subjects yet</strong>
                <p>Add your first subject to get started.</p>
            </div>
        `;

        dashboardContainer.innerHTML = empty;
        subjectsContainer.innerHTML = empty;

        return;
    }

    dashboardContainer.innerHTML = subjects
        .slice(0, 3)
        .map(createSubjectCard)
        .join("");

    subjectsContainer.innerHTML = subjects
        .map(subject => `
            <div>
                ${createSubjectCard(subject)}

                <div style="display:flex;gap:7px;margin-top:7px">
                    <button class="mini-action"
                        onclick="event.stopPropagation();editSubject('${subject.id}')">
                        ✎ Edit
                    </button>

                    <button class="mini-action"
                        onclick="event.stopPropagation();deleteSubject('${subject.id}')">
                        × Delete
                    </button>
                </div>
            </div>
        `)
        .join("");
}


// =============================================
// 6. TASK MANAGEMENT
// =============================================

const taskForm = document.getElementById("taskForm");

function openTaskModal(taskId = null, subjectId = null) {

    if (subjects.length === 0) {

        showToast("Please create a subject first.");

        showView("subjects");

        return;
    }

    taskForm.reset();

    document.getElementById("taskId").value =
        taskId || "";

    document.getElementById("taskModalTitle").textContent =
        taskId ? "Edit task" : "Add a task";

    renderTaskSubjectOptions();

    const task = tasks.find(
        item => item.id === taskId
    );

    if (task) {

        document.getElementById("taskTitle").value =
            task.title;

        document.getElementById("taskSubject").value =
            task.subjectId;

        document.getElementById("taskDeadline").value =
            task.deadline;

        document.getElementById("taskPriority").value =
            task.priority;

        document.getElementById("taskDescription").value =
            task.description || "";

    } else {

        document.getElementById("taskSubject").value =
            subjectId || "";

        document.getElementById("taskDeadline").value =
            getToday();
    }

    openModal("taskModal");
}

function renderTaskSubjectOptions() {

    const select = document.getElementById("taskSubject");

    select.innerHTML = `
        <option value="">Choose a subject</option>

        ${subjects.map(subject => `
            <option value="${subject.id}">
                ${escapeHTML(subject.name)}
            </option>
        `).join("")}
    `;
}

// Open task modal buttons

[
    "topAddTask",
    "dashboardAddTask",
    "tasksAddTask",
    "subjectAddTask"
].forEach(id => {

    document.getElementById(id)
        .addEventListener("click", () => {

            openTaskModal(
                null,
                id === "subjectAddTask" ? currentSubjectId : null
            );

        });

});

taskForm.addEventListener("submit", event => {

    event.preventDefault();

    const id = document.getElementById("taskId").value;

    const title = document.getElementById("taskTitle")
        .value.trim();

    const subjectId =
        document.getElementById("taskSubject").value;

    const deadline =
        document.getElementById("taskDeadline").value;

    const priority =
        document.getElementById("taskPriority").value;

    const description =
        document.getElementById("taskDescription").value.trim();

    if (!title || !subjectId || !deadline) {
        showToast("Please complete all required fields.");
        return;
    }

    if (!getSubject(subjectId)) {
        showToast("Please select a valid subject.");
        return;
    }

    if (id) {

        const task = tasks.find(item => item.id === id);

        if (!task) return;

        task.title = title;
        task.subjectId = subjectId;
        task.deadline = deadline;
        task.priority = priority;
        task.description = description;

        showToast("Task updated successfully!");

    } else {

        tasks.push({

            id: generateId(),

            title,
            subjectId,
            deadline,
            priority,
            description,

            completed: false,

            createdAt: new Date().toISOString()

        });

        showToast("Task added successfully!");
    }

    saveData();

    closeModal("taskModal");

    renderAll();
});

function editTask(id) {
    openTaskModal(id);
}

function deleteTask(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    tasks = tasks.filter(task => task.id !== id);

    saveData();

    showToast("Task deleted.");

    renderAll();
}

function toggleTask(id) {

    const task = tasks.find(
        item => item.id === id
    );

    if (!task) return;

    task.completed = !task.completed;

    saveData();

    showToast(
        task.completed
            ? "Task completed!"
            : "Task marked as pending."
    );

    renderAll();
}


// =============================================
// 7. TASK HTML
// =============================================

function createTaskHTML(task) {

    const subject = getSubject(task.subjectId);

    const subjectColor = subject
        ? subject.color
        : "#64748b";

    const dateClass = isOverdue(task)
        ? "overdue"
        : task.deadline === getToday()
            ? "today"
            : "";

    return `

        <div class="task-row ${task.completed ? "is-complete" : ""}">

            <input
                type="checkbox"
                class="task-check"
                ${task.completed ? "checked" : ""}
                onchange="toggleTask('${task.id}')"
                aria-label="Mark ${escapeHTML(task.title)} as completed"
            >

            <div class="task-main">

                <div class="task-title">
                    ${escapeHTML(task.title)}
                </div>

                <div class="task-meta">

                    <span class="subject-tag">

                        <i class="subject-dot"
                            style="background:${escapeHTML(subjectColor)}">
                        </i>

                        ${escapeHTML(getSubjectName(task.subjectId))}

                    </span>

                    <span class="priority ${escapeHTML(task.priority)}">
                        ${escapeHTML(task.priority)}
                    </span>

                    ${task.description
                        ? `<span>${escapeHTML(task.description)}</span>`
                        : ""
                    }

                </div>

            </div>

            <span class="task-date ${dateClass}">
                ${getDateLabel(task)}
            </span>

            <div class="task-actions">

                <button class="mini-action"
                    onclick="editTask('${task.id}')"
                    title="Edit task">
                    ✎
                </button>

                <button class="mini-action"
                    onclick="deleteTask('${task.id}')"
                    title="Delete task">
                    ×
                </button>

            </div>

        </div>

    `;
}


// =============================================
// 8. DASHBOARD
// =============================================

function renderDashboard() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    const dueSoon = tasks.filter(
        isDueSoon
    ).length;

    const overdue = tasks.filter(
        isOverdue
    ).length;

    document.getElementById("statTotal").textContent =
        total;

    document.getElementById("statCompleted").textContent =
        completed;

    document.getElementById("statSoon").textContent =
        dueSoon;

    document.getElementById("statOverdue").textContent =
        overdue;

    document.getElementById("navTaskCount").textContent =
        pending;

    // Progress calculation

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("progressPercent")
        .textContent = `${percentage}%`;

    document.getElementById("progressRing")
        .style.background = `
            conic-gradient(
                #347fc1 ${percentage}%,
                #edf1f6 ${percentage}%
            )
        `;

    document.getElementById("legendDone").textContent =
        completed;

    document.getElementById("legendPending").textContent =
        pending;

    // Upcoming tasks

    const upcoming = tasks
        .filter(task => !task.completed)
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 5);

    const container =
        document.getElementById("upcomingTasks");

    if (upcoming.length === 0) {

        container.innerHTML = emptyState(
            "You're all caught up!",
            "You don't have any pending tasks."
        );

        return;
    }

    container.innerHTML = upcoming
        .map(createTaskHTML)
        .join("");
}


// =============================================
// 9. ALL TASKS + SEARCH + FILTER
// =============================================

function renderAllTasks() {

    const container =
        document.getElementById("allTasksList");

    const search = document.getElementById("taskSearch")
        .value.toLowerCase().trim();

    const subjectFilter =
        document.getElementById("taskSubjectFilter").value;

    const statusFilter =
        document.getElementById("taskStatusFilter").value;

    let filteredTasks = [...tasks];

    // Search by title or subject

    if (search) {

        filteredTasks = filteredTasks.filter(task => {

            return task.title.toLowerCase().includes(search) ||
                getSubjectName(task.subjectId)
                    .toLowerCase().includes(search);

        });
    }

    // Filter by subject

    if (subjectFilter !== "all") {

        filteredTasks = filteredTasks.filter(
            task => task.subjectId === subjectFilter
        );
    }

    // Filter by status

    if (statusFilter === "pending") {

        filteredTasks = filteredTasks.filter(
            task => !task.completed && !isOverdue(task)
        );

    } else if (statusFilter === "completed") {

        filteredTasks = filteredTasks.filter(
            task => task.completed
        );

    } else if (statusFilter === "overdue") {

        filteredTasks = filteredTasks.filter(
            isOverdue
        );
    }

    // Sort by deadline

    filteredTasks.sort((a, b) =>
        a.deadline.localeCompare(b.deadline)
    );

    if (filteredTasks.length === 0) {

        container.innerHTML = emptyState(
            "No tasks found",
            "Try adding a task or changing your filters."
        );

        return;
    }

    container.innerHTML = filteredTasks
        .map(createTaskHTML)
        .join("");
}

function renderTaskFilters() {

    const select =
        document.getElementById("taskSubjectFilter");

    const currentValue = select.value;

    select.innerHTML = `
        <option value="all">All subjects</option>

        ${subjects.map(subject => `
            <option value="${subject.id}">
                ${escapeHTML(subject.name)}
            </option>
        `).join("")}
    `;

    if (
        [...select.options].some(
            option => option.value === currentValue
        )
    ) {
        select.value = currentValue;
    }
}

document.getElementById("taskSearch")
    .addEventListener("input", renderAllTasks);

document.getElementById("taskSubjectFilter")
    .addEventListener("change", renderAllTasks);

document.getElementById("taskStatusFilter")
    .addEventListener("change", renderAllTasks);


// =============================================
// 10. DEADLINE PAGE
// =============================================

function renderDeadlines() {

    const pendingTasks = tasks.filter(
        task => !task.completed
    );

    const todayTasks = pendingTasks.filter(
        task => task.deadline === getToday()
    );

    const overdueTasks = pendingTasks.filter(
        isOverdue
    );

    const upcomingTasks = pendingTasks.filter(
        task => task.deadline > getToday()
    );

    document.getElementById("deadlineSummary").innerHTML = `

        <div class="deadline-box">
            <span>Due today</span>
            <strong>${todayTasks.length}</strong>
        </div>

        <div class="deadline-box">
            <span>Upcoming</span>
            <strong>${upcomingTasks.length}</strong>
        </div>

        <div class="deadline-box">
            <span>Overdue</span>
            <strong>${overdueTasks.length}</strong>
        </div>

    `;

    const sortedTasks = [...pendingTasks].sort(
        (a, b) => a.deadline.localeCompare(b.deadline)
    );

    const container =
        document.getElementById("deadlineTasks");

    if (sortedTasks.length === 0) {

        container.innerHTML = emptyState(
            "No pending deadlines",
            "All your tasks are completed!"
        );

        return;
    }

    container.innerHTML = sortedTasks
        .map(createTaskHTML)
        .join("");
}


// =============================================
// 11. SUBJECT DETAIL PAGE
// =============================================

function openSubjectDetail(id) {

    const subject = getSubject(id);

    if (!subject) return;

    currentSubjectId = id;

    const subjectTasks = tasks.filter(
        task => task.subjectId === id
    );

    const completed = subjectTasks.filter(
        task => task.completed
    ).length;

    const progress = subjectTasks.length === 0
        ? 0
        : Math.round(
            completed / subjectTasks.length * 100
        );

    document.getElementById("subjectDetailHeader").innerHTML = `

        <div class="subject-detail-hero">

            <span class="subject-color-mark"
                style="
                    background:${escapeHTML(subject.color)}20;
                    color:${escapeHTML(subject.color)};
                ">
                ▤
            </span>

            <div>
                <h1>${escapeHTML(subject.name)}</h1>

                <p>
                    ${subjectTasks.length} total tasks ·
                    ${completed} completed ·
                    ${progress}% progress
                </p>
            </div>

        </div>

    `;

    const container =
        document.getElementById("subjectTasks");

    const sortedTasks = [...subjectTasks].sort(
        (a, b) => a.deadline.localeCompare(b.deadline)
    );

    if (sortedTasks.length === 0) {

        container.innerHTML = emptyState(
            "No tasks for this subject",
            "Add a task to start tracking your progress."
        );

    } else {

        container.innerHTML = sortedTasks
            .map(createTaskHTML)
            .join("");
    }

    showView("subject-detail");
}

document.getElementById("backToSubjects")
    .addEventListener("click", () => {

        showView("subjects");

    });


// =============================================
// 12. DATA & SETTINGS
// =============================================

// Export data

document.getElementById("exportData")
    .addEventListener("click", () => {

        const backup = {

            app: "StudyFlow",

            version: 1,

            exportedAt: new Date().toISOString(),

            subjects,

            tasks

        };

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "studyflow-backup.json";

        link.click();

        URL.revokeObjectURL(url);

        showToast("Backup exported successfully!");
    });


// Import data

document.getElementById("importFile")
    .addEventListener("change", async event => {

        const file = event.target.files[0];

        if (!file) return;

        try {

            const text = await file.text();

            const backup = JSON.parse(text);

            if (
                !backup ||
                !Array.isArray(backup.subjects) ||
                !Array.isArray(backup.tasks)
            ) {
                throw new Error("Invalid backup file.");
            }

            const validSubjects = backup.subjects.every(
                subject =>
                    typeof subject.id === "string" &&
                    typeof subject.name === "string"
            );

            const validTasks = backup.tasks.every(
                task =>
                    typeof task.id === "string" &&
                    typeof task.title === "string" &&
                    typeof task.subjectId === "string" &&
                    typeof task.deadline === "string" &&
                    typeof task.completed === "boolean"
            );

            if (!validSubjects || !validTasks) {
                throw new Error("Invalid backup data.");
            }

            const confirmed = confirm(
                "Importing this backup will replace your current subjects and tasks. Continue?"
            );

            if (!confirmed) return;

            subjects = backup.subjects;
            tasks = backup.tasks;

            saveData();

            showToast("Backup imported successfully!");

            showView("dashboard");

        } catch (error) {

            alert(
                "Unable to import this file. Please select a valid StudyFlow backup."
            );

        } finally {

            event.target.value = "";

        }

    });


// Clear all data

document.getElementById("clearData")
    .addEventListener("click", () => {

        const confirmed = confirm(
            "Are you sure? This will permanently delete all your subjects and tasks."
        );

        if (!confirmed) return;

        tasks = [];
        subjects = [];

        saveData();

        currentSubjectId = null;

        showToast("All data has been cleared.");

        showView("dashboard");
    });




// =============================================
// 13. EMPTY STATE
// =============================================

function emptyState(title, description) {

    return `

        <div class="empty-state">

            <div class="empty-icon">✦</div>

            <strong>${escapeHTML(title)}</strong>

            <p>${escapeHTML(description)}</p>

        </div>

    `;
}


// =============================================
// 14. DATE DISPLAY
// =============================================

function renderDate() {

    const today = new Date();

    const formattedDate = today.toLocaleDateString(
        "en-US",
        {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        }
    );

    document.getElementById("todayLabel")
        .textContent = formattedDate;

    document.getElementById("welcomeDate")
        .textContent = formattedDate.toUpperCase();
}

// =============================================
// 15. Change User Name
// =============================================

const username = document.querySelector(".username");
const savedUsername = localStorage.getItem(USERNAME_KEY)
if (savedUsername && username) {
    username.textContent = savedUsername;
}

function changeUser(){
    const userPopup = document.createElement("div");
    const newUserInput = document.createElement("input");
    const saveUserBtn = document.createElement("button");
    const cancelBtn = document.createElement("button");

    newUserInput.type = "text";
    newUserInput.placeholder = "Enter new name: ";
    userPopup.classList.add("user-popup");
    saveUserBtn.textContent = "Save";
    cancelBtn.textContent  = "Cancel"

    document.body.appendChild(userPopup);
    userPopup.appendChild(newUserInput);
    userPopup.appendChild(saveUserBtn);
    userPopup.appendChild(cancelBtn);
   
    

    saveUserBtn.addEventListener("click", ()=>{
        const newUser = newUserInput.value.trim();
        if(newUser === ""){
            return;
        }
        username.textContent = newUser
        saveData();
        userPopup.remove();
    });

    cancelBtn.addEventListener("click", ()=>{
        userPopup.remove();
    })

}
username.addEventListener("click", changeUser);
// =============================================
// 16. RENDER EVERYTHING
// =============================================

function renderAll() {

    renderDate();

    renderDashboard();

    renderTaskFilters();

    renderAllTasks();

    renderDeadlines();

    renderSubjects();

    renderSidebarSubjects();
}


// =============================================
// 16. INITIALIZE APPLICATION
// =============================================

renderAll();

showView("dashboard");

console.log("StudyFlow initialized successfully!");

function loadName(){
    const workspaceName = document.querySelector(".sidebar-label");
    const breadcrumb = document.querySelector(".workspace-breadcrumb");
workspaceName.textContent = `${savedUsername}'s Workspace`
breadcrumb.textContent = `${savedUsername}'s Workspace`
}
loadName();