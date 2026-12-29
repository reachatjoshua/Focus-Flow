// Date keys use the student's local calendar day (YYYY-MM-DD).
export function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodaySessions(sessions) {
  const today = getTodayKey();
  return sessions.filter(session => session.date === today);
}

export function getTodaySeconds(sessions) {
  return getTodaySessions(sessions).reduce((total, session) => {
    return total + session.duration;
  }, 0);
}

export function getSubjectSeconds(sessions, subjectId, date = null) {
  const matchingSessions = sessions.filter(session => {
    const matchesSubject = session.subjectId === subjectId;
    const matchesDate = !date || session.date === date;
    return matchesSubject && matchesDate;
  });

  return matchingSessions.reduce((total, session) => total + session.duration, 0);
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return seconds > 0 ? `${seconds}s` : '0m';
}

// A digital timer uses HH:MM:SS, even for sessions shorter than one hour.
export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const twoDigits = value => String(value).padStart(2, '0');

  return `${twoDigits(hours)}:${twoDigits(minutes)}:${twoDigits(remainingSeconds)}`;
}

export function renderStatistics(data) {
  const todaySessions = getTodaySessions(data.sessions);
  const todaySeconds = getTodaySeconds(data.sessions);
  const formattedToday = formatDuration(todaySeconds);

  // These values appear in more than one section of the page.
  setTextIfPresent('#dash-today-time', formattedToday);
  setTextIfPresent('#dash-session-count', todaySessions.length);
  setTextIfPresent('#dash-subject-count', data.subjects.length);
  setTextIfPresent('#stats-today-time', formattedToday);
  setTextIfPresent('#stats-today-count', todaySessions.length);
  setTextIfPresent('#timer-today-time', formattedToday);
  setTextIfPresent('#timer-today-count', todaySessions.length);

  const subjectsByTime = data.subjects.map(subject => ({
    subject,
    seconds: getSubjectSeconds(data.sessions, subject.id, getTodayKey())
  })).sort((first, second) => second.seconds - first.seconds);

  // The largest subject bar fills the available width; zero total time avoids divide-by-zero.
  const totalForBarWidths = todaySeconds || 1;
  const breakdownHtml = subjectsByTime.length
    ? subjectsByTime.map(({ subject, seconds }) => {
        const percentage = Math.min(100, seconds / totalForBarWidths * 100);
        return `
          <div>
            <div class="breakdown-row">
              <span class="subject-dot" style="background:${subject.color}"></span>
              <span class="breakdown-name">${escapeHtml(subject.name)}</span>
              <span class="breakdown-time">${formatDuration(seconds)}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${percentage}%;background:${subject.color}"></div>
            </div>
          </div>`;
      }).join('')
    : '<div class="empty-state"><span class="empty-icon">▦</span>Add a subject to see your study breakdown.</div>';

  const dashboardBreakdown = document.querySelector('#dashboard-breakdown');
  const statisticsBreakdown = document.querySelector('#statistics-breakdown');

  if (dashboardBreakdown) dashboardBreakdown.innerHTML = breakdownHtml;
  if (statisticsBreakdown) statisticsBreakdown.innerHTML = breakdownHtml;
}

function setTextIfPresent(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}
