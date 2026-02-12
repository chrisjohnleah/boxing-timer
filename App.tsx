import { useCallback, useMemo } from "react";
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import { useBoxingTimer, Phase } from "./src/hooks/useBoxingTimer";
import { useSound } from "./src/hooks/useSound";

/* ─── helpers ─────────────────────────────────────────────────── */

const fmt = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const PHASE_COLORS: Record<Phase, string> = {
  idle: "#1a1a2e",
  work: "#b71c1c",
  rest: "#1b5e20",
  finished: "#1a1a2e",
};

const PHASE_LABELS: Record<Phase, string> = {
  idle: "READY",
  work: "FIGHT",
  rest: "REST",
  finished: "DONE",
};

/* ─── stepper component ──────────────────────────────────────── */

function Stepper({
  label,
  displayValue,
  onDecrement,
  onIncrement,
}: {
  label: string;
  displayValue: string;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <View style={styles.stepperRow}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          style={styles.stepperBtn}
          onPress={() => {
            Haptics.selectionAsync();
            onDecrement();
          }}
        >
          <Text style={styles.stepperBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{displayValue}</Text>
        <Pressable
          style={styles.stepperBtn}
          onPress={() => {
            Haptics.selectionAsync();
            onIncrement();
          }}
        >
          <Text style={styles.stepperBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ─── main app ───────────────────────────────────────────────── */

export default function App() {
  useKeepAwake();
  const { playBell } = useSound();

  const bellAndBuzz = useCallback(async () => {
    playBell();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, [playBell]);

  const { state, config, start, pause, reset, updateConfig } = useBoxingTimer({
    onRoundStart: bellAndBuzz,
    onRestStart: bellAndBuzz,
    onFinished: bellAndBuzz,
  });

  const bgColor = PHASE_COLORS[state.phase];
  const phaseLabel = PHASE_LABELS[state.phase];

  const displayTime = useMemo(() => {
    if (state.phase === "idle") return fmt(config.workSeconds);
    if (state.phase === "finished") return "0:00";
    return fmt(state.secondsLeft);
  }, [state.phase, state.secondsLeft, config.workSeconds]);

  const isIdle = state.phase === "idle" || state.phase === "finished";

  return (
    <SafeAreaProvider>
    <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
      <StatusBar barStyle="light-content" />

      {/* Phase label */}
      <Text style={styles.phaseLabel}>{phaseLabel}</Text>

      {/* Round indicator */}
      <Text style={styles.roundText}>
        {state.phase === "idle"
          ? `${config.rounds} ROUNDS`
          : state.phase === "finished"
            ? `${config.rounds} ROUNDS COMPLETE`
            : `ROUND ${state.currentRound} / ${config.rounds}`}
      </Text>

      {/* Big timer */}
      <Text style={styles.timer}>{displayTime}</Text>

      {/* Controls */}
      <View style={styles.controls}>
        {state.isRunning ? (
          <Pressable
            style={[styles.mainBtn, styles.pauseBtn]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              pause();
            }}
          >
            <Text style={styles.mainBtnText}>PAUSE</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.mainBtn, styles.startBtn]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              start();
            }}
          >
            <Text style={styles.mainBtnText}>
              {isIdle ? "START" : "RESUME"}
            </Text>
          </Pressable>
        )}

        {!isIdle && (
          <Pressable
            style={[styles.mainBtn, styles.resetBtn]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              reset();
            }}
          >
            <Text style={styles.mainBtnText}>RESET</Text>
          </Pressable>
        )}
      </View>

      {/* Settings — only when idle */}
      {isIdle && (
        <View style={styles.settings}>
          <Stepper
            label="Rounds"
            displayValue={`${config.rounds}`}
            onDecrement={() =>
              updateConfig({ rounds: Math.max(1, config.rounds - 1) })
            }
            onIncrement={() =>
              updateConfig({ rounds: Math.min(20, config.rounds + 1) })
            }
          />
          <Stepper
            label="Work"
            displayValue={fmt(config.workSeconds)}
            onDecrement={() =>
              updateConfig({
                workSeconds: Math.max(30, config.workSeconds - 30),
              })
            }
            onIncrement={() =>
              updateConfig({
                workSeconds: Math.min(600, config.workSeconds + 30),
              })
            }
          />
          <Stepper
            label="Rest"
            displayValue={fmt(config.restSeconds)}
            onDecrement={() =>
              updateConfig({
                restSeconds: Math.max(10, config.restSeconds - 10),
              })
            }
            onIncrement={() =>
              updateConfig({
                restSeconds: Math.min(300, config.restSeconds + 10),
              })
            }
          />
        </View>
      )}
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

/* ─── styles ─────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  phaseLabel: {
    fontSize: 22,
    fontWeight: "700",
    color: "rgba(255,255,255,0.6)",
    letterSpacing: 6,
    marginBottom: 4,
  },
  roundText: {
    fontSize: 16,
    fontWeight: "600",
    color: "rgba(255,255,255,0.45)",
    letterSpacing: 2,
    marginBottom: 12,
  },
  timer: {
    fontSize: 120,
    fontWeight: "200",
    color: "#fff",
    fontVariant: ["tabular-nums"],
    lineHeight: 130,
  },
  controls: {
    flexDirection: "row",
    gap: 16,
    marginTop: 32,
  },
  mainBtn: {
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 40,
    minWidth: 140,
    alignItems: "center",
  },
  startBtn: { backgroundColor: "rgba(255,255,255,0.2)" },
  pauseBtn: { backgroundColor: "rgba(255,255,255,0.15)" },
  resetBtn: { backgroundColor: "rgba(255,255,255,0.08)" },
  mainBtnText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 2,
  },
  settings: {
    marginTop: 48,
    width: "100%",
    gap: 12,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepperLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnText: {
    fontSize: 24,
    fontWeight: "400",
    color: "#fff",
  },
  stepperValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    minWidth: 50,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
});
