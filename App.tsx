import { useCallback, useMemo } from "react";
import {
  type DimensionValue,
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
import { BoxingGlove } from "./src/components/BoxingGlove";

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
  const { playBell, playClacker, playFinalBell } = useSound();

  const bellAndBuzz = useCallback(() => {
    playBell();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, [playBell]);

  const finalBellAndBuzz = useCallback(() => {
    playFinalBell();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [playFinalBell]);

  const onWarning = useCallback(
    (secondsLeft: number) => {
      playClacker();
      if (secondsLeft <= 3) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [playClacker]
  );

  const { state, config, start, pause, reset, updateConfig } = useBoxingTimer({
    onRoundStart: bellAndBuzz,
    onRestStart: bellAndBuzz,
    onFinished: finalBellAndBuzz,
    onWarning,
  });

  const bgColor = PHASE_COLORS[state.phase];
  const phaseLabel = PHASE_LABELS[state.phase];
  const phaseAccent =
    state.phase === "work"
      ? "#ff5252"
      : state.phase === "rest"
        ? "#4caf50"
        : "#8e8e93";

  const displayTime = useMemo(() => {
    if (state.phase === "idle") return fmt(config.workSeconds);
    if (state.phase === "finished") return "0:00";
    return fmt(state.secondsLeft);
  }, [state.phase, state.secondsLeft, config.workSeconds]);
  const progress = useMemo(() => {
    if (state.phase === "work" || state.phase === "rest") {
      const duration =
        state.phase === "rest" ? config.restSeconds : config.workSeconds;
      if (duration <= 0) return 0;
      return 1 - state.secondsLeft / duration;
    }
    if (state.phase === "finished") return 1;
    return 0;
  }, [
    state.phase,
    state.secondsLeft,
    config.workSeconds,
    config.restSeconds,
  ]);

  const progressPct: DimensionValue = `${Math.min(
    100,
    Math.max(0, Math.round(progress * 100))
  )}%`;

  const phaseHint = useMemo(() => {
    const s = state.secondsLeft;
    const dur =
      state.phase === "work" ? config.workSeconds : config.restSeconds;
    const pct = dur > 0 ? s / dur : 0;

    const warn = config.warningSeconds;
    if (state.phase === "work") {
      if (s <= 3) return "LAST SECONDS!";
      if (s <= warn) return `${s} SECONDS!`;
      if (s <= 30) return "Dig deep, almost there";
      if (pct < 0.35) return "Final stretch, don't quit";
      if (pct < 0.5) return "Halfway, keep pushing";
      if (pct < 0.75) return "Stay sharp, find your rhythm";
      return "Hands up, let's go";
    }
    if (state.phase === "rest") {
      if (s <= 3) return "GET READY!";
      if (s <= warn) return "Round starting soon";
      if (pct < 0.5) return "Shake it out, stay loose";
      return "Breathe and recover";
    }
    if (state.phase === "finished") return "Session complete";
    return "Tap START to begin";
  }, [state.phase, state.secondsLeft, config.workSeconds, config.restSeconds, config.warningSeconds]);

  const isIdle = state.phase === "idle" || state.phase === "finished";

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
        <StatusBar barStyle="light-content" />

        <View style={styles.bgGlowTop} />
        <View style={styles.bgGlowBottom} />
        <View pointerEvents="none" style={styles.watermarkWrap}>
          <BoxingGlove size={280} color="#ffffff" opacity={0.06} />
        </View>

        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.appTitle}>BOXING TIMER</Text>
            <View style={[styles.phasePill, { borderColor: phaseAccent }]}>
              <Text style={[styles.phasePillText, { color: phaseAccent }]}>
                {phaseLabel}
              </Text>
            </View>
          </View>

          {/* Timer Card */}
          <View style={styles.timerCard}>
            <Text style={styles.roundIndicator}>
              {state.phase === "idle"
                ? `${config.rounds} ROUNDS`
                : state.phase === "finished"
                  ? `${config.rounds} ROUNDS COMPLETE`
                  : `ROUND ${state.currentRound} / ${config.rounds}`}
            </Text>

            <Text style={styles.timer}>{displayTime}</Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: progressPct, backgroundColor: phaseAccent },
                ]}
              />
            </View>

            <Text style={styles.phaseHint}>{phaseHint}</Text>
          </View>

          {/* Meta Chips */}
          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Text style={styles.metaLabel}>WORK</Text>
              <Text style={styles.metaValue}>{fmt(config.workSeconds)}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaLabel}>REST</Text>
              <Text style={styles.metaValue}>{fmt(config.restSeconds)}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaLabel}>ROUNDS</Text>
              <Text style={styles.metaValue}>{config.rounds}</Text>
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controlsStack}>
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
                style={[styles.secondaryBtn, styles.resetBtn]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  reset();
                }}
              >
                <Text style={styles.secondaryBtnText}>RESET</Text>
              </Pressable>
            )}
          </View>

          {/* Settings — only when idle */}
          {isIdle && (
            <View style={styles.settingsCard}>
              <Text style={styles.settingsTitle}>SETTINGS</Text>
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
              <Stepper
                label="Warning"
                displayValue={`${config.warningSeconds}s`}
                onDecrement={() =>
                  updateConfig({
                    warningSeconds: Math.max(3, config.warningSeconds - 1),
                  })
                }
                onIncrement={() =>
                  updateConfig({
                    warningSeconds: Math.min(30, config.warningSeconds + 1),
                  })
                }
              />
            </View>
          )}
        </View>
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
    overflow: "hidden",
  },
  bgGlowTop: {
    position: "absolute",
    top: -140,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  bgGlowBottom: {
    position: "absolute",
    bottom: -120,
    left: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  watermarkWrap: {
    position: "absolute",
    right: -30,
    bottom: 120,
    alignItems: "center",
    transform: [{ rotate: "-12deg" }],
  },
  content: {
    flex: 1,
    width: "100%",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 2,
  },
  phasePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: "rgba(0,0,0,0.15)",
  },
  phasePillText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  timerCard: {
    width: "100%",
    padding: 22,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
  },
  roundIndicator: {
    fontSize: 13,
    fontWeight: "700",
    color: "rgba(255,255,255,0.55)",
    letterSpacing: 2,
    marginBottom: 8,
  },
  timer: {
    fontSize: 104,
    fontWeight: "200",
    color: "#fff",
    fontVariant: ["tabular-nums"],
    lineHeight: 112,
  },
  progressTrack: {
    width: "100%",
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.25)",
    overflow: "hidden",
    marginTop: 12,
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  phaseHint: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255,255,255,0.65)",
    letterSpacing: 0.5,
  },
  metaRow: {
    flexDirection: "row",
    gap: 10,
  },
  metaChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 1.5,
  },
  metaValue: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  controlsStack: {
    width: "100%",
    gap: 12,
    marginTop: 4,
  },
  mainBtn: {
    width: "100%",
    paddingVertical: 18,
    borderRadius: 18,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.20)",
  },
  startBtn: { backgroundColor: "rgba(255,255,255,0.25)" },
  pauseBtn: { backgroundColor: "rgba(255,255,255,0.18)" },
  mainBtnText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 2,
  },
  secondaryBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  resetBtn: { backgroundColor: "rgba(255,255,255,0.08)" },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255,255,255,0.8)",
    letterSpacing: 1.5,
  },
  settingsCard: {
    width: "100%",
    padding: 18,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    gap: 12,
  },
  settingsTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "rgba(255,255,255,0.6)",
    letterSpacing: 2,
    marginBottom: 4,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepperLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255,255,255,0.7)",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnText: {
    fontSize: 22,
    fontWeight: "400",
    color: "#fff",
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    minWidth: 50,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
});
