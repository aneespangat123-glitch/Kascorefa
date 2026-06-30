import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AttendanceRecord,
  Coach,
  Expense,
  FeePayment,
  Player,
} from "@/types";

export interface BackupData {
  version: string;
  exportedAt: string;
  players: Player[];
  coaches: Coach[];
  attendanceRecords: AttendanceRecord[];
  feePayments: FeePayment[];
  expenses: Expense[];
}

interface AppContextType {
  players: Player[];
  coaches: Coach[];
  attendanceRecords: AttendanceRecord[];
  feePayments: FeePayment[];
  expenses: Expense[];
  addPlayer: (p: Omit<Player, "id" | "createdAt">) => Promise<void>;
  updatePlayer: (p: Player) => Promise<void>;
  deletePlayer: (id: string) => Promise<void>;
  addCoach: (c: Omit<Coach, "id">) => Promise<void>;
  updateCoach: (c: Coach) => Promise<void>;
  deleteCoach: (id: string) => Promise<void>;
  saveAttendance: (date: string, entries: AttendanceRecord["entries"]) => Promise<void>;
  getAttendanceForDate: (date: string) => AttendanceRecord | undefined;
  addFeePayment: (f: Omit<FeePayment, "id">) => Promise<void>;
  deleteFeePayment: (id: string) => Promise<void>;
  addExpense: (e: Omit<Expense, "id">) => Promise<void>;
  updateExpense: (e: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  exportAllData: () => BackupData;
  restoreAllData: (data: BackupData) => Promise<void>;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType>({} as AppContextType);

const genId = () => Date.now().toString() + Math.random().toString(36).substring(2, 9);

const KEYS = {
  players: "kascore_players",
  coaches: "kascore_coaches",
  attendance: "kascore_attendance",
  fees: "kascore_fees",
  expenses: "kascore_expenses",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [feePayments, setFeePayments] = useState<FeePayment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, c, a, f, e] = await Promise.all([
          AsyncStorage.getItem(KEYS.players),
          AsyncStorage.getItem(KEYS.coaches),
          AsyncStorage.getItem(KEYS.attendance),
          AsyncStorage.getItem(KEYS.fees),
          AsyncStorage.getItem(KEYS.expenses),
        ]);
        if (p) setPlayers(JSON.parse(p));
        if (c) setCoaches(JSON.parse(c));
        if (a) setAttendanceRecords(JSON.parse(a));
        if (f) setFeePayments(JSON.parse(f));
        if (e) setExpenses(JSON.parse(e));
      } catch (_) {
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const persist = async (key: string, data: unknown) => {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  };

  const addPlayer = useCallback(async (p: Omit<Player, "id" | "createdAt">) => {
    const newPlayer: Player = { ...p, id: genId(), createdAt: new Date().toISOString() };
    setPlayers((prev) => { const u = [...prev, newPlayer]; persist(KEYS.players, u); return u; });
  }, []);

  const updatePlayer = useCallback(async (p: Player) => {
    setPlayers((prev) => { const u = prev.map((x) => (x.id === p.id ? p : x)); persist(KEYS.players, u); return u; });
  }, []);

  const deletePlayer = useCallback(async (id: string) => {
    setPlayers((prev) => { const u = prev.filter((x) => x.id !== id); persist(KEYS.players, u); return u; });
  }, []);

  const addCoach = useCallback(async (c: Omit<Coach, "id">) => {
    const newCoach: Coach = { ...c, id: genId() };
    setCoaches((prev) => { const u = [...prev, newCoach]; persist(KEYS.coaches, u); return u; });
  }, []);

  const updateCoach = useCallback(async (c: Coach) => {
    setCoaches((prev) => { const u = prev.map((x) => (x.id === c.id ? c : x)); persist(KEYS.coaches, u); return u; });
  }, []);

  const deleteCoach = useCallback(async (id: string) => {
    setCoaches((prev) => { const u = prev.filter((x) => x.id !== id); persist(KEYS.coaches, u); return u; });
  }, []);

  const saveAttendance = useCallback(async (date: string, entries: AttendanceRecord["entries"]) => {
    setAttendanceRecords((prev) => {
      const idx = prev.findIndex((r) => r.date === date);
      const u = idx >= 0
        ? prev.map((r) => (r.date === date ? { ...r, entries } : r))
        : [...prev, { id: genId(), date, entries }];
      persist(KEYS.attendance, u);
      return u;
    });
  }, []);

  const getAttendanceForDate = useCallback(
    (date: string) => attendanceRecords.find((r) => r.date === date),
    [attendanceRecords]
  );

  const addFeePayment = useCallback(async (f: Omit<FeePayment, "id">) => {
    const newFee: FeePayment = { ...f, id: genId() };
    setFeePayments((prev) => { const u = [...prev, newFee]; persist(KEYS.fees, u); return u; });
  }, []);

  const deleteFeePayment = useCallback(async (id: string) => {
    setFeePayments((prev) => { const u = prev.filter((x) => x.id !== id); persist(KEYS.fees, u); return u; });
  }, []);

  const addExpense = useCallback(async (e: Omit<Expense, "id">) => {
    const newExpense: Expense = { ...e, id: genId() };
    setExpenses((prev) => { const u = [...prev, newExpense]; persist(KEYS.expenses, u); return u; });
  }, []);

  const updateExpense = useCallback(async (e: Expense) => {
    setExpenses((prev) => { const u = prev.map((x) => (x.id === e.id ? e : x)); persist(KEYS.expenses, u); return u; });
  }, []);

  const deleteExpense = useCallback(async (id: string) => {
    setExpenses((prev) => { const u = prev.filter((x) => x.id !== id); persist(KEYS.expenses, u); return u; });
  }, []);

  const exportAllData = useCallback((): BackupData => ({
    version: "1.0",
    exportedAt: new Date().toISOString(),
    players,
    coaches,
    attendanceRecords,
    feePayments,
    expenses,
  }), [players, coaches, attendanceRecords, feePayments, expenses]);

  const restoreAllData = useCallback(async (data: BackupData) => {
    const p = data.players ?? [];
    const c = data.coaches ?? [];
    const a = data.attendanceRecords ?? [];
    const f = data.feePayments ?? [];
    const e = data.expenses ?? [];
    await Promise.all([
      persist(KEYS.players, p),
      persist(KEYS.coaches, c),
      persist(KEYS.attendance, a),
      persist(KEYS.fees, f),
      persist(KEYS.expenses, e),
    ]);
    setPlayers(p);
    setCoaches(c);
    setAttendanceRecords(a);
    setFeePayments(f);
    setExpenses(e);
  }, []);

  return (
    <AppContext.Provider value={{
      players, coaches, attendanceRecords, feePayments, expenses,
      addPlayer, updatePlayer, deletePlayer,
      addCoach, updateCoach, deleteCoach,
      saveAttendance, getAttendanceForDate,
      addFeePayment, deleteFeePayment,
      addExpense, updateExpense, deleteExpense,
      exportAllData, restoreAllData,
      isLoading,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
