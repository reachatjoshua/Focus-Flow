// All browser persistence is kept here so other modules can stay focused.
// The saved object always has two collections: subjects and sessions.
const STORAGE_KEY = 'focusflow-data';
const PROFILE_STORAGE_KEY = 'focusflow-profile';
const GOALS_STORAGE_KEY = 'focusflow-goals';
const POMODORO_STORAGE_KEY = 'focusflow-pomodoro-settings';
const TASKS_STORAGE_KEY = 'focusflow-tasks';
const RESOURCES_STORAGE_KEY = 'focusflow-resources';
const DEFAULT_SUBJECT_COLOR = '#6576e9';
const DEFAULT_DAILY_GOAL_SECONDS = 4 * 60 * 60;
const DEFAULT_POMODORO_SETTINGS = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  focusSessionsBeforeLongBreak: 4,
  notificationsEnabled: false
};
export const PROFILE_AVATAR_COLORS = [
  '#6576e9', '#7657c8', '#d681a5', '#e4a74f', '#54ae91', '#50a9c1'
];
const DEFAULT_AVATAR_COLOR = PROFILE_AVATAR_COLORS[0];

export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return { subjects: [], sessions: [] };
    return {
      // Validate individual records too, because every page uses these arrays to render UI.
      subjects: Array.isArray(saved.subjects)
        ? saved.subjects.map(normalizeSubject).filter(Boolean)
        : [],
      sessions: Array.isArray(saved.sessions)
        ? saved.sessions.map(normalizeStudySession).filter(Boolean)
        : []
    };
  } catch (error) {
    console.warn('FocusFlow could not read saved data; starting with an empty workspace.', error);
    return { subjects: [], sessions: [] };
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ subjects: data.subjects, sessions: data.sessions }));
  } catch (error) {
    console.error('FocusFlow could not save data to localStorage.', error);
  }
}

// Profile storage uses a separate key so existing subjects and sessions stay untouched.
export function loadProfile() {
  try {
    const savedProfile = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY));
    if (!savedProfile || typeof savedProfile !== 'object') return null;

    const name = typeof savedProfile.name === 'string' ? savedProfile.name.trim() : '';
    if (!name || name.length > 30) return null;

    const hasValidColor = PROFILE_AVATAR_COLORS.includes(savedProfile.avatarColor);

    return {
      name,
      avatarColor: hasValidColor ? savedProfile.avatarColor : DEFAULT_AVATAR_COLOR
    };
  } catch (error) {
    console.warn('FocusFlow could not read the saved profile.', error);
    return null;
  }
}

export function saveProfile(profile) {
  const name = typeof profile?.name === 'string' ? profile.name.trim() : '';
  const avatarColor = profile?.avatarColor;

  if (!name || name.length > 30 || !PROFILE_AVATAR_COLORS.includes(avatarColor)) {
    return false;
  }

  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name, avatarColor }));
    return true;
  } catch (error) {
    console.error('FocusFlow could not save the profile to localStorage.', error);
    return false;
  }
}

// Daily goals use their own key and never modify subjects, sessions, or profile data.
export function loadGoals() {
  try {
    const savedGoals = JSON.parse(localStorage.getItem(GOALS_STORAGE_KEY));
    const seconds = savedGoals?.dailyTargetSeconds;

    if (!Number.isInteger(seconds) || seconds < 60 || seconds > 24 * 60 * 60) {
      return { dailyTargetSeconds: DEFAULT_DAILY_GOAL_SECONDS };
    }

    return { dailyTargetSeconds: seconds };
  } catch (error) {
    console.warn('FocusFlow could not read the saved study goal.', error);
    return { dailyTargetSeconds: DEFAULT_DAILY_GOAL_SECONDS };
  }
}

export function saveGoals(goals) {
  const seconds = goals?.dailyTargetSeconds;
  if (!Number.isInteger(seconds) || seconds < 60 || seconds > 24 * 60 * 60) return false;

  try {
    localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify({ dailyTargetSeconds: seconds }));
    return true;
  } catch (error) {
    console.error('FocusFlow could not save the study goal.', error);
    return false;
  }
}

export function loadPomodoroSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(POMODORO_STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return { ...DEFAULT_POMODORO_SETTINGS };

    return {
      focusMinutes: validWholeNumber(saved.focusMinutes, 1, 180, DEFAULT_POMODORO_SETTINGS.focusMinutes),
      shortBreakMinutes: validWholeNumber(saved.shortBreakMinutes, 1, 60, DEFAULT_POMODORO_SETTINGS.shortBreakMinutes),
      longBreakMinutes: validWholeNumber(saved.longBreakMinutes, 1, 90, DEFAULT_POMODORO_SETTINGS.longBreakMinutes),
      focusSessionsBeforeLongBreak: validWholeNumber(saved.focusSessionsBeforeLongBreak, 1, 8, DEFAULT_POMODORO_SETTINGS.focusSessionsBeforeLongBreak),
      notificationsEnabled: saved.notificationsEnabled === true
    };
  } catch (error) {
    console.warn('FocusFlow could not read Pomodoro settings.', error);
    return { ...DEFAULT_POMODORO_SETTINGS };
  }
}

export function savePomodoroSettings(settings) {
  const validSettings = {
    focusMinutes: validWholeNumber(settings?.focusMinutes, 1, 180, 0),
    shortBreakMinutes: validWholeNumber(settings?.shortBreakMinutes, 1, 60, 0),
    longBreakMinutes: validWholeNumber(settings?.longBreakMinutes, 1, 90, 0),
    focusSessionsBeforeLongBreak: validWholeNumber(settings?.focusSessionsBeforeLongBreak, 1, 8, 0),
    notificationsEnabled: settings?.notificationsEnabled === true
  };

  if (Object.values(validSettings).some(value => value === 0)) return false;

  try {
    localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify(validSettings));
    return true;
  } catch (error) {
    console.error('FocusFlow could not save Pomodoro settings.', error);
    return false;
  }
}

// Tasks have a separate key so they never change study sessions, goals, or profile data.
export function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY));
    if (!Array.isArray(savedTasks)) return [];

    return savedTasks
      .filter(task => task && typeof task === 'object' && typeof task.id === 'string')
      .map(task => ({
        id: task.id,
        title: typeof task.title === 'string' ? task.title.trim() : '',
        description: typeof task.description === 'string' ? task.description : '',
        category: ['Study', 'Personal', 'Meeting', 'Work', 'Other'].includes(task.category)
          ? task.category
          : 'Other',
        dueDate: validTaskDate(task.dueDate) ? task.dueDate : '',
        priority: ['Low', 'Medium', 'High'].includes(task.priority) ? task.priority : 'Medium',
        completed: task.completed === true,
        completedAt: typeof task.completedAt === 'string' ? task.completedAt : null,
        createdAt: typeof task.createdAt === 'string' ? task.createdAt : ''
      }))
      .filter(task => task.title);
  } catch (error) {
    console.warn('FocusFlow could not read saved tasks; starting with an empty list.', error);
    return [];
  }
}

export function saveTasks(tasks) {
  if (!Array.isArray(tasks)) return false;

  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error('FocusFlow could not save tasks to localStorage.', error);
    return false;
  }
}

// Resources use their own key so links never modify study, profile, goal, or task data.
export function loadResources() {
  try {
    const savedResources = JSON.parse(localStorage.getItem(RESOURCES_STORAGE_KEY));
    if (!Array.isArray(savedResources)) return [];

    return savedResources
      .filter(resource => resource && typeof resource === 'object')
      .map(resource => ({
        id: typeof resource.id === 'string' ? resource.id : '',
        title: typeof resource.title === 'string' ? resource.title.trim() : '',
        url: validResourceUrl(resource.url) ? resource.url.trim() : '',
        subjectId: typeof resource.subjectId === 'string' ? resource.subjectId : '',
        type: ['YouTube', 'Online PDF', 'Website', 'Google Drive', 'Online Course', 'Other'].includes(resource.type)
          ? resource.type
          : 'Other',
        description: typeof resource.description === 'string' ? resource.description : '',
        isFavourite: resource.isFavourite === true,
        createdAt: typeof resource.createdAt === 'string' ? resource.createdAt : '',
        updatedAt: typeof resource.updatedAt === 'string' ? resource.updatedAt : ''
      }))
      .filter(resource => resource.id && resource.title && resource.url);
  } catch (error) {
    console.warn('FocusFlow could not read saved resources; starting with an empty library.', error);
    return [];
  }
}

export function saveResources(resources) {
  if (!Array.isArray(resources)) return false;

  try {
    localStorage.setItem(RESOURCES_STORAGE_KEY, JSON.stringify(resources));
    return true;
  } catch (error) {
    console.error('FocusFlow could not save resources to localStorage.', error);
    return false;
  }
}

function validResourceUrl(value) {
  if (typeof value !== 'string') return false;

  try {
    const parsedUrl = new URL(value.trim());
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeSubject(subject) {
  if (!subject || typeof subject !== 'object' || Array.isArray(subject)) return null;

  const id = typeof subject.id === 'string' ? subject.id.trim() : '';
  const name = typeof subject.name === 'string' ? subject.name.trim() : '';
  if (!id || !name) return null;

  // Only accept plain hex colours before values are interpolated into style attributes.
  const color = typeof subject.color === 'string' && /^#[0-9a-f]{6}$/i.test(subject.color)
    ? subject.color
    : DEFAULT_SUBJECT_COLOR;

  return { ...subject, id, name, color };
}

function normalizeStudySession(session) {
  if (!session || typeof session !== 'object' || Array.isArray(session)) return null;

  const duration = Number(session.duration);
  if (!Number.isFinite(duration) || duration <= 0) return null;

  const completedAt = typeof session.completedAt === 'string' ? session.completedAt : '';
  const completedDate = completedAt ? new Date(completedAt) : null;
  const date = validTaskDate(session.date)
    ? session.date
    : completedDate && !Number.isNaN(completedDate.getTime())
      ? `${completedDate.getFullYear()}-${String(completedDate.getMonth() + 1).padStart(2, '0')}-${String(completedDate.getDate()).padStart(2, '0')}`
      : '';

  if (!date) return null;
  const safeDuration = Math.floor(duration);
  if (safeDuration <= 0) return null;

  return {
    ...session,
    duration: safeDuration,
    date,
    subjectId: typeof session.subjectId === 'string' ? session.subjectId : '',
    subjectName: typeof session.subjectName === 'string' ? session.subjectName : '',
    completedAt
  };
}

function validWholeNumber(value, minimum, maximum, fallback) {
  return Number.isInteger(value) && value >= minimum && value <= maximum ? value : fallback;
}

function validTaskDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
