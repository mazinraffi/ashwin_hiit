import { useState } from 'react';
import { Phase } from './useHiitTimer';

// ---------------------------------------------------------------------------
// Ring geometry constants
// ---------------------------------------------------------------------------
const RING_R = 100;
const RING_C = 2 * Math.PI * RING_R; // ≈ 628.318  (circumference)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function formatMM_SS(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Returns a short colour-key used to pick CSS classes for the ring, label, etc.
 * "paused" overrides the active phase so everything dims uniformly.
 */
function colorKey(phase: Phase, isPaused: boolean): string {
  if (isPaused) return 'paused';
  switch (phase) {
    case 'high':      return 'high';
    case 'low':       return 'low';
    case 'countdown': return 'countdown';
    default:          return 'complete';
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface TimerDisplayProps {
  phase: Phase;
  timeRemaining: number;  // seconds left in this phase
  phaseDuration: number;  // total seconds of this phase (for progress ring)
  currentSet: number;     // 1-based; 0 while idle / countdown
  totalSets: number;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export default function TimerDisplay({
  phase,
  timeRemaining,
  phaseDuration,
  currentSet,
  totalSets,
  isPaused,
  onPause,
  onResume,
  onReset,
}: TimerDisplayProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  // ── derived ─────────────────────────────────────────────────────────────
  const ck = colorKey(phase, isPaused);
  const progress = phaseDuration > 0 ? timeRemaining / phaseDuration : 0;
  const ringOffset = RING_C * (1 - progress);

  const phaseLabel =
    isPaused              ? 'PAUSED'           :
    phase === 'countdown' ? 'GET READY'       :
    phase === 'high'      ? 'HIGH INTENSITY'  :
    phase === 'low'       ? 'REST / LOW'      :
    phase === 'complete'  ? 'WORKOUT COMPLETE' : '';

  // ── render ──────────────────────────────────────────────────────────────
  return (
    <div className={`timer-screen phase-${ck}`}>

      {/* ── reset confirmation modal ──────────────────────────────────── */}
      {confirmReset && (
        <div className="modal-overlay">
          <div className="modal">
            <p className="modal-question">Stop the current workout?</p>
            <div className="modal-btns">
              <button
                className="modal-btn modal-btn-yes"
                onClick={() => { setConfirmReset(false); onReset(); }}
              >
                Stop
              </button>
              <button className="modal-btn modal-btn-no" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── phase label ─────────────────────────────────────────────── */}
      <div className="phase-label">{phaseLabel}</div>

      {/* ── progress ring + timer value (hidden when complete) ──────── */}
      {phase !== 'complete' && (
        <div className="ring-wrap">
          {/* SVG is rotated -90° so the arc starts at 12 o'clock */}
          <svg className="ring-svg" viewBox="0 0 220 220" width="220" height="220">
            {/* static grey background arc */}
            <circle className="ring-bg" cx="110" cy="110" r={RING_R} />
            {/* animated foreground arc */}
            <circle
              className={`ring-fill ring-${ck}`}
              cx="110"
              cy="110"
              r={RING_R}
              style={{
                strokeDasharray: RING_C,
                strokeDashoffset: ringOffset,
              }}
            />
          </svg>

          {/* value rendered on top of the ring */}
          <div className="ring-value">
            {phase === 'countdown' ? (
              /*
               * key={timeRemaining} forces React to unmount/remount
               * the span every second, so the CSS pop animation re-fires.
               */
              <span key={timeRemaining} className="countdown-num">
                {timeRemaining}
              </span>
            ) : (
              <span className="timer-num">{formatMM_SS(timeRemaining)}</span>
            )}
          </div>
        </div>
      )}

      {/* ── set progress (visible during high / low phases) ───────────── */}
      {(phase === 'high' || phase === 'low') && (
        <div className="set-progress">
          Set {currentSet} &nbsp;/&nbsp; {totalSets}
        </div>
      )}

      {/* ── completion graphic ────────────────────────────────────────── */}
      {phase === 'complete' && (
        <div className="complete-block">
          <div className="complete-big">DONE</div>
          <div className="complete-sub">
            {totalSets} set{totalSets !== 1 ? 's' : ''} completed
          </div>
        </div>
      )}

      {/* ── action buttons ─────────────────────────────────────────────── */}
      <div className="controls">
        {phase !== 'complete' && (
          isPaused
            ? <button className="ctrl-btn ctrl-resume" onClick={onResume}>Resume</button>
            : <button className="ctrl-btn ctrl-pause" onClick={onPause}>Pause</button>
        )}
        <button className="ctrl-btn ctrl-reset" onClick={() => setConfirmReset(true)}>
          Reset
        </button>
      </div>
    </div>
  );
}
