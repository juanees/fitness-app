import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { analyzeBearMode } from "../lib/bearMode";
import { getStorageKeyForScope, type TrackerScope } from "../lib/demoMode";
import {
  getDb,
  loadAllDailyWorkoutLogs,
  loadAllWeeks,
  loadSettings,
  type DailyWorkoutLogRow,
  type SettingsRow,
  type WeekRow,
} from "../lib/db";

type AppDataValue = {
  trackerScope: TrackerScope;
  storageKey: string;
  ready: boolean;
  weeks: WeekRow[];
  settings: SettingsRow | null;
  dailyWorkoutLogs: DailyWorkoutLogRow[];
  refresh: () => Promise<void>;
};

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({
  children,
  scope,
}: {
  children: ReactNode;
  scope: TrackerScope;
}) {
  const storageKey = useMemo(() => getStorageKeyForScope(scope), [scope]);
  const [ready, setReady] = useState(false);
  const [weeks, setWeeks] = useState<WeekRow[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [dailyWorkoutLogs, setDailyWorkoutLogs] = useState<DailyWorkoutLogRow[]>([]);

  const refresh = useCallback(async () => {
    const db = await getDb(storageKey);
    setWeeks(loadAllWeeks(db));
    setSettings(loadSettings(db));
    setDailyWorkoutLogs(loadAllDailyWorkoutLogs(db));
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      trackerScope: scope,
      storageKey,
      ready,
      weeks,
      settings,
      dailyWorkoutLogs,
      refresh,
    }),
    [scope, storageKey, ready, weeks, settings, dailyWorkoutLogs, refresh]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used within AppDataProvider");
  return ctx;
}

/** `applyAdjustments` true solo al persistir reglas en DB; la UI usa false. */
export function useBearAnalysis(applyAdjustments = false) {
  const { weeks, settings, dailyWorkoutLogs, trackerScope } = useAppData();
  return useMemo(() => {
    if (!settings || weeks.length === 0) return null;
    return analyzeBearMode(weeks, settings, {
      applyAdjustments,
      dailyWorkoutLogs,
      variant: trackerScope,
    });
  }, [weeks, settings, dailyWorkoutLogs, applyAdjustments, trackerScope]);
}
