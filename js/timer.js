import { getTodayKey, formatClock } from './statistics.js';

// The timer stores timestamps instead of counting setInterval ticks.
// That way, a sleeping browser tab does not make the timer lose elapsed time.
export function createTimer(data, onSessionSaved) {
  const elements = {
    card: document.querySelector('.timer-card'),
    display: document.querySelector('#timer-display'),
    subjectSelect: document.querySelector('#timer-subject'),
    status: document.querySelector('#timer-status'),
    caption: document.querySelector('#timer-caption'),
    startButton: document.querySelector('#timer-start'),
    pauseButton: document.querySelector('#timer-pause'),
    resumeButton: document.querySelector('#timer-resume'),
    completeButton: document.querySelector('#timer-complete')
  };

  // state can be: idle, running, paused, or completed.
  let state = 'idle';
  let selectedSubjectId = null;
  let startedAt = null;
  let savedElapsedSeconds = 0;
  let displayInterval = null;

  function getElapsedSeconds() {
    const currentRunSeconds = state === 'running'
      ? (Date.now() - startedAt) / 1000
      : 0;

    return savedElapsedSeconds + currentRunSeconds;
  }

  function updateDisplay() {
    elements.display.textContent = formatClock(getElapsedSeconds());

    const messages = {
      idle: ['Ready when you are', 'Choose a subject to begin your session'],
      running: ['Session in progress', 'You’re doing great. Stay with it.'],
      paused: ['Session paused', 'Take your time. Resume when you’re ready.'],
      completed: ['Session completed', 'Nice work. Your progress has been saved.']
    };

    elements.status.textContent = messages[state][0];
    elements.caption.textContent = messages[state][1];
    elements.card.classList.toggle('is-running', state === 'running');
    elements.card.classList.toggle('is-paused', state === 'paused');

    // Buttons only allow actions that make sense for the current timer state.
    elements.startButton.disabled = state === 'running' || state === 'paused';
    elements.pauseButton.disabled = state !== 'running';
    elements.resumeButton.disabled = state !== 'paused';
    elements.completeButton.disabled = state !== 'running' && state !== 'paused';
    elements.subjectSelect.disabled = state === 'running' || state === 'paused';

    if (state === 'running' && !displayInterval) {
      displayInterval = setInterval(updateDisplay, 500);
    } else if (state !== 'running' && displayInterval) {
      clearInterval(displayInterval);
      displayInterval = null;
    }
  }

  function startSession() {
    if (!elements.subjectSelect.value) {
      elements.subjectSelect.focus();
      elements.caption.textContent = 'Please select a subject before starting.';
      return;
    }

    selectedSubjectId = elements.subjectSelect.value;
    savedElapsedSeconds = 0;
    startedAt = Date.now();
    state = 'running';
    updateDisplay();
  }

  function pauseSession() {
    if (state !== 'running') return;

    // Store elapsed time now. Resume starts a fresh timestamp from this point.
    savedElapsedSeconds = getElapsedSeconds();
    state = 'paused';
    updateDisplay();
  }

  function resumeSession() {
    if (state !== 'paused') return;

    startedAt = Date.now();
    state = 'running';
    updateDisplay();
  }

  function resetSession() {
    state = 'idle';
    startedAt = null;
    savedElapsedSeconds = 0;
    updateDisplay();
  }

  function completeSession() {
    if (state !== 'running' && state !== 'paused') return;

    const duration = Math.floor(getElapsedSeconds());
    const subject = data.subjects.find(item => item.id === selectedSubjectId);

    // Ignore a zero-second session so the history stays useful.
    if (subject && duration > 0) {
      const completedAt = new Date();
      data.sessions.push({
        id: crypto.randomUUID(),
        subjectId: selectedSubjectId,
        subjectName: subject.name,
        duration,
        date: getTodayKey(completedAt),
        completedAt: completedAt.toISOString()
      });
      onSessionSaved();
    }

    state = 'completed';
    savedElapsedSeconds = 0;
    startedAt = null;
    updateDisplay();

    // Briefly show the completed state, then prepare the timer for another session.
    setTimeout(() => {
      if (state === 'completed') {
        state = 'idle';
        updateDisplay();
      }
    }, 1800);
  }

  function refreshSubjects() {
    const previousSubjectId = elements.subjectSelect.value;
    const options = data.subjects.map(subject => {
      return `<option value="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}</option>`;
    });

    elements.subjectSelect.innerHTML = '<option value="">Select a subject</option>' + options.join('');
    elements.subjectSelect.value = data.subjects.some(subject => subject.id === previousSubjectId)
      ? previousSubjectId
      : '';
    updateTimerColor();
  }

  function updateTimerColor() {
    const selectedSubject = data.subjects.find(subject => subject.id === elements.subjectSelect.value);

    // Use the selected subject's existing colour. Clearing selection restores the CSS default.
    elements.display.style.color = selectedSubject ? selectedSubject.color : '';
  }

  elements.startButton.addEventListener('click', startSession);
  elements.pauseButton.addEventListener('click', pauseSession);
  elements.resumeButton.addEventListener('click', resumeSession);
  elements.completeButton.addEventListener('click', completeSession);
  elements.subjectSelect.addEventListener('change', () => {
    selectedSubjectId = elements.subjectSelect.value || null;
    updateTimerColor();
  });

  refreshSubjects();
  updateDisplay();

  // app.js uses this when subjects are added, edited, or removed.
  return {
    refreshSubjects,
    reset: resetSession,
    isActive: () => state === 'running' || state === 'paused'
  };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[character]));
}
