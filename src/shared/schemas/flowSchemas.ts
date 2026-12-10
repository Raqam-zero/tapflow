import { z } from 'zod';

export const actionTypeSchema = z.enum([
  'app_launch',
  'tap',
  'double_tap',
  'long_press',
  'swipe',
  'text_input',
  'back',
  'home',
  'recents',
  'wait',
]);

export const saveFlowSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters')
    .max(48, 'Maximum 48 characters'),
  targetAppName: z.string().trim().min(1, 'Target app is required').max(40),
  targetPackageName: z.string().trim().optional(),
  speedMultiplier: z.number().min(0.5).max(3),
  repeatCount: z.number().int().min(0).max(99),
});

export type SaveFlowValues = z.infer<typeof saveFlowSchema>;

export const playbackConfigSchema = z.object({
  speedMultiplier: z.number().min(0.5).max(3),
  repeatCount: z.number().int().min(0).max(99),
  loopDelayMs: z.number().int().min(0).max(30000),
  countdownSeconds: z.number().int().min(0).max(5),
  showTouchMarkers: z.boolean(),
});

export type PlaybackConfigValues = z.infer<typeof playbackConfigSchema>;

export const editStepSchema = z.object({
  type: actionTypeSchema,
  targetLabel: z.string().trim().min(1, 'Label is required').max(60),
  delayMs: z.number().int().min(50, 'Min 50ms').max(30000, 'Max 30s'),
  durationMs: z.number().int().min(30, 'Min 30ms').max(10000, 'Max 10s'),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  endXPercent: z.number().min(0).max(100).optional(),
  endYPercent: z.number().min(0).max(100).optional(),
  textValue: z.string().max(200).optional(),
});

export type EditStepValues = z.infer<typeof editStepSchema>;

export const defaultSettingsSchema = z.object({
  defaultSpeedMultiplier: z.number().min(0.5).max(3),
  defaultCountdownSeconds: z.number().int().min(0).max(5),
  showTouchMarkers: z.boolean(),
  hapticsEnabled: z.boolean(),
  minimizeOnRecord: z.boolean(),
});

export type DefaultSettingsValues = z.infer<typeof defaultSettingsSchema>;
