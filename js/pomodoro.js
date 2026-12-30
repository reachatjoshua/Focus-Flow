import { loadPomodoroSettings, savePomodoroSettings } from './storage.js';
import { getTodayKey } from './statistics.js';

const PHASE_LABELS = {
  focus: 'Focus Session',
  shortBreak: 'Short Break',
  longBreak: 'Long Break'
};

// Pomodoro has its own countdown state, but completed focus time is saved to data.sessions.
export function createPomodoroTimer(data, onFocusSaved) {
  const elements = {
    card: document.querySelector('#pomodoro-card'),
    display: document.querySelector('#pomodoro-display'),
    ring: document.querySelector('#pomodoro-progress-ring'),
    phase: document.querySelector('#pomodoro-phase'),
    subjectName: document.querySelector('#pomodoro-subject-name'),
    sessionNumber: document.querySelector('#pomodoro-session-number'),
    completedCount: document.querySelector('#pomodoro-completed-count'),
    cycleDots: document.querySelector('#pomodoro-cycle-dots'),
    upcoming: document.querySelector('#pomodoro-upcoming'),
    status: document.querySelector('#pomodoro-status'),
    notice: document.querySelector('#pomodoro-notice'),
    noticeText: document.querySelector('#pomodoro-notice-text'),
    startButton: document.querySelector('#pomodoro-start'),
    pauseButton: document.querySelector('#pomodoro-pause'),
    resumeButton: document.querySelector('#pomodoro-resume'),
    resetButton: document.querySelector('#pomodoro-reset'),
    nextButton: document.querySelector('#pomodoro-next'),
    subjectSelect: document.querySelector('#timer-subject'),
    focusInput: document.querySelector('#pomodoro-focus-minutes'),
    shortBreakInput: document.querySelector('#pomodoro-short-break-minutes'),
    longBreakInput: document.querySelector('#pomodoro-long-break-minutes'),
    cycleInput: document.querySelector('#pomodoro-cycle-count'),
    settingsForm: document.querySelector('#pomodoro-settings-form'),
    settingsMessage: document.querySelector('#pomodoro-settings-message'),
    notificationButton: document.querySelector('#pomodoro-notifications-toggle')
  };

  const settings = loadPomodoroSettings();
  let phase = 'focus';
  let nextPhase = null;
  let state = 'idle';
  let selectedSubjectId = elements.subjectSelect.value || null;
  let phaseDurationSeconds = settings.focusMinutes * 60;
  let remainingSeconds = phaseDurationSeconds;
  let deadline = null;
  let intervalId = null;
  let focusSessionsInCycle = 0;
  let completedFocusSessions = 0;

  const circleLength = 2 * Math.PI * 112;
  elements.ring.style.strokeDasharray = `${circleLength}`;

  function getConfiguredDuration(phaseName) {
    if (phaseName === 'focus') return settings.focusMinutes * 60;
    if (phaseName === 'shortBreak') return settings.shortBreakMinutes * 60;
    return settings.longBreakMinutes * 60;
  }

  function getRemainingSeconds() {
    if (state !== 'running') return remainingSeconds;
    return Math.max(0, (deadline - Date.now()) / 1000);
  }

  function getFollowingPhase(phaseName) {
    if (phaseName !== 'focus') return 'focus';
    const focusCountAfterThisSession = focusSessionsInCycle + 1;
    return focusCountAfterThisSession >= settings.focusSessionsBeforeLongBreak
      ? 'longBreak'
      : 'shortBreak';
  }

  function getPhaseDurationLabel(phaseName) {
    return `${getConfiguredDuration(phaseName) / 60} min`;
  }

  function getPhaseName(phaseName) {
    return PHASE_LABELS[phaseName];
  }

  function updateSubjectColour() {
    selectedSubjectId = elements.subjectSelect.value || null;
    const subject = data.subjects.find(item => item.id === selectedSubjectId);
    const subjectColour = subject?.color || '';

    // This colour is applied only to the Pomodoro numbers and their progress ring.
    elements.display.style.color = subjectColour;
    elements.ring.style.stroke = subjectColour;
    elements.subjectName.textContent = subject?.name || 'Choose a subject for your focus session';
  }

  function updateCycleDots() {
    const dotCount = settings.focusSessionsBeforeLongBreak;
    elements.cycleDots.innerHTML = Array.from({ length: dotCount }, (_, index) => {
      const isComplete = index < focusSessionsInCycle;
      return `<span class="pomodoro-cycle-dot ${isComplete ? 'complete' : ''}" aria-hidden="true"></span>`;
    }).join('');
    elements.cycleDots.setAttribute('aria-label', `${focusSessionsInCycle} of ${dotCount} focus sessions completed in this cycle`);
  }

  function getUpcomingPhase() {
    if (state === 'finished' && nextPhase) return nextPhase;
    return getFollowingPhase(phase);
  }

  function updateDisplay() {
    const secondsLeft = Math.ceil(getRemainingSeconds());
    elements.display.textContent = formatPomodoroTime(secondsLeft);
    elements.phase.textContent = getPhaseName(phase);

    if (phase === 'focus') {
      const sessionNumber = Math.min(focusSessionsInCycle + 1, settings.focusSessionsBeforeLongBreak);
      elements.sessionNumber.textContent = `Focus ${sessionNumber} of ${settings.focusSessionsBeforeLongBreak}`;
    } else {
      elements.sessionNumber.textContent = `${focusSessionsInCycle} focus ${focusSessionsInCycle === 1 ? 'session' : 'sessions'} completed`;
    }

    elements.completedCount.textContent = String(completedFocusSessions);
    elements.status.textContent = state === 'running'
      ? 'In progress'
      : state === 'paused'
        ? 'Paused'
        : state === 'finished'
          ? 'Session complete'
          : 'Ready when you are';

    const progress = phaseDurationSeconds > 0
      ? Math.max(0, Math.min(1, 1 - secondsLeft / phaseDurationSeconds))
      : 0;
    elements.ring.style.strokeDashoffset = String(circleLength * (1 - progress));

    const upcoming = getUpcomingPhase();
    elements.upcoming.textContent = `Up next: ${getPhaseName(upcoming)} · ${getPhaseDurationLabel(upcoming)}`;
    elements.startButton.hidden = state !== 'idle';
    elements.pauseButton.disabled = state !== 'running';
    elements.resumeButton.disabled = state !== 'paused';
    elements.resetButton.disabled = state === 'idle';
    elements.nextButton.hidden = state !== 'finished';
    if (state === 'finished' && nextPhase) {
      elements.nextButton.textContent = `Start ${getPhaseName(nextPhase)}`;
    }

    const focusIsActive = phase === 'focus' && (state === 'running' || state === 'paused');
    elements.subjectSelect.disabled = focusIsActive;
    elements.card.classList.toggle('pomodoro-running', state === 'running');

    if (state !== 'running' && intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (state === 'running' && !intervalId) {
      intervalId = setInterval(tick, 250);
    }
  }

  function tick() {
    if (getRemainingSeconds() <= 0) {
      finishPhase();
      return;
    }
    updateDisplay();
  }

  function startPhase() {
    if (state !== 'idle') return;
    if (phase === 'focus' && !elements.subjectSelect.value) {
      showNotice('Select a subject before starting a focus session.', false);
      elements.subjectSelect.focus();
      return;
    }

    selectedSubjectId = elements.subjectSelect.value || null;
    phaseDurationSeconds = getConfiguredDuration(phase);
    remainingSeconds = phaseDurationSeconds;
    deadline = Date.now() + remainingSeconds * 1000;
    state = 'running';
    elements.notice.hidden = true;
    updateSubjectColour();
    updateDisplay();
  }

  function pausePhase() {
    if (state !== 'running') return;
    remainingSeconds = getRemainingSeconds();
    if (remainingSeconds <= 0) {
      finishPhase();
      return;
    }
    state = 'paused';
    updateDisplay();
  }

  function resumePhase() {
    if (state !== 'paused') return;
    deadline = Date.now() + remainingSeconds * 1000;
    state = 'running';
    updateDisplay();
  }

  function finishPhase() {
    // State changes before any callback, so a later interval tick cannot save twice.
    if (state !== 'running') return;
    const finishedPhase = phase;
    state = 'finished';
    remainingSeconds = 0;
    deadline = null;
    nextPhase = getFollowingPhase(finishedPhase);

    let message;
    if (finishedPhase === 'focus') {
      const subject = data.subjects.find(item => item.id === selectedSubjectId);
      const completedAt = new Date();
      const duration = phaseDurationSeconds;

      if (subject) {
        data.sessions.push({
          id: crypto.randomUUID(),
          subjectId: subject.id,
          subjectName: subject.name,
          duration,
          date: getTodayKey(completedAt),
          completedAt: completedAt.toISOString(),
          type: 'pomodoro'
        });
        focusSessionsInCycle += 1;
        completedFocusSessions += 1;
        updateCycleDots();
        message = `Focus session completed! You studied ${subject.name} for ${formatPomodoroTime(duration)}.`;
        onFocusSaved();
      } else {
        message = 'Focus session completed! Select a subject before starting the next focus session.';
      }
    } else {
      message = `${getPhaseName(finishedPhase)} is over! Ready to focus again?`;
      if (finishedPhase === 'longBreak') nextPhase = 'focus';
    }

    showNotice(message, true);
    sendDesktopNotification(getPhaseName(finishedPhase), message);
    updateDisplay();
  }

  function startNextPhase() {
    if (state !== 'finished' || !nextPhase) return;
    if (nextPhase === 'focus' && !elements.subjectSelect.value) {
      showNotice('Select a subject before starting the next focus session.', true);
      elements.subjectSelect.focus();
      return;
    }

    if (phase === 'longBreak' && nextPhase === 'focus') {
      focusSessionsInCycle = 0;
      updateCycleDots();
    }
    phase = nextPhase;
    nextPhase = null;
    phaseDurationSeconds = getConfiguredDuration(phase);
    remainingSeconds = phaseDurationSeconds;
    state = 'idle';
    elements.notice.hidden = true;
    startPhase();
  }

  function resetPhase() {
    if (state === 'idle') return;

    // Resetting an unfinished focus phase does not save it as a study session.
    if (state === 'finished' && nextPhase) {
      if (phase === 'longBreak' && nextPhase === 'focus') {
        focusSessionsInCycle = 0;
        updateCycleDots();
      }
      phase = nextPhase;
      nextPhase = null;
    }
    state = 'idle';
    deadline = null;
    phaseDurationSeconds = getConfiguredDuration(phase);
    remainingSeconds = phaseDurationSeconds;
    elements.notice.hidden = true;
    updateDisplay();
  }

  function showNotice(message, showNextButton) {
    elements.noticeText.textContent = message;
    elements.notice.hidden = false;
    elements.nextButton.hidden = !showNextButton || state !== 'finished';
  }

  function sendDesktopNotification(title, message) {
    if (!settings.notificationsEnabled || typeof window.Notification === 'undefined') return;
    if (window.Notification.permission !== 'granted') return;
    new window.Notification(title, { body: message, tag: 'focusflow-pomodoro' });
  }

  async function toggleNotifications() {
    if (settings.notificationsEnabled) {
      settings.notificationsEnabled = false;
      savePomodoroSettings(settings);
      updateNotificationButton();
      elements.settingsMessage.textContent = 'Desktop notifications are off. In-page notices will still appear.';
      return;
    }

    if (typeof window.Notification === 'undefined') {
      elements.settingsMessage.textContent = 'Browser notifications are unavailable. In-page notices will still appear.';
      return;
    }

    // Permission is requested only after the student presses this button.
    const permission = await window.Notification.requestPermission();
    settings.notificationsEnabled = permission === 'granted';
    savePomodoroSettings(settings);
    updateNotificationButton();
    elements.settingsMessage.textContent = settings.notificationsEnabled
      ? 'Desktop notifications are on.'
      : 'Permission was not granted. In-page notices will still appear.';
  }

  function updateNotificationButton() {
    elements.notificationButton.textContent = settings.notificationsEnabled
      ? 'Turn off desktop notifications'
      : 'Enable desktop notifications';
  }

  function saveSettings(event) {
    event.preventDefault();
    const updatedSettings = {
      focusMinutes: Number(elements.focusInput.value),
      shortBreakMinutes: Number(elements.shortBreakInput.value),
      longBreakMinutes: Number(elements.longBreakInput.value),
      focusSessionsBeforeLongBreak: Number(elements.cycleInput.value),
      notificationsEnabled: settings.notificationsEnabled
    };

    if (!isValidSettings(updatedSettings)) {
      elements.settingsMessage.textContent = 'Use whole-minute durations and choose between 1 and 8 focus sessions per cycle.';
      return;
    }
    if (!savePomodoroSettings(updatedSettings)) {
      elements.settingsMessage.textContent = 'Settings could not be saved. Please try again.';
      return;
    }

    Object.assign(settings, updatedSettings);
    // If a session is already active, its captured duration remains unchanged.
    if (state === 'idle') {
      phaseDurationSeconds = getConfiguredDuration(phase);
      remainingSeconds = phaseDurationSeconds;
    }
    elements.settingsMessage.textContent = 'Pomodoro settings saved.';
    updateCycleDots();
    updateDisplay();
  }

  function updateSettingsForm() {
    elements.focusInput.value = settings.focusMinutes;
    elements.shortBreakInput.value = settings.shortBreakMinutes;
    elements.longBreakInput.value = settings.longBreakMinutes;
    elements.cycleInput.value = settings.focusSessionsBeforeLongBreak;
    updateNotificationButton();
  }

  elements.startButton.addEventListener('click', startPhase);
  elements.pauseButton.addEventListener('click', pausePhase);
  elements.resumeButton.addEventListener('click', resumePhase);
  elements.resetButton.addEventListener('click', resetPhase);
  elements.nextButton.addEventListener('click', startNextPhase);
  elements.subjectSelect.addEventListener('change', updateSubjectColour);
  elements.settingsForm.addEventListener('submit', saveSettings);
  elements.notificationButton.addEventListener('click', toggleNotifications);

  updateSettingsForm();
  updateSubjectColour();
  updateCycleDots();
  updateDisplay();

  return {
    reset: resetPhase,
    isActive: () => state === 'running' || state === 'paused',
    updateSubjectColour
  };
}

function formatPomodoroTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const leftoverSeconds = seconds % 60;
  const twoDigits = value => String(value).padStart(2, '0');

  if (hours > 0) return `${twoDigits(hours)}:${twoDigits(minutes)}:${twoDigits(leftoverSeconds)}`;
  return `${twoDigits(minutes)}:${twoDigits(leftoverSeconds)}`;
}

function isValidSettings(settings) {
  return Number.isInteger(settings.focusMinutes) && settings.focusMinutes >= 1 && settings.focusMinutes <= 180
    && Number.isInteger(settings.shortBreakMinutes) && settings.shortBreakMinutes >= 1 && settings.shortBreakMinutes <= 60
    && Number.isInteger(settings.longBreakMinutes) && settings.longBreakMinutes >= 1 && settings.longBreakMinutes <= 90
    && Number.isInteger(settings.focusSessionsBeforeLongBreak)
    && settings.focusSessionsBeforeLongBreak >= 1 && settings.focusSessionsBeforeLongBreak <= 8;
}
