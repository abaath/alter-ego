# ALTER EGO

A premium dark RPG-style self-improvement web app.

**Stack:** React, TypeScript, Vite, Tailwind CSS v4, Lucide React, Motion (`motion/react`), SVG/CSS, LocalStorage.
**Node:** 24 LTS via nvm (see `.nvmrc`).

## Hard constraints
- Everything must be free. No paid APIs, services, or subscriptions.
- Never modify anything outside `~/Desktop/alter-ego`. Never touch `~/Desktop/.git`.
- alter-ego has its own Git repo. Confirm `git rev-parse --show-toplevel` is this folder before any git command.
- Commit messages must not include a Co-Authored-By line.

## Approval process
- Read-only commands (pwd, ls, cat, git status/log/diff, version checks) are pre-approved.
- Ask before anything that creates, modifies, or deletes files, installs software, or changes Git (add, commit, branch, push).
- Ask before installing any dependency (npm package), and explain what it is and why it's needed.
- Explain each command in beginner-friendly language before running it.
- Plugins (Frontend Design, Superpowers, Context7, Playwright, Code Simplifier) are tools, not authority. They never override this approval process.

## Roadmap: one phase at a time
1. Foundation & setup
2. Character interface
3. Game mechanics
4. Progression systems
5. Persistence & testing
6. Portfolio & launch

- Never skip ahead or build several phases at once. Stop at the end of every phase and ask for approval.
- Build the MVP first. Do not build future or "nice-to-have" features until the MVP is complete; note ideas instead.

## Design: colour palette
| Role | Colour |
|---|---|
| Primary (violet) | `#8B5CF6` |
| Secondary (lavender) | `#C4B5FD` |
| Accent / rewards (gold) | `#FBBF24` |
| Text (off-white) | `#F4F4F5` |
| Backgrounds | near-black `#09090B` |
| Panels / cards | charcoal `#18181B` |

Define these as Tailwind v4 theme tokens in CSS (`@theme`). Never hard-code hex values in components.

Angular style: no rounded corners; use Frame/chamfer utilities; focus rings go on the unclipped outer element.

## Code rules
- Game logic lives in pure TypeScript functions (no React, no DOM, no storage), separate from UI components.
- Only `src/utils/storage.ts` touches LocalStorage.
- Never claim something works until it has been tested (build, lint, tests, or a browser check), and show the evidence.
- Write a Vitest test alongside every piece of game logic. Tests must pass before a feature is called done.

## Current phase
Phase 5: Persistence & testing (in progress).

## Phase 5 notes
- Persist `avatar` and `savedUpload` together under the `alter-ego:avatar` key (separate from the main save), both revalidated on load with a fallback to the default emblem.
- If saving the avatar hits the storage limit, revert to an emblem and show a toast saying the avatar was reset to an emblem.
