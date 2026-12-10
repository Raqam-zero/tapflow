import { useEffect, useState } from 'react';
import { TapFlowAccessibility } from '@modules/tapflow-accessibility';

let iconMap: Record<string, string> | null = null;
let loadPromise: Promise<Record<string, string>> | null = null;

async function ensureIconMap(): Promise<Record<string, string>> {
  if (iconMap) return iconMap;
  if (!loadPromise) {
    loadPromise = TapFlowAccessibility.getInstalledApps()
      .then((apps) => {
        const map: Record<string, string> = {};
        for (const app of apps) {
          if (app.iconUri) {
            map[app.packageName] = app.iconUri;
          }
        }
        iconMap = map;
        return map;
      })
      .catch(() => {
        iconMap = {};
        return iconMap;
      });
  }
  return loadPromise;
}

// Resolves the real device launcher icon for a packageName from the in-memory cache.
export function useAppIcon(packageName?: string | null): string | null {
  const cached = packageName && iconMap ? (iconMap[packageName] ?? null) : null;
  const [resolved, setResolved] = useState<string | null>(cached);

  useEffect(() => {
    if (!packageName || packageName === 'com.tapflow.custom') return;
    if (iconMap) return;
    let active = true;
    void ensureIconMap().then((map) => {
      if (active) {
        setResolved(map[packageName] ?? null);
      }
    });
    return () => {
      active = false;
    };
  }, [packageName]);

  if (!packageName || packageName === 'com.tapflow.custom') return null;
  return cached ?? resolved;
}
