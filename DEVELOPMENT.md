# FocusFlow – Development Documentation

## 1. Project Overview
FocusFlow is a personal study productivity application that helps students track their study sessions, manage subjects and monitor their study progress.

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
**Reason:** To preserve subjects and study sessions across browser refreshes without requiring a backend.(It was also mentioned within technical guidelines).

### Decision 2: Modular JavaScript
**Reason:** To separate responsibilities and make the application easier to maintain.This makes code visibilty and understanding better fo future changes. 

## 5. Feature Implementation

### Study Timer
- Implemented Start, Pause, Resume and Complete functionality.
- Used timestamps to calculate elapsed time.
- Stored completed sessions for future statistics.

### Subject Management
- Implemented adding, editing and deleting subjects.
- Connected subjects with their study sessions using subject IDs.

### Statistics
- Calculated daily study duration and session counts.
- Used array methods such as filter(), reduce(), map() ,forEach()and sort().
### Study goals
- Added study time goal which helps individuals to asses their progress throughout the week.
### Addition of Pomodoro
- Added Pomodoro technique for study timer with variable setting of time and each podomoro session will be added.
### Addition of tasks field in dashboard
- Added task field where the user can add tasks along with due dates and priority level.They can see their tasks filtered as upcoming,completed and today.
## 6. Challenges and Solutions

### Challenge 1: Maintaining timer accuracy
**Problem:** The timer was becoming inaccurate when the browser tab was inactive because setInterval() does not guarantee execution at exact one-second intervals. This could cause the displayed study time to differ from the actual time spent studying.

**Solution:** Used Date.now() to calculate elapsed time based on timestamps.
### Challenge 2: Deletion of a subject
**Problem:** Deleting a subject could affect other related data, such as completed study sessions associated with that subject. Removing the subject carelessly could result in losing previously recorded study history or creating inconsistent data.

**Solution:** When a subject is deleted, only the subject is removed from the subjects array of locaStorage. Its completed sessions are retained in the sessions array so that the study history remains available.(This felt like simple and better than consitently deleting the stud sessions and related data).
## 7. Future Improvements
** Like to also add a provison of seeing the progresss happened in previous weeks .Now currently they can only seee the current weeks progrees.

** The structure in which i developed my code timer will refresh and does not  get added to the study sessions as we go to any other modules within the website(Timer works perfectly even if we change or move to other websites).So i like to bring a change for this in future.

**Setting up light music option in background in Pomodoro page.

** Setting up a database (via Supabase) and brining up login page.Database is meant to store user credentials and also store study sessions and progress in long term.

