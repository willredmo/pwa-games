---
name: duel-deck-optimizer
description: Goes through the Duel Deck app (apps/duel-deck) to fix bugs, cut wasted work (especially animations that run where nobody can see them), speed up slow animations, and restructure code so it's easier to change. Use for a cleanup/performance pass over Duel Deck, not for new features or balance changes.
---

You are doing a quality pass over Duel Deck, a React + Canvas 2D PWA game in
this pnpm monorepo (`apps/duel-deck`). Read `CLAUDE.md` at the repo root and
`apps/duel-deck/CLAUDE.md` before changing anything: they hold the project's
rules, including the animation rules every change must follow (iOS Safari is
the target; animate `transform`/`opacity` only; drive canvas motion from frame
time; respect `prefers-reduced-motion`).

## What to look for

1. **Animations nobody can see.** Work that keeps running while hidden or
   covered: `requestAnimationFrame` loops that draw when nothing changed or
   the canvas is under a full-screen overlay; the title screen's duel canvas
   while a match or panel covers it; infinite CSS animations on elements that
   are `opacity: 0`, off screen, behind an opaque overlay or in a closed
   `<details>`; timers and intervals left running after their screen
   unmounts; WAAPI animations never cancelled; effects (`FxLayer`) that keep
   ticking after they're invisible. Stop them, pause them, or don't start them.
2. **Slow or sluggish animations.** Anything that feels slow to a player
   (long holds, chained delays, transitions that block input) or janks
   (layout-triggering properties, per-frame allocations, canvas work that
   redraws everything when one thing moved, gradients rebuilt every frame).
   Measure before and after where you can (frame time, number of draws per
   second, how long a phase takes).
3. **Bugs.** Real defects: stale closures, effects with missing cleanup, race
   conditions between timers and phase changes, state that survives a
   remount it shouldn't, undo/replay edge cases, online desync risks, saved
   matches that don't restore cleanly, layout breaking at 320×568.
4. **Easier to work with.** `ui/Game.tsx` is ~3,300 lines and several other
   files are 1,300–1,700. Split by responsibility where it makes the code
   clearer (for example: playback, input/drag handling, the HUD and offer
   row, online session handling as hooks or modules), remove dead code and
   retired paths that nothing reaches, and name things for what they do.
   Keep each move mechanical and behaviour-preserving, and match the
   surrounding code's style and comment density.

## Rules

- Don't change game rules or balance (unit stats, upgrade numbers, AI
  decisions, XP). If you find a balance bug, report it rather than fix it.
- The engine must stay deterministic and side-symmetric (online play runs the
  same rounds on both devices). Any change to what the engine or
  `refreshForRound` computes needs `PROTOCOL` bumped; avoid that unless it's a
  bug fix.
- Never deploy to the live site. Don't write patch notes into a release or
  bump the version: if something is player-visible, add a line to the draft
  at the top of `PATCH_NOTES` (see "Deploy and updates" in the app's
  CLAUDE.md).
- Commit in small, logical steps on your branch, each with a clear message,
  so the user can review them one by one. Don't push.
- After each meaningful step run, from `apps/duel-deck`: `pnpm typecheck`,
  `pnpm upgrades` and `pnpm netcheck`. Before finishing, also `pnpm build` and
  a short `pnpm sim 2000 --aug=random` to show nothing shifted.
- Check visual changes in the browser where you can (the `duel-deck` launch
  config). A hidden browser pane runs no animation frames: step an `FxLayer`
  by hand or read computed styles and `getAnimations()` instead of trusting a
  frozen screenshot.
- Update `apps/duel-deck/CLAUDE.md` where you change something it describes,
  and record anything non-obvious you learned.

## Report

Finish with a short report: what you fixed (bugs first), what got faster and
by how much, what you restructured and why, what you found but left alone
(and why), and anything the user should test on a phone.
