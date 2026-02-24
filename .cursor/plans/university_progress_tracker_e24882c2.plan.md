---
name: University Progress Tracker
overview: Build a single-page university progress tracker using the existing React + TailwindCSS + TanStack Router stack. Subjects are displayed as styled rectangles grouped in columns by year/semester, connected by SVG arrows showing prerequisite dependencies. All data is persisted in IndexedDB with an import/export JSON feature.
todos:
  - id: types-db
    content: Create types (src/lib/types.ts) and IndexedDB persistence layer (src/lib/db.ts)
    status: completed
  - id: hook
    content: Create useSubjects hook (src/hooks/useSubjects.ts) with CRUD and reactive state
    status: completed
  - id: subject-card
    content: Build SubjectCard component with 4 status styles and locked state
    status: completed
  - id: arrow-overlay
    content: Build ArrowOverlay SVG component to draw bezier dependency arrows
    status: completed
  - id: canvas
    content: Build Canvas component with semester columns, cards, and arrow overlay
    status: completed
  - id: form-modal
    content: Build SubjectFormModal for add/edit with dependency picker
    status: completed
  - id: import-export
    content: Build ImportExport component for JSON file download/upload
    status: completed
  - id: main-page
    content: Wire everything into src/routes/index.tsx, replace demo page
    status: completed
  - id: polish
    content: "Polish UI: empty state, responsive scrolling, status cascade logic, tooltips"
    status: completed
isProject: false
---

# University Progress Tracker

## Architecture

```mermaid
graph TD
    subgraph dataLayer [Data Layer]
        IDB["IndexedDB (idb-keyval)"]
        Hook["useSubjects() hook"]
    end
    subgraph ui [UI Layer]
        Canvas["Main Canvas (SVG + HTML overlay)"]
        SemesterCol["Semester Columns"]
        SubjectCard["Subject Cards"]
        Arrows["SVG Dependency Arrows"]
        Sidebar["Add/Edit Sidebar Panel"]
        ImportExport["Import / Export JSON"]
    end
    IDB --> Hook
    Hook --> Canvas
    Canvas --> SemesterCol
    SemesterCol --> SubjectCard
    SubjectCard --> Arrows
    Canvas --> Sidebar
    Canvas --> ImportExport
```



## Data Model

Each **Subject** will have:

- `id`: unique string (nanoid)
- `name`: string
- `code`: optional course code (e.g. "MAT101")
- `semester`: number (1, 2, 3...) used for grouping columns
- `status`: `"pendiente" | "cursando" | "regular" | "aprobada"`
- `dependencies`: array of subject IDs (prerequisites)

Stored in **IndexedDB** via a lightweight wrapper (`idb-keyval` or raw IDB helper) for reliability with larger datasets. A custom React hook (`useSubjects`) will handle CRUD and expose reactive state.

## Visual Layout

- The main view is a **horizontally scrollable canvas** with one **column per semester/year**.
- Each column has a header ("Semester 1", "Semester 2", etc.) and lists its subjects vertically as styled rectangles.
- **SVG arrows** are drawn between subject cards to show dependency relationships. Arrows go from a prerequisite card to its dependent card, spanning across columns.
- The canvas uses a combination of HTML (for cards) and an SVG overlay (for arrows), using `getBoundingClientRect()` to compute arrow endpoints relative to the canvas container.

## Subject Card States & Styling

Each card is a rounded rectangle with distinct visual treatment per status:


| Status        | Style                                        |
| ------------- | -------------------------------------------- |
| **Pendiente** | Gray background, muted text                  |
| **Cursando**  | Blue/indigo background, white text           |
| **Regular**   | Amber/yellow background, dark text           |
| **Aprobada**  | Green background, white text, checkmark icon |


- A card whose **dependencies are not all "aprobada"** will appear **locked** (reduced opacity, lock icon, no status change allowed).
- Clicking a card opens a **detail/edit panel** (slide-in sidebar or modal) to change status, edit name, code, semester, and manage dependencies.

## Dependency Arrows

- Arrows are rendered as SVG `<path>` elements using cubic bezier curves for a clean look.
- Arrow color matches the prerequisite's status color (green if aprobada, gray otherwise) so the user can visually see which paths are "unlocked."
- Arrows connect from the **right edge** of the prerequisite card to the **left edge** of the dependent card.

## Key Files to Create / Modify

- `**[src/routes/index.tsx](src/routes/index.tsx)`** - Replace the demo landing page with the main tracker view.
- `**src/lib/db.ts**` - IndexedDB persistence layer (open DB, get/set subjects list).
- `**src/hooks/useSubjects.ts**` - React hook wrapping DB access with `useState`/`useEffect`, exposes subjects array and CRUD functions.
- `**src/components/Canvas.tsx**` - Main canvas component: renders semester columns, subject cards, and SVG arrow overlay.
- `**src/components/SubjectCard.tsx**` - Individual subject rectangle with status styling, lock state, click handler.
- `**src/components/ArrowOverlay.tsx**` - SVG overlay that computes and draws dependency arrows between cards.
- `**src/components/SubjectFormModal.tsx**` - Modal/sidebar for adding and editing a subject (name, code, semester, dependencies picker, status).
- `**src/components/ImportExport.tsx**` - Buttons to export all data as JSON file download, and import from a JSON file input.
- `**src/lib/types.ts**` - TypeScript interfaces (`Subject`, `SubjectStatus`).

## Interaction Flow

1. **First visit**: Empty state with a prompt to add subjects or import a JSON file.
2. **Add subject**: Click "+" button, fill form (name, code, semester, optional dependencies from existing subjects).
3. **Change status**: Click a card -> if all dependencies are "aprobada", user can cycle/select status. If not, card shows lock icon and tooltip explaining which prerequisites are missing.
4. **Dependency validation**: When a subject is set to "aprobada", its dependents become unlockable. If a subject is moved back from "aprobada", any dependent that was "cursando" or "regular" gets reset to "pendiente" (with confirmation).
5. **Import/Export**: Export downloads a `.json` file. Import reads a `.json` file and merges/replaces data (with confirmation).

## Dependencies to Install

- `**nanoid`** - for generating unique subject IDs.
- No additional UI or graph library needed; arrows will be hand-drawn with SVG for full control and zero bloat.

