import { loadTasks, saveTasks } from './storage.js';

const CATEGORIES = ['Study', 'Personal', 'Meeting', 'Work', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const RECENT_COMPLETION_DAYS = 3;

export function setupTasks() {
  const form = document.querySelector('#task-form');
  if (!form) return;

  let tasks = loadTasks();
  let editingTaskId = null;
  let activeFilter = 'all';

  const titleInput = document.querySelector('#task-title');
  const quickTitleInput = document.querySelector('#task-quick-title');
  const descriptionInput = document.querySelector('#task-description');
  const categoryInput = document.querySelector('#task-category');
  const dueDateInput = document.querySelector('#task-due-date');
  const priorityInput = document.querySelector('#task-priority');
  const formMessage = document.querySelector('#task-form-message');
  const submitButton = document.querySelector('#task-submit');
  const cancelButton = document.querySelector('#task-cancel');
  const openButton = document.querySelector('#task-open');
  const taskModal = document.querySelector('#task-modal');
  const modalHeading = document.querySelector('#task-modal-heading');
  const closeButton = document.querySelector('#task-modal-close');
  const tabs = document.querySelector('#task-tabs');
  const filters = document.querySelector('#task-filters');
  const groups = document.querySelector('#task-groups');

  function renderTasks() {
    const today = getTodayKey();
    const categoryFilter = document.querySelector('#task-filter-category').value;
    const priorityFilter = document.querySelector('#task-filter-priority').value;
    // Keep old completions saved, but show only the past 3 days in the visible lists.
    const recentTasks = tasks.filter(isRecentCompletion);
    const visibleTasks = recentTasks.filter(task => {
      const matchesCategory = categoryFilter === 'all' || task.category === categoryFilter;
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      return matchesCategory && matchesPriority;
    });

    const taskCounts = {
      all: recentTasks.length,
      today: tasks.filter(task => !task.completed && task.dueDate && task.dueDate <= today).length,
      upcoming: tasks.filter(task => !task.completed && task.dueDate > today).length,
      completed: recentTasks.filter(task => task.completed).length
    };
    const tabLabels = { all: 'Your tasks', today: 'Today', upcoming: 'Upcoming', completed: 'Completed' };

    const tasksForTab = visibleTasks.filter(task => {
      if (activeFilter === 'today') return !task.completed && task.dueDate && task.dueDate <= today;
      if (activeFilter === 'upcoming') return !task.completed && task.dueDate > today;
      if (activeFilter === 'completed') return task.completed;
      return true;
    });

    tabs.querySelectorAll('[data-task-filter]').forEach(button => {
      const isSelected = button.dataset.taskFilter === activeFilter;
      button.classList.toggle('selected', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
    Object.entries(taskCounts).forEach(([filterName, count]) => {
      setText(`#task-count-${filterName}`, count);
    });

    setText('#task-list-heading', tabLabels[activeFilter]);
    setText('#task-visible-count', `${tasksForTab.length} ${tasksForTab.length === 1 ? 'task' : 'tasks'}`);
    groups.innerHTML = tasksForTab.length
      ? tasksForTab.map(task => makeTaskMarkup(task)).join('')
      : `<p class="task-empty">${getEmptyMessage()}</p>`;
  }

  function makeTaskMarkup(task) {
    const isOverdue = !task.completed && task.dueDate && task.dueDate < getTodayKey();
    const dueLabel = task.dueDate
      ? task.dueDate === getTodayKey() ? 'Today' : formatTaskDate(task.dueDate)
      : 'No due date';
    const safeId = escapeHtml(task.id);
    const safeTitle = escapeHtml(task.title);
    const priorityClass = `priority-${task.priority.toLowerCase()}`;
    const completedClass = task.completed ? ' task-is-complete' : '';
    const overdueClass = isOverdue ? ' task-is-overdue' : '';

    return `
      <article class="task-item${completedClass}${overdueClass}">
        <label class="task-check">
          <input type="checkbox" data-task-toggle="${safeId}" ${task.completed ? 'checked' : ''}>
          <span class="visually-hidden">${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${safeTitle}</span>
        </label>
        <div class="task-copy">
          <div class="task-title-row">
            <h3>${safeTitle}</h3>
            <span class="task-priority ${priorityClass}" title="${task.priority} priority"><span></span>${task.priority}</span>
          </div>
          ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
          <div class="task-meta">
            <span>${task.category}</span>
            <span>${isOverdue ? 'Overdue · ' : ''}${escapeHtml(dueLabel)}</span>
          </div>
        </div>
        <details class="task-menu">
          <summary aria-label="More actions for ${safeTitle}" title="More actions">···</summary>
          <div class="task-menu-options">
            <button type="button" data-task-action="edit" data-task-id="${safeId}">Edit</button>
            <button type="button" data-task-action="delete" data-task-id="${safeId}">Delete</button>
          </div>
        </details>
      </article>`;
  }

  function getEmptyMessage() {
    if (document.querySelector('#task-filter-category').value !== 'all'
      || document.querySelector('#task-filter-priority').value !== 'all') {
      return 'No tasks match these filters.';
    }
    const messages = {
      all: 'Your list is clear. Add a task when something comes to mind.',
      today: 'Nothing due today. You have room to breathe.',
      upcoming: 'Nothing upcoming yet.',
      completed: 'Tasks completed in the past 3 days will appear here.'
    };
    return messages[activeFilter];
  }

  function openTaskForm() {
    form.reset();
    editingTaskId = null;
    titleInput.value = quickTitleInput.value.trim();
    categoryInput.value = 'Study';
    priorityInput.value = 'Medium';
    modalHeading.textContent = 'Add a task';
    submitButton.textContent = 'Add task';
    formMessage.textContent = '';
    taskModal.hidden = false;
    titleInput.focus();
  }

  function resetEditor(clearQuickTitle = false) {
    form.reset();
    editingTaskId = null;
    categoryInput.value = 'Study';
    priorityInput.value = 'Medium';
    modalHeading.textContent = 'Add a task';
    submitButton.textContent = 'Add task';
    taskModal.hidden = true;
    formMessage.textContent = '';
    if (clearQuickTitle) quickTitleInput.value = '';
  }

  function startEditing(task) {
    editingTaskId = task.id;
    quickTitleInput.value = '';
    titleInput.value = task.title;
    descriptionInput.value = task.description;
    categoryInput.value = task.category;
    dueDateInput.value = task.dueDate;
    priorityInput.value = task.priority;
    taskModal.hidden = false;
    modalHeading.textContent = 'Edit task';
    submitButton.textContent = 'Save changes';
    formMessage.textContent = '';
    titleInput.focus();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (!title) {
      formMessage.textContent = 'Please enter a task title.';
      titleInput.focus();
      return;
    }

    const taskDetails = {
      title,
      description: descriptionInput.value.trim(),
      category: CATEGORIES.includes(categoryInput.value) ? categoryInput.value : 'Other',
      dueDate: dueDateInput.value,
      priority: PRIORITIES.includes(priorityInput.value) ? priorityInput.value : 'Medium'
    };

    const previousTasks = tasks.map(task => ({ ...task }));
    if (editingTaskId) {
      const task = tasks.find(item => item.id === editingTaskId);
      if (task) Object.assign(task, taskDetails);
    } else {
      tasks.push({
        id: crypto.randomUUID(),
        ...taskDetails,
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      });
    }

    if (!saveTasks(tasks)) {
      tasks = previousTasks;
      renderTasks();
      formMessage.textContent = 'Could not save this task. Please try again.';
      return;
    }

    resetEditor(true);
    // Show the saved item immediately even if the user was viewing another filter.
    activeFilter = 'all';
    document.querySelector('#task-filter-category').value = 'all';
    document.querySelector('#task-filter-priority').value = 'all';
    renderTasks();
  });

  quickTitleInput.addEventListener('click', openTaskForm);
  quickTitleInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      openTaskForm();
    }
  });
  openButton.addEventListener('click', openTaskForm);
  cancelButton.addEventListener('click', resetEditor);
  closeButton.addEventListener('click', resetEditor);
  taskModal.addEventListener('click', event => {
    if (event.target === taskModal) resetEditor();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !taskModal.hidden) resetEditor();
  });
  filters.addEventListener('change', renderTasks);
  tabs.addEventListener('click', event => {
    const button = event.target.closest('[data-task-filter]');
    if (!button) return;
    activeFilter = button.dataset.taskFilter;
    renderTasks();
  });

  groups.addEventListener('change', event => {
    const checkbox = event.target.closest('[data-task-toggle]');
    if (!checkbox) return;

    const task = tasks.find(item => item.id === checkbox.dataset.taskToggle);
    if (!task) return;

    const wasCompleted = task.completed;
    const previousCompletedAt = task.completedAt;
    task.completed = checkbox.checked;
    task.completedAt = checkbox.checked ? new Date().toISOString() : null;
    if (!saveTasks(tasks)) {
      task.completed = wasCompleted;
      task.completedAt = previousCompletedAt;
      formMessage.textContent = 'Could not save that change. Please try again.';
    } else {
      formMessage.textContent = '';
    }
    renderTasks();
  });

  groups.addEventListener('click', event => {
    const button = event.target.closest('[data-task-action]');
    if (!button) return;

    const task = tasks.find(item => item.id === button.dataset.taskId);
    if (!task) return;

    if (button.dataset.taskAction === 'edit') {
      button.closest('.task-menu').open = false;
      startEditing(task);
      return;
    }

    const shouldDelete = window.confirm(`Permanently delete “${task.title}”?`);
    if (!shouldDelete) return;

    const removedIndex = tasks.findIndex(item => item.id === task.id);
    tasks.splice(removedIndex, 1);
    if (!saveTasks(tasks)) {
      tasks.splice(removedIndex, 0, task);
      formMessage.textContent = 'Could not delete that task. Please try again.';
    }
    renderTasks();
  });

  resetEditor();
  renderTasks();
}

function getTodayKey() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isRecentCompletion(task) {
  if (!task.completed) return true;

  // Older saved tasks have no completion date, so use their creation date as a fallback.
  const completionTime = Date.parse(task.completedAt || task.createdAt);
  const ageInDays = (Date.now() - completionTime) / (24 * 60 * 60 * 1000);
  return Number.isFinite(completionTime) && ageInDays >= 0 && ageInDays <= RECENT_COMPLETION_DAYS;
}

function formatTaskDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}
