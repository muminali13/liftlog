# Liftlog

**Try it:** https://muminali13.github.io/liftlog/

A simple workout log for the gym. It has no dependencies and no build step. All data stays in the browser's `localStorage` on each device.

## Run

```powershell
node serve.js
```

Then open http://localhost:5174.

## Features

- **Daily log.** Step between days, see each exercise and its sets, and add a note to a workout.
- **Exercise library.** About 45 built-in exercises across 8 colour-coded categories. You can add your own exercises and categories.
- **Exercise types.** Weight and reps, reps only, time, or distance and time.
- **Fast set entry.** −/+ steppers with a per-exercise weight increment. The form starts with your last set, and you can tap a set to edit or delete it.
- **Personal records.** A 🏆 marks any set that beats your previous best (estimated 1RM, Epley formula).
- **Assisted exercises.** For machines where the weight is help (detected from "assist" in the name, or switched on in the exercise editor), less weight counts as progress. Strength estimates use bodyweight minus the assistance, from the optional bodyweight in Settings (75 kg if not set). Assisted sets are left out of volume.
- **Gym streak.** The top of Progress and today's Log show how many weeks in a row you've trained (Monday to Sunday), your best, and the last 16 weeks.
- **Progress tab.** One range selector (1M to All) drives the whole page:
  - Headline tiles comparing each number with the previous period: workouts, workouts per week, sets, volume, sets per workout and PRs.
  - A chart of workouts, sets or volume per week, or per month for long ranges.
  - Exercise progress graphs, with the change from start to now.
  - Biggest gains, with sparklines.
  - Sets per muscle group, with when each was last trained.
  - Recent personal records.
  - Every chart has a tap/hover tooltip.
- **History, graphs and records** for each exercise: est. 1RM, max weight, volume, reps, distance, time and pace, over 1M/3M/6M/1Y/all.
- **Calendar.** Workout days are dotted with the categories trained.
- **Copy a workout** from the previous session or from any date.
- **Rest timer.** It starts automatically after each set, with ±15s buttons and a beep and vibration when it ends.
- **Units:** kg or lbs, and km or mi.
- **Backup:** export and import JSON, or export your sets as CSV.
- **CSV import** from FitNotes exports (or Liftlog's own CSV). You can pick several files at once. When exports overlap, each day is imported once, from the most complete copy. Re-importing replaces the earlier import instead of duplicating it, and 0-rep sets are skipped.

## Sync (optional)

On a static host like GitHub Pages, Liftlog keeps everything on the device. If you self-host it with `.server/server.js` behind the same origin, it also syncs between devices. Every device keeps its own copy in `localStorage`, so the app works offline. It syncs with the server at startup, shortly after each change, when the app comes back to the foreground, and every 30 seconds.

- `js/merge.js` holds the merge rules, shared by the browser and the server. Each category, exercise and set carries a last-changed time `u`, and deletions are kept as tombstones in `dead`. The newer change wins, record by record. Notes merge per date, and settings merge as a whole.
- Category and exercise ids are based on their names (`c:chest`, `x:lat-pulldown`), so two devices never create duplicates. CSV-imported sets get ids from their date and row (`csv:2026-09-10:3`), so importing the same files on two devices doesn't double up.
- `.server/server.js` is the sync API: `POST api/sync`, `GET api/state` and `GET api/health`. It has no dependencies. `node serve.js` also serves it locally, with data in `.server/data/`.

