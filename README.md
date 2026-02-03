# HIIT Timer

A mobile-first, single-page High Intensity Interval Training timer built with **React 18 + TypeScript + Vite**.
No external assets – audio cues are synthesised at runtime via the **Web Audio API**.

---

## Quick Start

```bash
npm install        # install dependencies
npm run dev        # start the Vite dev server  →  http://localhost:5173
```

To produce a production build:

```bash
npm run build      # type-check + bundle  →  dist/
npm run preview    # serve the production bundle locally
```

---

## How It Works – Timer State Machine

The entire workout session is driven by a single state machine inside
[`src/useHiitTimer.ts`](src/useHiitTimer.ts).  There are **five phases**:

```
┌────────┐   GO    ┌────────────┐  0 s   ┌──────┐  0 s   ┌─────┐
│  idle  │───────▶│ countdown  │───────▶│ high │───────▶│ low │
└────────┘         │  (3-2-1)   │        │      │        │     │
                   └────────────┘        └──────┘        └──┬──┘
                                                            │
                          ┌─────────────────────────────────┤
                          │  sets left?                      │ no sets left
                          ▼  yes                             ▼
                        ┌──────┐                      ┌──────────┐
                        │ high │  (next set)          │ complete │
                        └──────┘                      └──────────┘
```

### Phase-by-phase

| Phase | What happens |
|---|---|
| **idle** | Input form is shown; no timer is running. |
| **countdown** | A 3 → 2 → 1 visual countdown.  No audio.  Does **not** count as a set. |
| **high** | The high-intensity interval counts down.  When it reaches 0 an **880 Hz beep** plays immediately and the machine moves to *low*. |
| **low** | The rest interval counts down.  When it reaches 0: if more sets remain a **550 Hz beep** plays and the machine moves to *high* (incrementing the set counter); otherwise an **ascending two-note fanfare** plays and the machine moves to *complete*. |
| **complete** | Timer is stopped.  "DONE" is displayed.  Only *Reset* is available. |

### Pause / Resume

Pausing freezes the remaining time by recording the exact wall-clock
milliseconds left.  Resuming calculates a new target end-time from
`Date.now()` plus the stored remainder, so accuracy is never lost.

### Timing accuracy

Rather than trusting `setInterval` drift, every 100 ms tick computes
remaining time as `endTime - Date.now()`.  `endTime` is an absolute
wall-clock timestamp set once at the start of each phase.  This means
even if the browser throttles the interval (e.g. background tab), the
displayed value is always correct the moment the tab regains focus.

### Audio

All sounds are generated with a single `OscillatorNode` + `GainNode`
per tone (attack 10 ms, exponential decay).  The `AudioContext` is
created lazily inside the GO button's click handler so that the browser
autoplay policy is satisfied.  If the browser does not support
`AudioContext`, the timer continues silently.

---

## File Layout

```
src/
├── main.tsx            – React entry point
├── App.tsx             – Root: swaps InputPanel ↔ TimerDisplay
├── App.css             – All styles (single file, no build-tool CSS deps)
├── audio.ts            – Web Audio API helpers (tone generation)
├── useHiitTimer.ts     – Timer state-machine hook
├── InputPanel.tsx      – Stepper-based config form + validation
└── TimerDisplay.tsx    – Progress ring, phase label, pause/reset controls
```

---

## Edge Cases Handled

| Scenario | Behaviour |
|---|---|
| Seconds ≥ 60 | Stepper `max={59}` clamps the value; validation rejects if bypassed. |
| All-zero duration | GO is disabled; pressing it shows an error message. |
| Repeat count < 1 | Clamped to 1 by the stepper; validation also rejects 0. |
| Session already running | The input form is hidden; only Pause / Reset are available. |
| Reset while running | A confirmation modal must be explicitly dismissed before the timer stops. |
| Repeat = 8 | Exactly 8 High intervals and 8 Low intervals execute; the countdown is not counted as a set. |
| Timer format | Always `mm:ss` with leading zeros (e.g. `01:05`). |
