import InputPanel from './InputPanel';
import TimerDisplay from './TimerDisplay';
import { useHiitTimer } from './useHiitTimer';
import { initAudio } from './audio';

export default function App() {
  const { state, start, pause, resume, reset } = useHiitTimer();

  /**
   * Triggered by the GO button.  initAudio() is called here – inside a
   * synchronous user-gesture handler – so the browser's autoplay policy
   * will allow the AudioContext to resume immediately.
   */
  const handleStart = (highDurationSec: number, lowDurationSec: number, repeatCount: number) => {
    initAudio();
    start({ highDurationSec, lowDurationSec, repeatCount });
  };

  return (
    <div className="app">
      {state.phase === 'idle' ? (
        <InputPanel onStart={handleStart} />
      ) : (
        <TimerDisplay
          phase={state.phase}
          timeRemaining={state.timeRemaining}
          phaseDuration={state.phaseDuration}
          currentSet={state.currentSet}
          totalSets={state.totalSets}
          isPaused={state.isPaused}
          onPause={pause}
          onResume={resume}
          onReset={reset}
        />
      )}
    </div>
  );
}
