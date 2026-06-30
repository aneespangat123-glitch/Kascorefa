import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AttendanceRecord,
  Coach,
  Expense,
  FeePayment,
  Player,
} from "@/types";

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
    setPlayers((prev) => {
      const updated = [...prev, newPlayer];
      persist(KEYS.players, updated);
      return updated;
    });
  }, []);

  const updatePlayer = useCallback(async (p: Player) => {
    setPlayers((prev) => {
      const updated = prev.map((x) => (x.id === p.id ? p : x));
      persist(KEYS.players, updated);
      return updated;
    });
  }, []);

  const deletePlayer = useCallback(async (id: string) => {
    setPlayers((prev) => {
      const updated = prev.filter((x) => x.id !== id);
      persist(KEYS.players, updated);
      return updated;
    });
  }, []);

  const addCoach = useCallback(async (c: Omit<Coach, "id">) => {
    const newCoach: Coach = { ...c, id: genId() };
    setCoaches((prev) => {
      const updated = [...prev, newCoach];
      persist(KEYS.coaches, updated);
      return updated;
    });
  }, []);

  const updateCoach = useCallback(async (c: Coach) => {
    setCoaches((prev) => {
      const updated = prev.map((x) => (x.id === c.id ? c : x));
      persist(KEYS.coaches, updated);
      return updated;
    });
  }, []);

  const deleteCoach = useCallback(async (id: string) => {
    setCoaches((prev) => {
      const updated = prev.filter((x) => x.id !== id);
      persist(KEYS.coaches, updated);
      return updated;
    });
  }, []);

  const saveAttendance = useCallback(async (date: string, entries: AttendanceRecord["entries"]) => {
    setAttendanceRecords((prev) => {
      const existing = prev.findIndex((r) => r.date === date);
      let updated: AttendanceRecord[];
      if (existing >= 0) {
        updated = prev.map((r) => (r.date === date ? { ...r, entries } : r));
      } else {
        updated = [...prev, { id: genId(), date, entries }];
      }
      persist(KEYS.attendance, updated);
      return updated;
    });
  }, []);

  const getAttendanceForDate = useCallback(
    (date: string) => attendanceRecords.find((r) => r.date === date),
    [attendanceRecords]
  );

  const addFeePayment = useCallback(async (f: Omit<FeePayment, "id">) => {
    const newFee: FeePayment = { ...f, id: genId() };
    setFeePayments((prev) => {
      const updated = [...prev, newFee];
      persist(KEYS.fees, updated);
      return updated;
    });
  }, []);

  const deleteFeePayment = useCallback(async (id: string) => {
    setFeePayments((prev) => {
      const updated = prev.filter((x) => x.id !== id);
      persist(KEYS.fees, updated);
      return updated;
    });
  }, []);

  const addExpense = useCallback(async (e: Omit<Expense, "id">) => {
    const newExpense: Expense = { ...e, id: genId() };
    setExpenses((prev) => {
      const updated = [...prev, newExpense];
      persist(KEYS.expenses, updated);
      return updated;
    });
  }, []);

  const updateExpense = useCallback(async (e: Expense) => {
    setExpenses((prev) => {
      const updated = prev.map((x) => (x.id === e.id ? e : x));
      persist(KEYS.expenses, updated);
      return updated;
    });
  }, []);

  const deleteExpense = useCallback(async (id: string) => {
    setExpenses((prev) => {
      const updated = prev.filter((x) => x.id !== id);
      persist(KEYS.expenses, updated);
      return updated;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        players,
        coaches,
        attendanceRecords,
        feePayments,
        expenses,
        addPlayer,
        updatePlayer,
        deletePlayer,
        addCoach,
        updateCoach,
        deleteCoach,
        saveAttendance,
        getAttendanceForDate,
        addFeePayment,
        deleteFeePayment,
        addExpense,
        updateExpense,
        deleteExpense,
        isLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
