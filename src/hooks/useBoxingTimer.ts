import { useCallback, useEffect, useRef, useState } from "react";

export type Phase = "idle" | "work" | "rest" | "finished";

export interface TimerConfig {
  rounds: number;
  workSeconds: number;
  restSeconds: number;
  warningSeconds: number;
}

export interface TimerState {
  phase: Phase;
  currentRound: number;
  secondsLeft: number;
  isRunning: boolean;
}

interface Callbacks {
  onRoundStart?: () => void;
  onRestStart?: () => void;
  onFinished?: () => void;
  onWarning?: (secondsLeft: number) => void;
}

const DEFAULT_CONFIG: TimerConfig = {
  rounds: 6,
  workSeconds: 180, // 3 min
  restSeconds: 60, // 1 min
  warningSeconds: 10,
};

export function useBoxingTimer(callbacks?: Callbacks) {
  const [config, setConfig] = useState<TimerConfig>(DEFAULT_CONFIG);
  const [state, setState] = useState<TimerState>({
    phase: "idle",
    currentRound: 0,
    secondsLeft: 0,
    isRunning: false,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef(state);
  const configRef = useRef(config);
  const cbRef = useRef(callbacks);

  // Keep refs in sync
  stateRef.current = state;
  configRef.current = config;
  cbRef.current = callbacks;

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    setState((prev) => {
      if (!prev.isRunning) return prev;

      const next = prev.secondsLeft - 1;

      if (next > 0) {
        // Fire warning in last N seconds of work or rest
        if (next <= configRef.current.warningSeconds) {
          setTimeout(() => cbRef.current?.onWarning?.(next), 0);
        }
        return { ...prev, secondsLeft: next };
      }

      // Time's up for current phase
      if (prev.phase === "work") {
        if (prev.currentRound >= configRef.current.rounds) {
          // All rounds done
          setTimeout(() => cbRef.current?.onFinished?.(), 0);
          return { phase: "finished", currentRound: prev.currentRound, secondsLeft: 0, isRunning: false };
        }
        // Go to rest
        setTimeout(() => cbRef.current?.onRestStart?.(), 0);
        return { ...prev, phase: "rest", secondsLeft: configRef.current.restSeconds };
      }

      if (prev.phase === "rest") {
        // Start next round
        const nextRound = prev.currentRound + 1;
        setTimeout(() => cbRef.current?.onRoundStart?.(), 0);
        return { ...prev, phase: "work", currentRound: nextRound, secondsLeft: configRef.current.workSeconds };
      }

      return prev;
    });
  }, []);

  useEffect(() => {
    if (state.isRunning) {
      clearTimer();
      intervalRef.current = setInterval(tick, 1000);
    } else {
      clearTimer();
    }
    return clearTimer;
  }, [state.isRunning, tick, clearTimer]);

  const start = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "idle" || s.phase === "finished") {
      // Fresh start
      cbRef.current?.onRoundStart?.();
      setState({
        phase: "work",
        currentRound: 1,
        secondsLeft: configRef.current.workSeconds,
        isRunning: true,
      });
    } else {
      // Resume
      setState((prev) => ({ ...prev, isRunning: true }));
    }
  }, []);

  const pause = useCallback(() => {
    setState((prev) => ({ ...prev, isRunning: false }));
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    setState({ phase: "idle", currentRound: 0, secondsLeft: 0, isRunning: false });
  }, [clearTimer]);

  const updateConfig = useCallback((partial: Partial<TimerConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  return { state, config, start, pause, reset, updateConfig };
}
