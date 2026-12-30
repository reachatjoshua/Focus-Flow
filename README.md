# FocusFlow — Study Session Tracker

FocusFlow is a clean, responsive study dashboard built as a beginner-friendly foundation for a student project. It helps you organize subjects, time focused sessions, and review the time you have invested.

The interface is split into one HTML file per page. `index.html` is the dashboard; the timer, subjects, history, and statistics each have their own file. They all use the same stylesheet and JavaScript modules.

## Features

- Add, edit, and delete subjects with a colour.
- Start, pause, resume, and complete a study session.
- Switch between the original Normal Timer and a configurable Pomodoro timer.
- Pomodoro focus sessions are saved separately into the same study history; breaks are not counted as study time.
- Saves completed sessions with subject, duration, and local date.
- Shows recent and complete session history.
- Displays today’s total, sessions, and subject breakdown.
- Configurable daily study goal, weekly progress, and goal streak.
- Saves subjects and sessions in browser `localStorage`.
- Responsive layout for desktop, tablet, and mobile.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript (ES modules)
- Browser localStorage

## Project structure

```text
FocusFlow/
├── index.html
├── timer.html
├── subjects.html
├── history.html
├── statistics.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── timer.js
│   ├── pomodoro.js
│   ├── subjects.js
│   ├── history.js
│   ├── statistics.js
│   ├── goals.js
│   ├── profile.js
│   └── storage.js
├── assets/
│   └── images/
└── README.md
```

## Run locally

ES modules need to be served over HTTP. There is no build step and no backend.

### Option 1: VS Code Live Server

1. Open the `FocusFlow` folder in VS Code.
2. Install the **Live Server** extension if you do not already have it.
3. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python's built-in static server

Open a terminal in the project folder and run:

```powershell
py -m http.server 5500
```

Then open `http://localhost:5500` in your browser. Stop the server with `Ctrl+C` in that terminal. (If `py` is not available, try `python -m http.server 5500`.)

## JavaScript modules

- `app.js` is the coordinator. It connects the subject form and asks the feature modules used by the current page to update the screen.
- `timer.js` owns the idle, running, paused, and completed timer states. It measures elapsed time using `Date.now()` so inactive tabs do not lose time.
- `pomodoro.js` owns the focus and break countdowns. Completed focus periods are saved to the shared session list; breaks are never saved.
- `subjects.js` draws subject cards and connects their edit and delete buttons.
- `history.js` draws the complete session list and the shorter recent-session list on the dashboard.
- `statistics.js` calculates local-day and subject totals, formats time, and draws progress bars.
- `goals.js` reads the saved daily target, calculates daily progress, weekly totals, and goal streaks, and handles the goal editor.
- `profile.js` loads the profile, controls both profile menus, validates profile edits, and updates the existing avatars.
- `storage.js` reads and writes separate `subjects`, `sessions`, profile, daily-goal, and Pomodoro settings data in localStorage.

Profile data is stored under the independent `focusflow-profile` key. Its shape is `{ name, avatarColor }`; saving it does not change the existing `focusflow-data` key.
Daily target settings are stored under `focusflow-goals`, separately from session and profile data.
Pomodoro settings are stored under `focusflow-pomodoro-settings`, separately from sessions, profile, and daily goal data. Defaults are 25-minute focus, 5-minute short break, 15-minute long break, and four focus sessions before a long break.
New users start with the saved display name `Student`. They can personalize the name and avatar colour later from either profile menu.

Each HTML page has a `data-page` value on its `<body>`. `app.js` reads that value and starts only the matching page features. The sidebar is repeated across the HTML pages so each file can be opened directly and understood on its own.

## How the JavaScript files connect

If you are new to the project, read the files in this order:

1. **`app.js`** — start here. It imports the other modules, loads the saved data, and decides which feature to show for the current HTML page.
2. **`storage.js`** — see where the shared data comes from and how it is saved. The data object has two arrays: `subjects` and `sessions`.
3. **`profile.js`** — follow the default profile, the two menus, and profile editing.
4. **`subjects.js`** — follow the subject list and its edit/delete buttons.
5. **`timer.js`** — follow a session through idle → running → paused → completed.
6. **`pomodoro.js`** — follow focus and break phases, timer settings, and the shared session save.
7. **`history.js`** — see how completed sessions are displayed.
8. **`statistics.js`** — see how saved sessions become daily totals and progress bars.

The main data flow looks like this:

```text
HTML page → app.js → storage.js loads data
                    ↓
         app.js calls the page's feature modules
                    ↓
     a change updates the shared data object
                    ↓
        storage.js saves it to localStorage
```

The import relationships between JavaScript files are:

```text
app.js ──→ storage.js
   ├────→ subjects.js ──→ statistics.js
   ├────→ history.js ───→ statistics.js
   ├────→ statistics.js
   ├────→ timer.js ─────→ statistics.js
   ├────→ pomodoro.js ─→ storage.js
   │                    └→ statistics.js
   └────→ profile.js ──→ storage.js
```

Arrows mean “imports and uses.” `app.js` is the only module that coordinates all page features. The feature modules import small shared helpers from `statistics.js`; `storage.js` stays independent.

### Follow a real example

When you complete a timer session, `timer.js` adds one session object to `data.sessions` and calls `refreshPage()` from `app.js`. `app.js` then asks `history.js` and `statistics.js` to redraw from that updated data, and asks `storage.js` to save it. The modules share the same `data` object; they do not each keep a separate copy.

When you add a subject, the form in `subjects.html` is handled by `app.js`. It adds the new object to `data.subjects`, calls `refreshPage()`, and the same save-and-redraw path runs.

### Search the JavaScript from the terminal

Run these PowerShell commands from the project folder to find where pieces connect:

```powershell
# List the JavaScript files
Get-ChildItem js

# Find every import and export (how modules share functions)
rg -n "import |export " js

# Find the main refresh function and every place that calls it
rg -n "refreshPage" js

# Find where browser data is read and written
rg -n "loadData|saveData|localStorage" js

# Follow the timer callback back to the app
rg -n "createTimer|onSessionSaved" js

# Follow Pomodoro state, completion, and persistence
rg -n "startPhase|finishPhase|startNextPhase|savePomodoroSettings|onFocusSaved" js/pomodoro.js js/storage.js js/app.js
```

In VS Code, press **Ctrl+Shift+F** and search for the same terms to find them without using the terminal. `import` means “use something another file exports”; `export` means “make this function or value available to another file.”

## A few useful commands

These commands do not install anything; they use tools commonly available on a developer computer.

```powershell
# Start the local web server (run this from the FocusFlow folder)
py -m http.server 5500

# Check that one JavaScript file parses (Node.js is only used as a checker here)
node --check js/app.js

# Check all the JavaScript modules
Get-ChildItem js\*.js | ForEach-Object { node --check $_.FullName }
```

The browser console is also useful while learning: press **F12**, open **Console**, and look for red error messages. The app itself does not need Node.js.

## Try making a change

1. Change a sentence in `index.html`, save, and refresh the browser.
2. Change the subject colour choices in `js/subjects.js` (`SUBJECT_COLORS`).
3. Change the timer status text in `js/timer.js` (`messages`).
4. Add a small CSS rule to `css/style.css`, then resize the browser to see how it behaves on mobile.
5. Add a helper to `js/statistics.js` and import it into another module when you are ready to practice ES modules.

To clear your saved demo data, open the browser developer tools Console and run:

```js
localStorage.removeItem('focusflow-data');
location.reload();
```

This removes the subjects and sessions saved by FocusFlow in that browser.

## Future improvements / TODOs

- Add daily study goals and goal progress.
- Consider whether editing a subject should also update the name snapshot shown in older sessions.
- Add automated checks if the project grows; this starter intentionally has no build or test tooling.
