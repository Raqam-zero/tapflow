# TapFlow — Mobile Gesture Recorder & Replayer

**TapFlow** is a React Native (Expo) app that records your real touch movements and app actions (opening apps, taps, double-taps, long-presses, swipes, and delays) and replays them automatically once confirmed.

## Folder Structure

Each screen lives in its own feature folder under `src/features/` with its dedicated `components/`:

```text
src/
├── app/                     # Thin Expo Router route files
│   ├── _layout.tsx
│   ├── (tabs)/              # Home, Recordings, History, Settings
│   ├── recorder.tsx
│   └── flow/[id].tsx
├── features/                # Feature-owned screens & components
│   ├── home/
│   ├── flows/
│   ├── flow-detail/
│   ├── recorder/
│   ├── runs/
│   └── settings/
└── shared/                  # Shared layout, sheets, stores, schemas & engine
modules/
└── tapflow-accessibility/   # Native Android AccessibilityService & Floating HUD
plugins/
└── withTapFlowAccessibility.js
```

## Tech Stack

- `expo` + `expo-router`
- `uniwind` + `tailwindcss` v4
- `zustand`
- `zod` + `react-hook-form` + `@hookform/resolvers`
- `@shopify/flash-list`
- `@gorhom/bottom-sheet`
- `lucide-react-native`

## Running Locally

```bash
npm install
npx expo start
```

### Android Development Build (Cross-App Recording & Replay)

```bash
npx expo prebuild --platform android
npx expo run:android
```

Enable **Accessibility Service** and **Floating Control HUD** in **Settings** to record and replay gestures across other apps on your phone.
