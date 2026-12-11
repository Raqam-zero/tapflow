import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { INITIAL_FLOWS, INITIAL_RUNS } from '@/shared/constants/defaults';
import { secureStorage } from '@/shared/services/secureStorage';
import type {
  AutomationFlow,
  FlowAction,
  FlowScheduleConfig,
  FlowTriggerConfig,
  PlaybackConfig,
  RunHistoryItem,
} from '@/shared/types/flow';
import { createActionId } from '@/shared/utils/formatters';

interface CreateFlowInput {
  name: string;
  targetAppName: string;
  targetPackageName: string;
  actions: FlowAction[];
  playback: PlaybackConfig;
  schedule?: FlowScheduleConfig;
  trigger?: FlowTriggerConfig;
}

interface FlowStoreState {
  flows: AutomationFlow[];
  runs: RunHistoryItem[];
  addFlow: (input: CreateFlowInput) => AutomationFlow;
  updateFlow: (
    id: string,
    patch: Partial<
      Pick<
        AutomationFlow,
        | 'name'
        | 'targetAppName'
        | 'targetPackageName'
        | 'playback'
        | 'schedule'
        | 'trigger'
      >
    >
  ) => void;
  deleteFlow: (id: string) => void;
  duplicateFlow: (id: string) => AutomationFlow | null;
  importFlowFromJson: (rawJson: string) => AutomationFlow | null;
  reorderFlows: (flows: AutomationFlow[]) => void;
  updateStep: (flowId: string, stepId: string, patch: Partial<FlowAction>) => void;
  deleteStep: (flowId: string, stepId: string) => void;
  addStep: (flowId: string, step: FlowAction) => void;
  reorderSteps: (flowId: string, actions: FlowAction[]) => void;
  recordRun: (run: Omit<RunHistoryItem, 'id'>) => void;
  clearRuns: () => void;
}

export const useFlowStore = create<FlowStoreState>()(
  persist(
    (set, get) => ({
      flows: INITIAL_FLOWS,
      runs: INITIAL_RUNS,

      addFlow: (input) => {
        const now = Date.now();
        const flow: AutomationFlow = {
          id: createActionId('flow'),
          name: input.name,
          targetAppName: input.targetAppName,
          targetPackageName: input.targetPackageName || 'com.tapflow.custom',
          actions: input.actions,
          playback: input.playback,
          schedule: input.schedule,
          trigger: input.trigger,
          createdAt: now,
          updatedAt: now,
          lastRunAt: null,
          runCount: 0,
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
        const source = get().flows.find((f) => f.id === id);
        if (!source) return null;
        const now = Date.now();
        const copy: AutomationFlow = {
          ...source,
          id: createActionId('flow'),
          name: `${source.name} (Copy)`,
          actions: source.actions.map((step) => ({
            ...step,
            id: createActionId('step'),
          })),
          schedule: source.schedule ? { ...source.schedule, enabled: false } : undefined,
          trigger: source.trigger ? { ...source.trigger, enabled: false } : undefined,
          createdAt: now,
          updatedAt: now,
          lastRunAt: null,
          runCount: 0,
        };
        set((state) => ({ flows: [copy, ...state.flows] }));
        return copy;
      },

      importFlowFromJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson.trim()) as Partial<AutomationFlow>;
          if (!parsed || typeof parsed.name !== 'string' || !Array.isArray(parsed.actions)) {
            return null;
          }
          const validActions: FlowAction[] = parsed.actions
            .filter((item): item is FlowAction => Boolean(item && typeof item.type === 'string'))
            .map((step) => ({
              id: createActionId('step'),
              type: step.type,
              timestamp: typeof step.timestamp === 'number' ? step.timestamp : Date.now(),
              delayMs: typeof step.delayMs === 'number' ? Math.max(0, step.delayMs) : 300,
              durationMs: typeof step.durationMs === 'number' ? Math.max(30, step.durationMs) : 90,
              x: typeof step.x === 'number' ? Math.min(1, Math.max(0, step.x)) : 0.5,
              y: typeof step.y === 'number' ? Math.min(1, Math.max(0, step.y)) : 0.5,
              endX: typeof step.endX === 'number' ? step.endX : null,
              endY: typeof step.endY === 'number' ? step.endY : null,
              screenWidth: typeof step.screenWidth === 'number' ? step.screenWidth : 1080,
              screenHeight: typeof step.screenHeight === 'number' ? step.screenHeight : 2400,
              packageName: step.packageName ?? null,
              appName: step.appName ?? null,
              targetLabel: step.targetLabel ?? null,
              textValue: step.textValue ?? null,
              viewId: step.viewId ?? null,
              url: step.url ?? null,
            }));
          if (validActions.length === 0) return null;

          return get().addFlow({
            name: parsed.name.trim().slice(0, 48) || 'Imported Flow',
            targetAppName: (parsed.targetAppName || 'Device Screen').slice(0, 40),
            targetPackageName: parsed.targetPackageName || 'com.tapflow.custom',
            actions: validActions,
            playback: {
              speedMultiplier: parsed.playback?.speedMultiplier ?? 1,
              repeatCount: parsed.playback?.repeatCount ?? 1,
              repeatMode: parsed.playback?.repeatMode ?? 'count',
              repeatDurationMinutes: parsed.playback?.repeatDurationMinutes ?? 0,
              loopDelayMs: parsed.playback?.loopDelayMs ?? 700,
              countdownSeconds: parsed.playback?.countdownSeconds ?? 2,
              showTouchMarkers: parsed.playback?.showTouchMarkers ?? true,
              onCompleteAction: parsed.playback?.onCompleteAction ?? 'return_app',
            },
          });
        } catch {
          return null;
        }
      },

      reorderFlows: (flows) => {
        set({ flows });
      },

      updateStep: (flowId, stepId, patch) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === flowId
              ? {
                  ...flow,
                  updatedAt: Date.now(),
                  actions: flow.actions.map((s) =>
                    s.id === stepId ? { ...s, ...patch } : s
                  ),
                }
              : flow
          ),
        }));
      },

      deleteStep: (flowId, stepId) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === flowId
              ? {
                  ...flow,
                  updatedAt: Date.now(),
                  actions: flow.actions.filter((s) => s.id !== stepId),
                }
              : flow
          ),
        }));
      },

      addStep: (flowId, step) => {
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

      reorderSteps: (flowId, actions) => {
        set((state) => ({
          flows: state.flows.map((flow) =>
            flow.id === flowId
              ? { ...flow, updatedAt: Date.now(), actions }
              : flow
          ),
        }));
      },

      recordRun: (run) => {
        const entry: RunHistoryItem = { ...run, id: createActionId('run') };
        set((state) => ({
          runs: [entry, ...state.runs].slice(0, 80),
          flows: state.flows.map((flow) =>
            flow.id === run.flowId
              ? { ...flow, lastRunAt: run.startedAt, runCount: flow.runCount + 1 }
              : flow
          ),
        }));
      },

      clearRuns: () => set({ runs: [] }),
    }),
    {
      name: 'tapflow-flows-v3',
      storage: createJSONStorage(() => secureStorage),
    }
  )
);
