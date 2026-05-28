# Advanced Todo App

This repository contains a polished Todo list application built with plain HTML, CSS, and JavaScript. It includes task persistence, filtering, sorting, editing, drag-and-drop ordering, and a light/dark theme toggle.

## Features

- Add tasks with title, description, category, due date, and priority
- Mark tasks complete or incomplete
- Edit and delete tasks
- Search by text, category, and description
- Filter by active, completed, today, overdue, or all tasks
- Sort by creation date, due date, or priority
- Drag and drop tasks to reorder them manually
- Persistent data in `localStorage`
- Light/dark theme support

## Files

- `index.html` — markup for the page and UI layout
- `styles.css` — design, responsive layout, and theme styling
- `app.js` — application logic, data storage, event handling, and rendering

## How it works

1. When the page loads, the app reads saved tasks and theme preferences from `localStorage`.
2. Tasks are stored in an array of objects and rendered into the UI.
3. The app supports live search, filter selection, and sorting.
4. When a change occurs, tasks are saved back to `localStorage` so they persist across browser refreshes.

## How to run

Open `index.html` in a modern browser.

## Extend it further

You can enhance this app by adding:

- user authentication and server-side storage
- due date reminders and notifications
- recurring tasks
- subtasks and nested task groups
- tags or labels
- mobile app support with React Native or Flutter
