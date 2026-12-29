// All browser persistence is kept here so other modules can stay focused.
// The saved object always has two collections: subjects and sessions.
const STORAGE_KEY = 'focusflow-data';

export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return { subjects: [], sessions: [] };
    return {
      subjects: Array.isArray(saved.subjects) ? saved.subjects : [],
      sessions: Array.isArray(saved.sessions) ? saved.sessions : []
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
