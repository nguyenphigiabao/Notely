# Notely

A minimal, fast, offline-first Markdown note-taking desktop application built for Windows with **Tauri 2**, **React**, **TypeScript**, and **CodeMirror 6**.

---

## ✨ Features

- **Offline Local Storage (`.md`)**: Every note is saved directly as a standard Markdown file (`*.md`) inside your `Documents\Notely` folder—no proprietary database, no cloud lock-in.
- **CodeMirror 6 Markdown Editor**: Smooth editing experience with Markdown syntax highlighting, adjustable editor font size (`12px` – `22px`), and live word & character counts.
- **3 Themes with Windows Acrylic Vibrancy**:
  - **Liquidly**: Translucent frosted-glass blur over background windows (powered by `window-vibrancy`).
  - **Dark**: Clean solid dark theme.
  - **Light**: Clean solid light theme.
- **Instant Autosave**: Automatically saves changes after 400ms of inactivity, with a real-time save status indicator in the title bar (`Saved`, `Saving...`, `Unsaved`).
- **Fast Search & Note Management**: Filter notes in real time by title or content, create notes instantly, rename notes inline (automatically renaming the `.md` file on disk), and delete with confirmation.
- **Custom Frameless Window**: Minimalist custom title bar with drag support and native window controls.

---

## 📸 Screenshots

> **Note:** Replace the placeholder paths below with your actual screenshots (e.g. saved in `docs/screenshots/`).

| Liquidly Theme | Dark Theme |
| :---: | :---: |
| ![Liquidly Theme](docs/screenshots/liquidly.png) | ![Dark Theme](docs/screenshots/dark.png) |

| Light Theme | Settings Modal |
| :---: | :---: |
| ![Light Theme](docs/screenshots/light.png) | ![Settings Modal](docs/screenshots/settings.png) |

---

## 🚀 Usage

### Managing Notes
1. **Create a note**: Click the new-note icon in the sidebar or press `Ctrl + N`.
2. **Rename a note**: Click the note title in the top bar and type a new name—Notely updates the `.md` filename on disk automatically.
3. **Search notes**: Type in the sidebar search box or press `Ctrl + F` to filter notes by title or content.
4. **Delete a note**: Click the trash icon in the sidebar and confirm deletion.
5. **Open storage folder**: Open **Settings** (gear icon) and click the folder button under **Local Storage (.md)** to open `Documents\Notely` in File Explorer.

### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + N` | Create a new note |
| `Ctrl + F` | Focus the search bar |
| `Ctrl + S` | Save current note immediately |
| `Esc` | Close Settings or Delete confirmation dialog |

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, CodeMirror 6 (`@codemirror/lang-markdown`), Lucide React
- **Desktop / Backend**: Tauri 2 (Rust), `window-vibrancy`, `dirs`, `serde`

---

## 💻 Development & Build

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [Rust](https://www.rust-lang.org/tools/install) (Edition 2024 / `rustc >= 1.92`)
- [Tauri 2 Prerequisites](https://v2.tauri.app/start/prerequisites/) (including WebView2 on Windows)

### Run Locally

```bash
# Install dependencies
npm install

# Start the app in development mode
npm run tauri dev
```

### Build for Production

```bash
# Build installer / executable bundle
npm run tauri build
```

### Lint

```bash
npm run lint
```

---

## 📄 License

This project is licensed under the terms of the [LICENSE](LICENSE) file.
