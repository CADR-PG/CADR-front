# 🧩 3D Graphics Editor – Frontend

This is the **frontend application** for a web-based **3D graphics editor**. It uses **React** and **Vite** to deliver a fast and interactive user interface for creating, editing, and exporting 3D scenes in real time.

## 🚀 Technologies

- **React** – for building the user interface
- **Vite** – fast development and build tool
- **Three.js** – for 3D rendering
- **React Three Fiber** – React renderer for Three.js
- **SASS** – for styling 

## ✨ Features

- 🌀 Camera orbit, zoom, and pan
- ✋ Object transformations: move, scale, rotate
- 🎨 Material and color editor
- 💾 Scene export and import

## 🧑‍💻 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/CADR-PG/CADR-front.git
cd CADR-front
```
### 2. Instal dependencies
```bash
npm i
```
### 3. Run dev server
```bash
npm run dev
```

### 4. Run tests
```bash
npm test               # single run (CI)
npm run test:watch     # watch mode
npm run test:coverage  # with coverage report (coverage/index.html)
```

Tests live in `tests/`:

- `tests/unit` – isolated tests of the engine core (ECS, EntityManager,
  Hierarchy, Command/undo, EventBus, …), stores and utilities,
- `tests/integration` – several real modules working together (scene loading
  with nested scenes, editing session with undo, game loop, API client token
  refresh) and React integration (`tests/integration/react`, run in jsdom).

Tests marked `BUG:` with `it.fails` document known defects – they pass as long
as the defect exists. After fixing it, change `it.fails` to `it`.
