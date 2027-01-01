import { formatDuration, getSubjectSeconds } from './statistics.js';

// Keeping colours in one list makes it easy to add or change the choices later.
export const SUBJECT_COLORS = [
  '#6576e9', '#d681a5', '#e4a74f', '#54ae91', '#9b7bd2', '#50a9c1'
];

export function renderSubjects(data, openEditor) {
  const subjectList = document.querySelector('#subject-list');

  if (data.subjects.length === 0) {
    subjectList.innerHTML = `
      <div class="empty-state subject-empty">
        <span class="empty-icon">▦</span>
        No subjects yet. Add your first subject to get started.
      </div>`;
    return;
  }

  subjectList.innerHTML = data.subjects.map(subject => {
    const totalSeconds = getSubjectSeconds(data.sessions, subject.id);
    const sessionCount = data.sessions.filter(session => session.subjectId === subject.id).length;
    const sessionWord = sessionCount === 1 ? 'session' : 'sessions';

    return `
      <article class="subject-card">
        <div class="subject-card-top">
          <span class="subject-mark" style="color:${subject.color};background:${subject.color}18">▦</span>
          <div class="subject-menu">
            <button class="icon-button" data-edit="${escapeHtml(subject.id)}"
              aria-label="Edit ${escapeHtml(subject.name)}">Edit</button>
            <button class="icon-button" data-delete="${escapeHtml(subject.id)}"
              aria-label="Delete ${escapeHtml(subject.name)}">Delete</button>
          </div>
        </div>
        <h3>${escapeHtml(subject.name)}</h3>
        <p class="subject-meta">
          <strong>${formatDuration(totalSeconds)}</strong> studied ·
          ${sessionCount} ${sessionWord}
        </p>
      </article>`;
  }).join('');

  // Add the edit and delete actions after drawing the subject cards.
  subjectList.querySelectorAll('[data-edit]').forEach(button => {
    button.addEventListener('click', () => openEditor(button.dataset.edit));
  });

  subjectList.querySelectorAll('[data-delete]').forEach(button => {
    button.addEventListener('click', () => deleteSubject(data, button.dataset.delete, openEditor));
  });
}

function deleteSubject(data, subjectId, openEditor) {
  const subject = data.subjects.find(item => item.id === subjectId);
  if (!subject) return;

  const confirmed = window.confirm(
    `Delete “${subject.name}”? Your completed sessions will stay in history.`
  );
  if (!confirmed) return;

  // Leave sessions in the history; only remove this subject from the library.
  data.subjects = data.subjects.filter(item => item.id !== subjectId);
  renderSubjects(data, openEditor);
  document.dispatchEvent(new CustomEvent('focusflow:data-changed'));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}
