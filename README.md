# FocusFlow — Study Session Tracker

FocusFlow is a clean, responsive study dashboard built as a beginner-friendly foundation for a student project. It helps you organize subjects, time focused sessions, and review the time you have invested.

The interface is split into one HTML file per page. `index.html` is the dashboard; the timer, subjects, history, and statistics each have their own file. They all use the same stylesheet and JavaScript modules.

## Features

- Add, edit, and delete subjects with a colour.
- Start, pause, resume, and complete a study session.
- Saves completed sessions with subject, duration, and local date.
- Shows recent and complete session history.
- Displays today’s total, sessions, and subject breakdown.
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
│   ├── subjects.js
│   ├── history.js
│   ├── statistics.js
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
- `subjects.js` draws subject cards and connects their edit and delete buttons.
- `history.js` draws the complete session list and the shorter recent-session list on the dashboard.
- `statistics.js` calculates local-day and subject totals, formats time, and draws progress bars.
- `storage.js` reads and writes the separate `subjects` and `sessions` collections in localStorage.

Each HTML page has a `data-page` value on its `<body>`. `app.js` reads that value and starts only the matching page features. The sidebar is repeated across the HTML pages so each file can be opened directly and understood on its own.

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

- Add configurable Pomodoro work and break intervals.
- Add daily study goals and goal progress.
- Add weekly study-time charts.
- Add notifications when a session or break ends.
- Consider whether editing a subject should also update the name snapshot shown in older sessions.
- Add automated checks if the project grows; this starter intentionally has no build or test tooling.
