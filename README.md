# Boxing Timer

A simple, no-nonsense round timer for sparring, circuits, and bag work. Built for a local boxing gym — no login, no accounts, just open and go.

## Features

- **Configurable rounds** — set number of rounds (1–20), work time (30s–10min), and rest time (10s–5min)
- **Authentic sounds** — bell rings at round start and end, wooden clacker countdown in the final seconds
- **Triple bell** on session complete
- **Adjustable warning countdown** — choose when the clacker kicks in (3–30 seconds before each transition)
- **Dynamic coaching prompts** — time-based phrases that change as the round progresses
- **Haptic feedback** — vibrations on every bell, clacker tick, and button press
- **Dark theme** — red during FIGHT, green during REST, easy to read from across the gym
- **Screen stays awake** during sessions
- **Works in silent mode** on iOS

## Tech

- [Expo](https://expo.dev) SDK 54
- React Native 0.81 (New Architecture)
- TypeScript
- `expo-audio` for sound playback
- `expo-haptics` for vibration feedback
- `react-native-svg` for boxing glove watermark

## Getting Started

```sh
git clone https://github.com/chrisjohnleah/boxing-timer.git
cd boxing-timer
npm install
npx expo start
```

Scan the QR code with [Expo Go](https://expo.dev/go) on your phone, or press `i` to open the iOS Simulator.

## Defaults

| Setting | Default |
|---------|---------|
| Rounds  | 6       |
| Work    | 3:00    |
| Rest    | 1:00    |
| Warning | 10s     |

All settings are adjustable from the main screen before starting a session.

## License

MIT
