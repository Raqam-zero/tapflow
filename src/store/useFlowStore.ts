import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  INITIAL_FLOWS,
  INITIAL_RUN_HISTORY,
  INITIAL_THIRTY_DAY_ACTIVITY,
} from '@/constants/seedData';
import { importedFlowSchema } from '@/schemas/flowSchemas';
import type {
  AutomationFlow,
  EngineMode,
  FlowAction,
  FlowCategory,
  PlaybackConfig,
  RunHistoryItem,
} from '@/types/flow';

interface CreateFlowInput {
  name: string;
  category: FlowCategory;
  targetAppName: string;
  targetPackageName: string;
  notes?: string;
  actions: FlowAction[];
  playback: PlaybackConfig;
  recordedWith: EngineMode;
}

interface FlowStoreState {
  flows: AutomationFlow[];
  runHistory: RunHistoryItem[];
  thirtyDayActivity: number[];
  addFlow: (input: CreateFlowInput) => AutomationFlow;
  updateFlow: (
    id: string,
    patch: Partial<
      Pick<
        AutomationFlow,
        'name' | 'category' | 'targetAppName' | 'targetPackageName' | 'notes' | 'playback'
      >
    >
  ) => void;
  deleteFlow: (id: string) => void;
  duplicateFlow: (id: string) => AutomationFlow | null;
  toggleFavorite: (id: string) => void;
  updateFlowStep: (flowId: string, stepId: string, patch: Partial<FlowAction>) => void;
  deleteFlowStep: (flowId: string, stepId: string) => void;
  addFlowStep: (flowId: string, step: FlowAction) => void;
  moveFlowStep: (flowId: string, stepId: string, direction: 'up' | 'down') => void;
  recordRun: (run: Omit<RunHistoryItem, 'id'>) => void;
  importFlowFromJson: (rawJson: string) => { ok: true; flow: AutomationFlow } | { ok: false; error: string };
  resetDemoData: () => void;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useFlowStore = create<FlowStoreState>()(
  persist(
    (set, get) => ({
      flows: INITIAL_FLOWS,
      runHistory: INITIAL_RUN_HISTORY,
      thirtyDayActivity: INITIAL_THIRTY_DAY_ACTIVITY,

      addFlow: (input) => {
        const now = Date.now();
        const flow: AutomationFlow = {
          id: generateId('flow'),
          name: input.name,
          category: input.category,
          targetAppName: input.targetAppName,
          targetPackageName: input.targetPackageName || 'com.tapflow.custom',
          notes: input.notes,
          actions: input.actions,
          playback: input.playback,
          createdAt: now,
          updatedAt: now,
          lastRunAt: null,
          runCount: 0,
          isFavorite: false,
          recordedWith: input.recordedWith,
        };
        set((state) => ({ flows: [flow, ...state.flows] }));
        return flow;
      },

      updateFlow: (id, patch) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === id
              ? { ...flow, ...patch, updatedAt: Date.now() }
              : flow
          ),
        }));
      },

      deleteFlow: (id) => {
        set((state) => ({
          flows: state.flows.filter((flow) => flow.id !== id),
        }));
      },

      duplicateFlow: (id) => {
        const original = get().flows.find((f) => f.id === id);
        if (!original) return null;
        const now = Date.now();
        const copy: AutomationFlow = {
          ...original,
          id: generateId('flow'),
          name: `${original.name} (Copy)`,
          actions: original.actions.map((step) => ({
            ...step,
            id: generateId('act'),
          })),
          createdAt: now,
          updatedAt: now,
          lastRunAt: null,
          runCount: 0,
        };
        set((state) => ({ flows: [copy, ...state.flows] }));
        return copy;
      },

      toggleFavorite: (id) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === id ? { ...flow, isFavorite: !flow.isFavorite } : flow
          ),
        }));
      },

      updateFlowStep: (flowId, stepId, patch) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === flowId
              ? {
                  ...flow,
                  updatedAt: Date.now(),
                  actions: flow.actions.map((step) =>
                    step.id === stepId ? { ...step, ...patch } : step
                  ),
                }
              : flow
          ),
        }));
      },

      deleteFlowStep: (flowId, stepId) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === flowId
              ? {
                  ...flow,
                  updatedAt: Date.now(),
                  actions: flow.actions.filter((step) => step.id !== stepId),
                }
              : flow
          ),
        }));
      },

      addFlowStep: (flowId, step) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === flowId
              ? {
                  ...flow,
                  updatedAt: Date.now(),
                  actions: [...flow.actions, step],
                }
              : flow
          ),
        }));
      },

      moveFlowStep: (flowId, stepId, direction) => {
        set((state) => ({
          flows: state.flows.map((flow) => {
            if (flow.id !== flowId) return flow;
            const idx = flow.actions.findIndex((s) => s.id === stepId);
            if (idx === -1) return flow;
            const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (nextIdx < 0 || nextIdx >= flow.actions.length) return flow;
            const updated = [...flow.actions];
            const [item] = updated.splice(idx, 1);
            updated.splice(nextIdx, 0, item);
            return { ...flow, updatedAt: Date.now(), actions: updated };
          }),
        }));
      },

      recordRun: (run) => {
        const entry: RunHistoryItem = {
          ...run,
          id: generateId('run'),
        };
        set((state) => {
          const nextActivity = [...state.thirtyDayActivity];
          if (nextActivity.length > 0) {
            nextActivity[nextActivity.length - 1] =
              nextActivity[nextActivity.length - 1] + 1;
          }
          return {
            runHistory: [entry, ...state.runHistory].slice(0, 120),
            thirtyDayActivity: nextActivity,
            flows: state.flows.map((flow) =>
              flow.id === run.flowId
                ? {
                    ...flow,
                    lastRunAt: run.startedAt,
                    runCount: flow.runCount + 1,
                  }
                : flow
            ),
          };
        });
      },

      importFlowFromJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson);
          const validated = importedFlowSchema.safeParse(parsed);
          if (!validated.success) {
            return {
              ok: false,
              error: validated.error.issues[0]?.message ?? 'Invalid flow JSON schema',
            };
          }
          const data = validated.data;
          const created = get().addFlow({
            name: data.name,
            category: data.category,
            targetAppName: data.targetAppName,
            targetPackageName: data.targetPackageName,
            notes: data.notes,
            actions: data.actions,
            playback: data.playback ?? {
              speedMultiplier: 1,
              repeatCount: 1,
              loopDelayMs: 800,
              countdownSeconds: 2,
              showTouchMarkers: true,
            },
            recordedWith: 'interactive_sandbox',
          });
          return { ok: true, flow: created };
        } catch {
          return { ok: false, error: 'Malformed JSON payload' };
        }
      },

      resetDemoData: () =>
        set({
          flows: INITIAL_FLOWS,
          runHistory: INITIAL_RUN_HISTORY,
          thirtyDayActivity: INITIAL_THIRTY_DAY_ACTIVITY,
        }),
    }),
    {
      name: 'tapflow-flows-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
