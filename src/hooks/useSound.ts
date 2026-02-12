import { useEffect, useCallback } from "react";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";

const bellAsset = require("../../assets/bell.wav");
const clackerAsset = require("../../assets/clacker.wav");
const bellFinalAsset = require("../../assets/bell-final.wav");

export function useSound() {
  const bellPlayer = useAudioPlayer(bellAsset);
  const clackerPlayer = useAudioPlayer(clackerAsset);
  const bellFinalPlayer = useAudioPlayer(bellFinalAsset);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    });
  }, []);

  const playBell = useCallback(() => {
    bellPlayer.seekTo(0);
    bellPlayer.play();
  }, [bellPlayer]);

  const playClacker = useCallback(() => {
    clackerPlayer.seekTo(0);
    clackerPlayer.play();
  }, [clackerPlayer]);

  const playFinalBell = useCallback(() => {
    bellFinalPlayer.seekTo(0);
    bellFinalPlayer.play();
  }, [bellFinalPlayer]);

  return { playBell, playClacker, playFinalBell };
}
