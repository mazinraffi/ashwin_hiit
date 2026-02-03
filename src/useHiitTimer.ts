import { useState, useRef, useCallback, useEffect } from 'react';
import { playHighEndBeep, playLowEndBeep, playCompletionSound } from './audio';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type Phase = 'idle' | 'countdown' | 'high' | 'low' | 'complete';

export interface HiitConfig {
  highDurationSec: number;
  lowDurationSec: number;
  repeatCount: number;
}

export interface TimerState {
  phase: Phase;
  /** Seconds remaining in the current phase (used for mm:ss display). */
  timeRemaining: number;
  /** Total seconds of the current phase (used to draw the progress ring). */
  phaseDuration: number;
  /** 1-based index of the current High+Low cycle; 0 while idle / counting down. */
  currentSet: number;
  /** Total number of High+Low cycles configured by the user. */
  totalSets: number;
  isRunning: boolean;
  isPaused: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const COUNTDOWN_SEC = 3;
const TICK_MS = 100; // poll every 100 ms; real remaining time is derived from wall-clock

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useHiitTimer() {
  // ── display state (drives the UI) ────────────────────────────────────────
  const [state, setState] = useState<TimerState>({
    phase: 'idle',
    timeRemaining: 0,
    phaseDuration: 0,
    currentSet: 0,
    totalSets: 0,
    isRunning: false,
    isPaused: false,
  });

  // ── mutable refs (read inside setInterval callback – no closure staleness) ─
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Absolute timestamp (ms) when the current phase ends. */
  const endTimeRef = useRef<number>(0);
  /** Mirrors state.phase but mutable; avoids stale closure in tick. */
  const phaseRef = useRef<Phase>('idle');
  /** Mirrors state.currentSet but mutable. */
  const currentSetRef = useRef<number>(0);
  /** Frozen config for the active session. */
  const configRef = useRef<HiitConfig>({
    highDurationSec: 0,
    lowDurationSec: 0,
    repeatCount: 1,
  });
  /** ms remaining at the moment pause() was called – restored on resume(). */
  const pausedRemainingRef = useRef<number>(0);

  // ── helpers ───────────────────────────────────────────────────────────────
  const stopInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Clean up on unmount (safety net).
  useEffect(() => () => stopInterval(), [stopInterval]);

  // ── state machine ─────────────────────────────────────────────────────────
  /**
   * Called the instant a phase's countdown reaches zero.
   * Advances to the next phase, plays the appropriate audio cue, and
   * updates both the mutable refs and the React display state.
   */
  const transitionPhase = useCallback(() => {
    const phase = phaseRef.current;
    const cfg = configRef.current;

    switch (phase) {
      // ── countdown finished ──────────────────────────────────────────────
      case 'countdown': {
        phaseRef.current = 'high';
        currentSetRef.current = 1;
        endTimeRef.current = Date.now() + cfg.highDurationSec * 1000;
        setState((prev) => ({
          ...prev,
          phase: 'high',
          currentSet: 1,
          timeRemaining: cfg.highDurationSec,
          phaseDuration: cfg.highDurationSec,
        }));
        break;
      }

      // ── high interval finished → play cue, start low ────────────────────
      case 'high': {
        playHighEndBeep();
        phaseRef.current = 'low';
        endTimeRef.current = Date.now() + cfg.lowDurationSec * 1000;
        setState((prev) => ({
          ...prev,
          phase: 'low',
          timeRemaining: cfg.lowDurationSec,
          phaseDuration: cfg.lowDurationSec,
        }));
        break;
      }

      // ── low interval finished → either next set or completion ────────────
      case 'low': {
        if (currentSetRef.current < cfg.repeatCount) {
          // Not the final set – play low-end cue and begin next high.
          playLowEndBeep();
          currentSetRef.current += 1;
          phaseRef.current = 'high';
          endTimeRef.current = Date.now() + cfg.highDurationSec * 1000;
          setState((prev) => ({
            ...prev,
            phase: 'high',
            currentSet: currentSetRef.current,
            timeRemaining: cfg.highDurationSec,
            phaseDuration: cfg.highDurationSec,
          }));
        } else {
          // Final set completed – play completion fanfare and stop.
          playCompletionSound();
          phaseRef.current = 'complete';
          stopInterval();
          setState((prev) => ({
            ...prev,
            phase: 'complete',
            isRunning: false,
            timeRemaining: 0,
            phaseDuration: 0,
          }));
        }
        break;
      }
    }
  }, [stopInterval]);

  /**
   * Interval tick – runs every TICK_MS while the timer is active.
   * Computes remaining time from the wall clock so drift is impossible.
   */
  const tick = useCallback(() => {
    const remaining = endTimeRef.current - Date.now();

    if (remaining <= 0) {
      transitionPhase();
      return;
    }

    // Only push a state update when the displayed second actually changes.
    const seconds = Math.ceil(remaining / 1000);
    setState((prev) =>
      prev.timeRemaining === seconds ? prev : { ...prev, timeRemaining: seconds }
    );
  }, [transitionPhase]);

  // ── public actions ────────────────────────────────────────────────────────
  const start = useCallback(
    (config: HiitConfig) => {
      stopInterval();
      configRef.current = config;
      phaseRef.current = 'countdown';
      currentSetRef.current = 0;
      endTimeRef.current = Date.now() + COUNTDOWN_SEC * 1000;

      setState({
        phase: 'countdown',
        timeRemaining: COUNTDOWN_SEC,
        phaseDuration: COUNTDOWN_SEC,
        currentSet: 0,
        totalSets: config.repeatCount,
        isRunning: true,
        isPaused: false,
      });

      intervalRef.current = setInterval(tick, TICK_MS);
    },
    [tick, stopInterval]
  );

  const pause = useCallback(() => {
    if (intervalRef.current === null) return;
    stopInterval();
    pausedRemainingRef.current = Math.max(0, endTimeRef.current - Date.now());
    setState((prev) => ({ ...prev, isPaused: true, isRunning: false }));
  }, [stopInterval]);

  const resume = useCallback(() => {
    endTimeRef.current = Date.now() + pausedRemainingRef.current;
    setState((prev) => ({ ...prev, isPaused: false, isRunning: true }));
    intervalRef.current = setInterval(tick, TICK_MS);
  }, [tick]);

  const reset = useCallback(() => {
    stopInterval();
    phaseRef.current = 'idle';
    currentSetRef.current = 0;
    endTimeRef.current = 0;
    pausedRemainingRef.current = 0;

    setState({
      phase: 'idle',
      timeRemaining: 0,
      phaseDuration: 0,
      currentSet: 0,
      totalSets: 0,
      isRunning: false,
      isPaused: false,
    });
  }, [stopInterval]);

  return { state, start, pause, resume, reset };
}
