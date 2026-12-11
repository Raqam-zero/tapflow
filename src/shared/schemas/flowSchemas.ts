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
  'open_url',
  'wait_app',
  'click_element',
  'wait_element',
  'show_message',
]);

export const repeatModeSchema = z.enum(['count', 'duration', 'infinite']);
export const onCompleteActionSchema = z.enum(['return_app', 'stay', 'home']);

export const saveFlowSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters')
    .max(48, 'Maximum 48 characters'),
  targetAppName: z.string().trim().min(1, 'Target app is required').max(40),
  targetPackageName: z.string().trim().optional(),
  speedMultiplier: z.number().min(0.25).max(4),
  repeatCount: z.number().int().min(0).max(999),
});

export type SaveFlowValues = z.infer<typeof saveFlowSchema>;

export const playbackConfigSchema = z.object({
  speedMultiplier: z.number().min(0.25).max(4),
  repeatCount: z.number().int().min(0).max(999),
  repeatMode: repeatModeSchema.optional(),
  repeatDurationMinutes: z.number().int().min(0).max(1440).optional(),
  loopDelayMs: z.number().int().min(0).max(60000),
  countdownSeconds: z.number().int().min(0).max(10),
  showTouchMarkers: z.boolean(),
  onCompleteAction: onCompleteActionSchema.optional(),
});

export type PlaybackConfigValues = z.infer<typeof playbackConfigSchema>;

export const editStepSchema = z.object({
  type: actionTypeSchema,
  targetLabel: z.string().trim().min(1, 'Label is required').max(60),
  delayMs: z.number().int().min(0, 'Min 0ms').max(60000, 'Max 60s'),
  durationMs: z.number().int().min(30, 'Min 30ms').max(60000, 'Max 60s'),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  endXPercent: z.number().min(0).max(100).optional(),
  endYPercent: z.number().min(0).max(100).optional(),
  textValue: z.string().max(300).optional(),
  url: z.string().max(300).optional(),
  packageName: z.string().max(120).optional(),
  viewId: z.string().max(160).optional(),
});

export type EditStepValues = z.infer<typeof editStepSchema>;

export const defaultSettingsSchema = z.object({
  defaultSpeedMultiplier: z.number().min(0.25).max(4),
  defaultCountdownSeconds: z.number().int().min(0).max(10),
  showTouchMarkers: z.boolean(),
  hapticsEnabled: z.boolean(),
  minimizeOnRecord: z.boolean(),
});

export type DefaultSettingsValues = z.infer<typeof defaultSettingsSchema>;
