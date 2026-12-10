import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { INITIAL_FLOWS, INITIAL_RUNS } from '@/shared/constants/defaults';
import type {
  AutomationFlow,
  FlowAction,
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
        'name' | 'targetAppName' | 'targetPackageName' | 'playback'
      >
    >
  ) => void;
  deleteFlow: (id: string) => void;
  duplicateFlow: (id: string) => AutomationFlow | null;
  updateStep: (flowId: string, stepId: string, patch: Partial<FlowAction>) => void;
  deleteStep: (flowId: string, stepId: string) => void;
  addStep: (flowId: string, step: FlowAction) => void;
  moveStep: (flowId: string, stepId: string, direction: 'up' | 'down') => void;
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
          createdAt: now,
          updatedAt: now,
          lastRunAt: null,
          runCount: 0,
        };
        set((state) => ({ flows: [copy, ...state.flows] }));
        return copy;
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

      moveStep: (flowId, stepId, direction) => {
        set((state) => ({
          flows: state.flows.map((flow) => {
            if (flow.id !== flowId) return flow;
            const idx = flow.actions.findIndex((s) => s.id === stepId);
            if (idx === -1) return flow;
            const target = direction === 'up' ? idx - 1 : idx + 1;
            if (target < 0 || target >= flow.actions.length) return flow;
            const reordered = [...flow.actions];
            const [item] = reordered.splice(idx, 1);
            reordered.splice(target, 0, item);
            return { ...flow, updatedAt: Date.now(), actions: reordered };
          }),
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
      name: 'tapflow-flows-v2',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
