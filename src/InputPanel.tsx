import { useState } from 'react';

// ---------------------------------------------------------------------------
// Stepper – reusable +/− numeric control
// ---------------------------------------------------------------------------
interface StepperProps {
  label: string;
  value: number;
  onSet: (v: number) => void;
  min: number;
  max?: number;
  /** Pad single-digit values to two chars (e.g. "05"). */
  padZero?: boolean;
}

function Stepper({ label, value, onSet, min, max, padZero = false }: StepperProps) {
  const dec = () => onSet(Math.max(min, value - 1));
  const inc = () => onSet(max !== undefined ? Math.min(max, value + 1) : value + 1);
  const display = padZero ? String(value).padStart(2, '0') : String(value);

  return (
    <div className="stepper">
      <div className="stepper-controls">
        <button className="stepper-btn" onClick={dec} aria-label={`Decrease ${label}`}>
          −
        </button>
        <span className="stepper-value">{display}</span>
        <button className="stepper-btn" onClick={inc} aria-label={`Increase ${label}`}>
          +
        </button>
      </div>
      <span className="stepper-label">{label}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// InputPanel
// ---------------------------------------------------------------------------
interface InputPanelProps {
  onStart: (highDurationSec: number, lowDurationSec: number, repeatCount: number) => void;
}

export default function InputPanel({ onStart }: InputPanelProps) {
  const [highMin, setHighMin] = useState(0);
  const [highSec, setHighSec] = useState(30);
  const [lowMin, setLowMin] = useState(0);
  const [lowSec, setLowSec] = useState(15);
  const [repeat, setRepeat] = useState(8);
  const [error, setError] = useState('');

  /** Returns the first validation error, or null when inputs are legal. */
  const getError = (): string | null => {
    if (highSec > 59 || lowSec > 59) return 'Seconds must be between 0 and 59.';
    if (highMin < 0 || lowMin < 0) return 'Minutes cannot be negative.';
    if (highMin === 0 && highSec === 0) return 'High intensity duration must be > 0.';
    if (lowMin === 0 && lowSec === 0) return 'Rest duration must be > 0.';
    if (repeat < 1) return 'Repeat count must be at least 1.';
    return null;
  };

  const validationError = getError();
  const isValid = validationError === null;

  const handleGo = () => {
    if (!isValid) {
      setError(validationError!);
      return;
    }
    setError('');
    onStart(highMin * 60 + highSec, lowMin * 60 + lowSec, repeat);
  };

  return (
    <div className="input-panel">
      <h1 className="app-title">HIIT TIMER</h1>
      <p className="app-subtitle">configure your workout</p>

      {/* ── High Intensity ──────────────────────────────────────────── */}
      <div className="input-group">
        <div className="input-group-label label-high">HIGH INTENSITY</div>
        <div className="input-row">
          <Stepper label="min" value={highMin} onSet={setHighMin} min={0} padZero />
          <span className="time-sep">:</span>
          <Stepper label="sec" value={highSec} onSet={setHighSec} min={0} max={59} padZero />
        </div>
      </div>

      {/* ── Rest / Low ──────────────────────────────────────────────── */}
      <div className="input-group">
        <div className="input-group-label label-low">REST / LOW</div>
        <div className="input-row">
          <Stepper label="min" value={lowMin} onSet={setLowMin} min={0} padZero />
          <span className="time-sep">:</span>
          <Stepper label="sec" value={lowSec} onSet={setLowSec} min={0} max={59} padZero />
        </div>
      </div>

      {/* ── Repeat ──────────────────────────────────────────────────── */}
      <div className="input-group">
        <div className="input-group-label label-neutral">REPEAT SETS</div>
        <div className="input-row">
          <Stepper label="sets" value={repeat} onSet={setRepeat} min={1} />
        </div>
      </div>

      {/* ── Error ───────────────────────────────────────────────────── */}
      {error && <div className="error-msg">{error}</div>}

      {/* ── GO ──────────────────────────────────────────────────────── */}
      <button className="go-btn" onClick={handleGo} disabled={!isValid}>
        GO
      </button>
    </div>
  );
}
