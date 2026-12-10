# TapFlow — Mobile Gesture & Action Automation App

**TapFlow** is a React Native (Expo) gesture automation recorder and replayer. Instead of recording screen video, TapFlow captures your actual device interactions — launching apps, taps, double-taps, long-presses, directional swipes, text inputs, and timing delays — and replays those exact actions automatically once confirmed.

## Highlights

- **Cross-App Android Automation Engine (`modules/tapflow-accessibility`)**:
  - Custom local Expo Native Module in Kotlin (`TapFlowAccessibilityModule.kt`, `TapFlowAccessibilityService.kt`, `TapFlowOverlayService.kt`).
  - Uses Android `AccessibilityService` (`dispatchGesture`, `performGlobalAction`, `getLaunchIntentForPackage`) + draggable `WindowManager` Floating Control HUD (`SYSTEM_ALERT_WINDOW`) so you can leave TapFlow, open any app, tap **Confirm**, and replay the exact sequence on your device.
  - Configured via an Expo Config Plugin (`plugins/withTapFlowAccessibility.js`) — compatible with Expo Continuous Native Generation (`npx expo prebuild --platform android`).
- **Interactive Gesture Stage (Works in Expo Go, iOS & Simulators)**:
  - Tactile live phone canvas to switch simulated apps, tap, double-tap, long-press, and swipe with live SVG vector paths, then confirm, save, and watch the animated electric-lime touch cursor replay every step at customizable speeds and loop counts.
- **Kinetic Athletic Precision Design System**:
  - Dark-first obsidian surfaces (`#000000`, `#141414`, `#1F1F1F`) with high-voltage Electric Lime (`#C7FF00`) and a WCAG-accessible Light Mode (`#F5F5F7`, `#FFFFFF`, Deep Volt `#4F6D00` / `#658A00`).
  - Detached **Floating Header**, custom animated **Floating Capsule Tab Bar** with raised center Record orb, and **Top & Bottom Edge Fade Shadows** (`expo-linear-gradient`).
  - Floating detached `@gorhom/bottom-sheet` modals (`28px` radius, `16px` edge inset, `36×4px` drag handle).

## Tech Stack

| Package | Role |
| :--- | :--- |
| `expo` & `expo-router` | App runtime, typed file-based navigation, local native module & config plugin |
| `uniwind` & `tailwindcss` v4 | Build-time Tailwind CSS styling with `@layer theme` Dark/Light design tokens |
| `zustand` | Persisted flow library, run history, settings & live recorder/playback runtime state |
| `zod` | Strict runtime validation for flows, action steps, playback configs, settings & JSON import |
| `react-hook-form` & `@hookform/resolvers` | Controlled forms inside floating bottom sheets and settings screens |
| `@shopify/flash-list` | High-performance virtualized Flows Library (List & Grid), Action Timeline & Execution Log |
| `@gorhom/bottom-sheet` | Floating detached confirmation, configuration, step editor & permissions modals |
| `lucide-react-native` | Consistent crisp iconography |

## Getting Started

```bash
npm install
npx expo start
```

### Android Development Build (Cross-App Recording & Replay)

Expo Go does not bundle custom Kotlin modules. To enable real cross-app Android `AccessibilityService` + Floating HUD recording and playback:

```bash
npx expo prebuild --platform android
npx expo run:android
```

Then inside **TapFlow → Settings → Cross-App Engine**:
1. Enable **TapFlow Gesture Automation** in Android Accessibility Settings.
2. Grant **Display over other apps** for the draggable Recording/Playback HUD.

## Quality Checks

```bash
npm run typecheck
npm run lint
```
