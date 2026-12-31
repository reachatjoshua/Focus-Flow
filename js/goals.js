import { loadGoals, saveGoals } from './storage.js';
import { formatDuration, getTodayKey } from './statistics.js';

const DEFAULT_TARGET_SECONDS = 4 * 60 * 60;
const PRESET_HOURS = [1, 2, 3, 4, 5, 6];

export function setupGoals(data) {
  let goalSettings = loadGoals();

  function renderGoalComponents() {
    const today = getTodayKey();
    const todaySeconds = getSecondsForDate(data.sessions, today);
    const targetSeconds = goalSettings.dailyTargetSeconds;
    const percent = Math.min(100, Math.floor(todaySeconds / targetSeconds * 100));
    const remainingSeconds = Math.max(0, targetSeconds - todaySeconds);
    const streak = getStudyStreak(data.sessions, targetSeconds);

    // The statistics card shows the actual time, capped bar, and remaining time.
    setText('#daily-goal-target', formatDuration(targetSeconds));
    setText('#daily-goal-studied', formatDuration(todaySeconds));
    setText('#daily-goal-remaining', formatDuration(remainingSeconds));
    setText('#daily-goal-percent', `${percent}%`);
    setWidth('#daily-goal-bar', percent);
    setText(
      '#daily-goal-message',
      remainingSeconds === 0
        ? 'Goal completed — great work today!'
        : `${formatDuration(remainingSeconds)} left to reach today’s goal.`
    );
    setText('#daily-streak', String(streak));
    setText('#daily-streak-caption', streak === 1 ? 'day in a row' : 'days in a row');

    renderWeeklyProgress(data.sessions, targetSeconds);
    renderTimerGoalProgress(todaySeconds, targetSeconds, percent);
  }

  connectGoalSettings(() => goalSettings, updatedSettings => {
    goalSettings = updatedSettings;
    renderGoalComponents();
  });

  renderGoalComponents();
  return { render: renderGoalComponents };
}

export function getSecondsForDate(sessions, dateKey) {
  return sessions
    .filter(session => session.date === dateKey)
    .reduce((total, session) => total + session.duration, 0);
}

export function getMondayToSundayDates(referenceDate = new Date()) {
  const daysSinceMonday = (referenceDate.getDay() + 6) % 7;
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - daysSinceMonday
  );

  // Construct each date from calendar parts so daylight-saving changes do not shift a day.
  return Array.from({ length: 7 }, (_, index) => {
    return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
  });
}

export function getStudyStreak(sessions, targetSeconds, referenceDate = new Date()) {
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const todayKey = getTodayKey(today);
  const dateToCheck = getSecondsForDate(sessions, todayKey) >= targetSeconds
    ? today
    : new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

  let streak = 0;
  let checkingDate = dateToCheck;

  while (getSecondsForDate(sessions, getTodayKey(checkingDate)) >= targetSeconds) {
    streak += 1;
    checkingDate = new Date(
      checkingDate.getFullYear(),
      checkingDate.getMonth(),
      checkingDate.getDate() - 1
    );
  }

  return streak;
}

export function getWeeklyProgress(sessions, targetSeconds, referenceDate = new Date()) {
  const days = getMondayToSundayDates(referenceDate).map(date => ({
    date,
    seconds: getSecondsForDate(sessions, getTodayKey(date))
  }));
  const totalSeconds = days.reduce((total, day) => total + day.seconds, 0);
  const daysAtGoal = days.filter(day => day.seconds >= targetSeconds).length;
  return { days, totalSeconds, daysAtGoal };
}

function renderWeeklyProgress(sessions, targetSeconds) {
  const chart = document.querySelector('#weekly-study-chart');
  if (!chart) return;

  const { days, totalSeconds, daysAtGoal } = getWeeklyProgress(sessions, targetSeconds);
  const largestDay = Math.max(targetSeconds, ...days.map(day => day.seconds), 1);

  setText('#weekly-total-time', formatDuration(totalSeconds));
  setText('#weekly-goal-days', `${daysAtGoal} of 7 days`);

  chart.innerHTML = days.map(({ date, seconds }) => {
    const barHeight = seconds === 0 ? 0 : Math.max(8, seconds / largestDay * 100);
    const reachedGoal = seconds >= targetSeconds;
    const dayName = date.toLocaleDateString(undefined, { weekday: 'short' });
    return `
      <div class="weekly-day" aria-label="${dayName}: ${formatDuration(seconds)}${reachedGoal ? ', daily goal reached' : ''}">
        <span class="weekly-day-time">${formatDuration(seconds)}</span>
        <div class="weekly-bar-track">
          <div class="weekly-bar ${reachedGoal ? 'goal-reached' : ''}" style="height:${barHeight}%"></div>
        </div>
        <span class="weekly-day-label">${dayName}</span>
      </div>`;
  }).join('');
}

function renderTimerGoalProgress(todaySeconds, targetSeconds, percent) {
  setText('#timer-goal-today', formatDuration(todaySeconds));
  setText('#timer-goal-target', formatDuration(targetSeconds));
  setText('#timer-goal-percent', `${percent}%`);
  setWidth('#timer-goal-bar', percent);
}

function connectGoalSettings(getSettings, onSaved) {
  const modal = document.querySelector('#goal-settings-modal');
  const presetSelect = document.querySelector('#goal-preset');
  const customFields = document.querySelector('#custom-goal-fields');

  const openGoalEditor = () => {
    document.querySelector('#settings-dropdown').hidden = true;
    document.querySelector('#settings-menu-trigger').setAttribute('aria-expanded', 'false');
    document.querySelector('#profile-dropdown').hidden = true;
    document.querySelector('#profile-avatar').setAttribute('aria-expanded', 'false');
    openGoalSettings(getSettings(), presetSelect, customFields);
    document.querySelector('#goal-settings-error').textContent = '';
    modal.hidden = false;
  };

  document.querySelectorAll('#settings-edit-goal, #goal-settings-open-profile').forEach(button => {
    button.addEventListener('click', openGoalEditor);
  });

  presetSelect.addEventListener('change', () => {
    customFields.hidden = presetSelect.value !== 'custom';
  });

  document.querySelector('#goal-settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const targetSeconds = readGoalSettings(presetSelect);

    if (!targetSeconds) {
      document.querySelector('#goal-settings-error').textContent = 'Choose a target greater than zero and no more than 24 hours.';
      return;
    }

    const newSettings = { dailyTargetSeconds: targetSeconds };
    if (!saveGoals(newSettings)) {
      document.querySelector('#goal-settings-error').textContent = 'The goal could not be saved. Please try again.';
      return;
    }

    modal.hidden = true;
    onSaved(newSettings);
  });

  const closeButton = document.querySelector('#goal-settings-close');
  const cancelButton = document.querySelector('#goal-settings-cancel');
  const closeModal = () => { modal.hidden = true; };

  closeButton.addEventListener('click', closeModal);
  cancelButton.addEventListener('click', closeModal);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeModal();
  });
}

function openGoalSettings(settings, presetSelect, customFields) {
  const targetSeconds = settings.dailyTargetSeconds || DEFAULT_TARGET_SECONDS;
  const targetHours = targetSeconds / 3600;
  const isPreset = PRESET_HOURS.includes(targetHours);

  presetSelect.value = isPreset ? String(targetSeconds) : 'custom';
  customFields.hidden = isPreset;

  if (!isPreset) {
    document.querySelector('#custom-goal-hours').value = String(Math.floor(targetSeconds / 3600));
    document.querySelector('#custom-goal-minutes').value = String(Math.floor(targetSeconds % 3600 / 60));
  }
}

function readGoalSettings(presetSelect) {
  if (presetSelect.value !== 'custom') return Number(presetSelect.value);

  const hours = Number(document.querySelector('#custom-goal-hours').value);
  const minutes = Number(document.querySelector('#custom-goal-minutes').value);
  const targetSeconds = hours * 3600 + minutes * 60;
  return targetSeconds > 0 && targetSeconds <= 24 * 3600 ? targetSeconds : 0;
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function setWidth(selector, percent) {
  const element = document.querySelector(selector);
  if (!element) return;
  const safePercent = Math.min(100, percent);
  element.style.width = `${safePercent}%`;
  element.parentElement.setAttribute('aria-valuenow', String(safePercent));
}
