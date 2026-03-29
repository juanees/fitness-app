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
import {
  getDb,
  loadAllWeeks,
  loadSettings,
  type SettingsRow,
  type WeekRow,
} from "../lib/db";

type AppDataValue = {
  ready: boolean;
  weeks: WeekRow[];
  settings: SettingsRow | null;
  refresh: () => Promise<void>;
};

const AppDataContext = createContext<AppDataValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [weeks, setWeeks] = useState<WeekRow[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);

  const refresh = useCallback(async () => {
    const db = await getDb();
    setWeeks(loadAllWeeks(db));
    setSettings(loadSettings(db));
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ ready, weeks, settings, refresh }),
    [ready, weeks, settings, refresh]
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
  const { weeks, settings } = useAppData();
  return useMemo(() => {
    if (!settings || weeks.length === 0) return null;
    return analyzeBearMode(weeks, settings, { applyAdjustments });
  }, [weeks, settings, applyAdjustments]);
}
