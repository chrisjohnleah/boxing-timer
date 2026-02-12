import { useEffect, useCallback } from "react";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";

const bellAsset = require("../../assets/bell.wav");

export function useSound() {
  const player = useAudioPlayer(bellAsset);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    });
  }, []);

  const playBell = useCallback(() => {
    player.seekTo(0);
    player.play();
  }, [player]);

  return { playBell };
}
