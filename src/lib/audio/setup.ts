import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";

let isConfigured = false;

export async function setupAudioSession(): Promise<void> {
  if (isConfigured) return;
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      interruptionModeIOS: InterruptionModeIOS.DoNotMix,
      shouldDuckAndroid: true,
      interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
      playThroughEarpieceAndroid: false,
    });
    isConfigured = true;
  } catch (err) {
    console.warn("[audio-setup] failed to configure session", err);
  }
}
