import { formatDuration } from './statistics.js';

export function renderHistory(data) {
  // Sort a copy so the original sessions array keeps its saved order.
  const newestFirst = [...data.sessions].sort((first, second) => {
    return new Date(second.completedAt) - new Date(first.completedAt);
  });

  const count = document.querySelector('#history-count');
  if (count) {
    count.textContent = `${newestFirst.length} completed ${newestFirst.length === 1 ? 'session' : 'sessions'}`;
  }

  renderFullHistory(newestFirst, data.subjects);
  renderRecentSessions(newestFirst, data.subjects);
}

function renderFullHistory(sessions, subjects) {
  const historyList = document.querySelector('#history-list');
  if (!historyList) return;

  if (sessions.length === 0) {
    historyList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">◷</span>
        No completed sessions yet.<br>
        Start a focus session whenever you’re ready.
      </div>`;
    return;
  }

  historyList.innerHTML = sessions.map(session => {
    const subject = subjects.find(item => item.id === session.subjectId);
    const subjectName = session.subjectName || subject?.name || 'Removed subject';
    const subjectColor = subject?.color || '#7b83a0';
    const completedAt = new Date(session.completedAt);
    const dateLabel = Number.isNaN(completedAt.getTime())
      ? session.date
      : completedAt.toLocaleString(undefined, {
          month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
        });

    return `
      <div class="history-item">
        <div class="history-subject">
          <span class="subject-dot" style="background:${subjectColor}"></span>
          ${escapeHtml(subjectName)}
        </div>
        <span class="history-duration">${formatDuration(session.duration)}</span>
        <span class="history-date">${escapeHtml(dateLabel)}</span>
        <span class="completed-pill">✓ Completed</span>
      </div>`;
  }).join('');
}

function renderRecentSessions(sessions, subjects) {
  const recentSessions = sessions.slice(0, 4);
  const recentList = document.querySelector('#dashboard-recent');
  if (!recentList) return;

  if (recentSessions.length === 0) {
    recentList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">✦</span>
        Your recent sessions will show up here.
      </div>`;
    return;
  }

  recentList.innerHTML = recentSessions.map(session => {
    const subject = subjects.find(item => item.id === session.subjectId);
    const subjectName = session.subjectName || subject?.name || 'Removed subject';
    const subjectColor = subject?.color || '#7b83a0';
    const date = new Date(session.completedAt);
    const dateLabel = Number.isNaN(date.getTime())
      ? session.date
      : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    return `
      <div class="recent-row">
        <span class="recent-symbol" style="color:${subjectColor};background:${subjectColor}18">◷</span>
        <span class="recent-info">
          <strong>${escapeHtml(subjectName)}</strong>
          <small>${escapeHtml(dateLabel)}</small>
        </span>
        <span class="recent-duration">${formatDuration(session.duration)}</span>
      </div>`;
  }).join('');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}
