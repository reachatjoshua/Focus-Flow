// app.js is the connection point between the HTML pages and the feature modules.
// Each import below brings in a function or value that this file coordinates.
import { loadData, saveData } from './storage.js';
import { renderSubjects, SUBJECT_COLORS } from './subjects.js';
import { renderHistory } from './history.js';
import { renderStatistics } from './statistics.js';
import { createTimer } from './timer.js';
import { createPomodoroTimer } from './pomodoro.js';
import { setupProfileFeatures } from './profile.js';
import { setupGoals } from './goals.js';
import { setupTasks } from './tasks.js';
import { setupResources } from './resources.js';

const data = loadData();
const currentPage = document.body.dataset.page;
const pageTitles = {
  dashboard: 'Overview',
  timer: 'Focus timer',
  subjects: 'My subjects',
  tasks: 'Tasks',
  history: 'Study history',
  statistics: 'Statistics',
  settings: 'Settings',
  resources: 'Resources'
};

let selectedColor = SUBJECT_COLORS[0];
let timer;
let pomodoroTimer;
let goalTracker;

function refreshPage() {
  // Data flows from here into the module for the current page.
  // After rendering, saveData writes the same shared object back to localStorage.
  if (currentPage === 'subjects') {
    renderSubjects(data, openSubjectModal);
  }

  if (currentPage === 'dashboard' || currentPage === 'history') {
    renderHistory(data);
  }

  if (['dashboard', 'timer', 'statistics'].includes(currentPage)) {
    renderStatistics(data);
  }

  timer?.refreshSubjects();
  goalTracker?.render();
  // The Tasks page owns a separate localStorage key and does not write study data.
  if (currentPage !== 'tasks' && currentPage !== 'resources') saveData(data);
}

function openSubjectModal(subjectId = null) {
  const subject = data.subjects.find(item => item.id === subjectId);
  const isEditing = Boolean(subject);

  document.querySelector('#subject-id').value = subject?.id || '';
  document.querySelector('#subject-name').value = subject?.name || '';
  document.querySelector('#modal-title').textContent = isEditing ? 'Edit subject' : 'Add a subject';
  document.querySelector('#modal-save').textContent = isEditing ? 'Save changes' : 'Add subject';
  document.querySelector('#form-error').textContent = '';

  selectedColor = subject?.color || SUBJECT_COLORS[0];
  renderColorChoices();
  document.querySelector('#subject-modal').hidden = false;
  document.querySelector('#subject-name').focus();
}

function renderColorChoices() {
  const colorPicker = document.querySelector('#color-options');
  colorPicker.innerHTML = SUBJECT_COLORS.map((color, index) => {
    const isSelected = color === selectedColor;
    return `
      <button type="button" class="color-choice ${isSelected ? 'selected' : ''}"
        style="background:${color}" data-color="${color}"
        aria-label="Colour ${index + 1}" aria-pressed="${isSelected}"></button>`;
  }).join('');

  colorPicker.querySelectorAll('.color-choice').forEach(button => {
    button.addEventListener('click', () => {
      selectedColor = button.dataset.color;
      renderColorChoices();
    });
  });
}

function closeSubjectModal() {
  const modal = document.querySelector('#subject-modal');
  if (!modal) return;
  modal.hidden = true;
  document.querySelector('#subject-form').reset();
}

function saveSubjectFromForm(event) {
  event.preventDefault();

  const name = document.querySelector('#subject-name').value.trim();
  const subjectId = document.querySelector('#subject-id').value;
  const errorMessage = document.querySelector('#form-error');

  if (!name) {
    errorMessage.textContent = 'Please enter a subject name.';
    return;
  }

  const duplicateName = data.subjects.some(subject => {
    const sameName = subject.name.toLocaleLowerCase() === name.toLocaleLowerCase();
    const isDifferentSubject = subject.id !== subjectId;
    return sameName && isDifferentSubject;
  });

  if (duplicateName) {
    errorMessage.textContent = 'A subject with that name already exists.';
    return;
  }

  if (subjectId) {
    const subject = data.subjects.find(item => item.id === subjectId);
    if (subject) Object.assign(subject, { name, color: selectedColor });
  } else {
    data.subjects.push({ id: crypto.randomUUID(), name, color: selectedColor });
  }

  closeSubjectModal();
  refreshPage();
}

function connectSubjectForm() {
  const form = document.querySelector('#subject-form');
  if (!form) return;

  document.querySelector('#add-subject').addEventListener('click', () => openSubjectModal());
  document.querySelector('#modal-close').addEventListener('click', closeSubjectModal);
  document.querySelector('#modal-cancel').addEventListener('click', closeSubjectModal);
  form.addEventListener('submit', saveSubjectFromForm);

  document.querySelector('#subject-modal').addEventListener('click', event => {
    if (event.target.id === 'subject-modal') closeSubjectModal();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeSubjectModal();
  });
}

function setUpSharedPageElements() {
  document.querySelector('#today-date').textContent = new Date().toLocaleDateString(
    undefined,
    { weekday: 'short', month: 'short', day: 'numeric' }
  );

  document.querySelector('#breadcrumb-current').textContent = pageTitles[currentPage] || 'Overview';

  document.querySelectorAll('[data-page-link]').forEach(link => {
    link.classList.toggle('active', link.dataset.pageLink === currentPage);
  });
}

setUpSharedPageElements();
connectSubjectForm();
setupProfileFeatures({ createDefaultProfile: currentPage !== 'resources' });
goalTracker = setupGoals(data);

if (currentPage === 'tasks') {
  setupTasks();
}

if (currentPage === 'resources') {
  setupResources(data);
}

// The timer page is the only page that needs a running timer object.
if (currentPage === 'timer') {
  timer = createTimer(data, refreshPage);
  pomodoroTimer = createPomodoroTimer(data, refreshPage);
  connectTimerModes();
}

document.addEventListener('focusflow:data-changed', refreshPage);
refreshPage();

function connectTimerModes() {
  const normalButton = document.querySelector('#normal-mode-button');
  const pomodoroButton = document.querySelector('#pomodoro-mode-button');
  const normalView = document.querySelector('#normal-timer-view');
  const pomodoroView = document.querySelector('#pomodoro-view');
  const subjectBlock = document.querySelector('.timer-subject-select-block');
  const normalSubjectSlot = document.querySelector('#normal-subject-slot');
  const pomodoroSubjectSlot = document.querySelector('#pomodoro-subject-slot');

  // Keep one shared subject selector so both timer modes use the same selection.
  normalSubjectSlot.append(subjectBlock);

  function showMode(mode) {
    if (mode === 'pomodoro' && pomodoroView.hidden === false) return;
    if (mode === 'normal' && normalView.hidden === false) return;

    const hasActiveSession = timer.isActive() || pomodoroTimer.isActive();
    if (hasActiveSession) {
      const wantsToReset = window.confirm(
        'A timer is running or paused. Switch modes and reset the unfinished session? Its time will not be saved.'
      );
      if (!wantsToReset) return;
      timer.reset();
      pomodoroTimer.reset();
    }

    const isPomodoro = mode === 'pomodoro';
    (isPomodoro ? pomodoroSubjectSlot : normalSubjectSlot).append(subjectBlock);
    normalView.hidden = isPomodoro;
    pomodoroView.hidden = !isPomodoro;
    normalButton.classList.toggle('selected', !isPomodoro);
    pomodoroButton.classList.toggle('selected', isPomodoro);
    normalButton.setAttribute('aria-selected', String(!isPomodoro));
    pomodoroButton.setAttribute('aria-selected', String(isPomodoro));
    pomodoroTimer.updateSubjectColour();
  }

  normalButton.addEventListener('click', () => showMode('normal'));
  pomodoroButton.addEventListener('click', () => showMode('pomodoro'));
}
