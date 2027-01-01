# FocusFlow – Development Documentation

## 1. Project Overview
FocusFlow is a personal study productivity application that helps students track their study sessions, manage subjects, and monitor their study progress.

## 2. Technology Stack
- HTML – Structure of the application
- CSS – Styling and layout
- JavaScript – Application functionality
- Browser localStorage – Local data persistence
- Git and GitHub – Version control and source code hosting

## 3. Setup Steps
1. Created the project directory.
2. Created separate HTML, CSS and JavaScript files.
3. Organized JavaScript functionality into modules.
4. Connected the modules to the respective HTML pages.
5. Initialized a Git repository and connected it to GitHub.

## 4. Important Technical Decisions

### Decision 1: Using localStorage
**Reason:** To preserve subjects and study sessions across browser refreshes without requiring a backend. This was also mentioned in the technical guidelines.

### Decision 2: Modular JavaScript
**Reason:** To separate responsibilities and make the application easier to maintain. This makes the code easier to see and understand when making future changes.

## 5. Feature Implementation

### Study Timer
- Implemented Start, Pause, Resume, and Complete functionality.
- Used timestamps to calculate elapsed time.
- Stored completed sessions for future statistics.

### Subject Management
- Implemented adding, editing, and deleting subjects.
- Connected subjects with their study sessions using subject IDs.

### Statistics
- Calculated daily study duration and session counts.
- Used array methods such as `filter()`, `reduce()`, `map()`, `forEach()`, and `sort()`.

### Study Goals
- Added a study time goal to help individuals assess their progress throughout the week.

### Addition of Pomodoro
- Added the Pomodoro technique to the study timer, with adjustable session durations. Each completed Pomodoro focus session is added to the study history.

### Tasks Section in the Dashboard
- Added a Tasks section where users can add tasks with due dates and priority levels. They can filter their tasks by upcoming, completed, and today.

### Resources Section
- This helps students store important URLs for subject-related videos, PDFs, files, and other resources.

## 6. Challenges and Solutions

### Challenge 1: Understanding JavaScript
**Problem:** It was difficult for me to understand the JavaScript and how it was used to make the interface work.

**Solution:** I used AI for help and started learning how each part of the code works with the DOM. I am still learning.

### Challenge 2: Maintaining timer accuracy
**Problem:** The timer was becoming inaccurate when the browser tab was inactive because `setInterval()` does not guarantee execution at an exact one-second interval. This could cause the displayed study time to differ from the actual time spent studying.

**Solution:** Used `Date.now()` to calculate elapsed time based on timestamps.

### Challenge 2: Deletion of a subject
**Problem:** Deleting a subject could affect other related data, such as completed study sessions associated with that subject. Removing the subject carelessly could result in losing previously recorded study history or creating inconsistent data.

**Solution:** When a subject is deleted, only the subject is removed from the subjects array in localStorage. Its completed sessions are retained in the sessions array so that the study history remains available. I felt this was simpler than continuously deleting study sessions and related data.

## 7. Future Improvements
- I would also like to add a way to see progress from previous weeks. Currently, users can only see the current week's progress.

- The way I developed the timer means it resets and the unfinished time is not added to study sessions when I navigate to another module in the website. The timer continues to measure time when its browser tab is in the background, but I would like to improve how it handles navigation in the future.

- Set up a light music option in the background on the Pomodoro page.

- Set up a database using Supabase and add a login page. The database would store user credentials, study sessions, and progress over the long term. It could also store important resources as PDFs, not just URLs.

