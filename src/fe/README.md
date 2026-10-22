# EduPath frontend

React + TypeScript + Vite. Run commands from `src/fe`.

```text
src/
  main.tsx                  # Entry point; preserves global CSS load order
  app/                      # App shell, role navigation, focus-mode hook
  features/
    assessments/            # Official tests, sessions, assessment state model
    assistant/              # Shared learning-chat presentation and lesson adapter
    budget/                 # AI budget calculations and panel
    family/                 # Parent/child context
    learning/               # Learning, knowledge and teacher workspaces
    practice/               # Practice workspace and question browser
    school/
      setup/                # School setup, cohorts, intake, classes and staffing
  shared/
    api/                    # HTTP/local-transport boundary and common data types
    quiz/                   # Common question-taking layout and navigation
    table/                  # Sorting helpers and hook
    ui/                     # Shared controls, feedback and pagination
  preview/                  # In-memory transport and synthetic fixtures
  styles/                   # Existing application-wide styles
tests/                      # Unit and integration tests (*.test.ts/tsx)
public/                     # Static assets and favicon
```

Only referenced artwork belongs in `public/`: Vite copies every public file into the production build. Current login art is `assets/edupath-robot-cutout.png`; generation history belongs in `docs/artwork/`. See [unused FE cleanup](../../docs/43_FRONTEND_UNUSED_CLEANUP.md). TypeScript checks unused locals/parameters; exported components and dynamically named CSS still require a caller review before deletion.

Feature-specific CSS stays with its feature when already isolated. Global styles remain in `styles/` and keep their existing import order; moving files does not change their scope.

Tests are development checks, not application screens. `vite.config.ts` discovers them in `tests/`; TypeScript also checks them. Production bundling starts at `src/main.tsx`, which does not import tests.

## Commands

```sh
npm run dev
npm test
npm run build
```

Open `/?preview=1` for the local demonstration adapter. Preview data is tab-local and is reset on reload. It does not replace live API authorization or persistence.

## Conventions

- Put feature-specific UI and rules in the corresponding feature folder.
- Put genuinely reused controls/helpers in `shared/`; generic pagination must not depend on the practice module.
- Keep synthetic fixtures and the local transport in `preview/`.
- Put regression tests in `tests/` and import the actual modules being checked.
- Do not add barrel exports or path aliases merely to hide dependencies.

The larger `App.tsx`, `Workspace.tsx` and `LMS.tsx` still contain multiple views. This reorganization moves files and updates imports; it does not claim those modules have already been split into smaller components.

Authentication UI and session lifecycle now live in `src/features/auth/`. Use the app without `?preview=1` for real API login; see [authentication verification](../../docs/38_AUTHENTICATION_INTEGRATION.md).
