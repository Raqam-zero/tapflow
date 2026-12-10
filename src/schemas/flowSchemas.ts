import { z } from 'zod';

export const flowCategorySchema = z.enum([
  'social',
  'productivity',
  'gaming',
  'system',
  'custom',
]);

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

export const saveFlowFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Flow name must be at least 2 characters')
    .max(48, 'Flow name must be 48 characters or less'),
  category: flowCategorySchema,
  targetAppName: z
    .string()
    .trim()
    .min(1, 'Target app name is required')
    .max(40, 'Target app name is too long'),
  targetPackageName: z.string().trim().max(100),
  speedMultiplier: z
    .number()
    .min(0.25, 'Minimum speed is 0.25x')
    .max(3, 'Maximum speed is 3.0x'),
  repeatCount: z
    .number()
    .int('Must be a whole number')
    .min(0, 'Use 0 for infinite loop or 1–99 repeats')
    .max(99, 'Maximum 99 repeats'),
  loopDelayMs: z
    .number()
    .int()
    .min(0, 'Cannot be negative')
    .max(30000, 'Max loop delay is 30 seconds'),
  notes: z.string().max(240, 'Notes cannot exceed 240 characters').optional(),
});

export type SaveFlowFormValues = z.infer<typeof saveFlowFormSchema>;

export const playbackConfigFormSchema = z.object({
  speedMultiplier: z.number().min(0.25).max(3),
  repeatCount: z.number().int().min(0).max(99),
  loopDelayMs: z.number().int().min(0).max(30000),
  countdownSeconds: z.number().int().min(0).max(5),
  showTouchMarkers: z.boolean(),
});

export type PlaybackConfigFormValues = z.infer<typeof playbackConfigFormSchema>;

export const editStepFormSchema = z.object({
  type: actionTypeSchema,
  targetLabel: z.string().trim().min(1, 'Step label is required').max(60),
  delayMs: z.number().int().min(50, 'Min delay is 50ms').max(30000, 'Max 30s'),
  durationMs: z
    .number()
    .int()
    .min(30, 'Min duration is 30ms')
    .max(10000, 'Max 10s'),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  endXPercent: z.number().min(0).max(100).optional(),
  endYPercent: z.number().min(0).max(100).optional(),
  textValue: z.string().max(200).optional(),
});

export type EditStepFormValues = z.infer<typeof editStepFormSchema>;

export const defaultSettingsFormSchema = z.object({
  defaultSpeedMultiplier: z.number().min(0.25).max(3),
  defaultCountdownSeconds: z.number().int().min(0).max(5),
  defaultLoopDelayMs: z.number().int().min(0).max(15000),
  showTouchMarkers: z.boolean(),
  hapticsEnabled: z.boolean(),
  minimizeOnRecord: z.boolean(),
});

export type DefaultSettingsFormValues = z.infer<typeof defaultSettingsFormSchema>;

export const flowActionImportSchema = z.object({
  id: z.string().min(1),
  type: actionTypeSchema,
  timestamp: z.number(),
  delayMs: z.number().min(0),
  durationMs: z.number().min(0),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  endX: z.number().min(0).max(1).nullable().optional(),
  endY: z.number().min(0).max(1).nullable().optional(),
  screenWidth: z.number().positive().default(1080),
  screenHeight: z.number().positive().default(2400),
  packageName: z.string().nullable().optional(),
  appName: z.string().nullable().optional(),
  targetLabel: z.string().nullable().optional(),
  textValue: z.string().nullable().optional(),
});

export const importedFlowSchema = z.object({
  name: z.string().min(2).max(48),
  category: flowCategorySchema,
  targetAppName: z.string().min(1).max(40),
  targetPackageName: z.string().default('com.tapflow.custom'),
  notes: z.string().max(240).optional(),
  actions: z.array(flowActionImportSchema).min(1, 'Flow must contain at least one action'),
  playback: playbackConfigFormSchema.optional(),
});
