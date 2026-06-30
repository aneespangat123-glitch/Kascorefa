import * as SQLite from "expo-sqlite";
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

let db: SQLite.SQLiteDatabase | null = null;

function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync("kascore.db");
    db.execSync(`PRAGMA journal_mode = WAL;`);
    db.execSync(`
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        dateOfBirth TEXT DEFAULT '',
        parentName TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        address TEXT DEFAULT '',
        batch TEXT DEFAULT '',
        jerseyNumber TEXT DEFAULT '',
        photoUri TEXT,
        createdAt TEXT DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS coaches (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT DEFAULT '',
        specialization TEXT DEFAULT '',
        salary REAL DEFAULT 0,
        joiningDate TEXT DEFAULT '',
        photoUri TEXT
      );
      CREATE TABLE IF NOT EXISTS attendance (
        id TEXT PRIMARY KEY,
        date TEXT UNIQUE NOT NULL,
        entries TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS fee_payments (
        id TEXT PRIMARY KEY,
        playerId TEXT DEFAULT '',
        playerName TEXT DEFAULT '',
        amount REAL DEFAULT 0,
        month INTEGER DEFAULT 0,
        year INTEGER DEFAULT 0,
        paidDate TEXT DEFAULT '',
        paymentMethod TEXT DEFAULT 'cash',
        notes TEXT
      );
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        amount REAL DEFAULT 0,
        category TEXT DEFAULT 'other',
        date TEXT DEFAULT '',
        notes TEXT
      );
    `);
  }
  return db;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [feePayments, setFeePayments] = useState<FeePayment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const database = getDb();

      const rawPlayers = database.getAllSync<any>("SELECT * FROM players;");
      setPlayers(rawPlayers as Player[]);

      const rawCoaches = database.getAllSync<any>("SELECT * FROM coaches;");
      setCoaches(rawCoaches as Coach[]);

      const rawAttendance = database.getAllSync<any>("SELECT * FROM attendance;");
      setAttendanceRecords(
        rawAttendance.map((r: any) => ({
          id: r.id,
          date: r.date,
          entries: JSON.parse(r.entries),
        }))
      );

      const rawFees = database.getAllSync<any>("SELECT * FROM fee_payments;");
      setFeePayments(rawFees as FeePayment[]);

      const rawExpenses = database.getAllSync<any>("SELECT * FROM expenses;");
      setExpenses(rawExpenses as Expense[]);
    } catch (e) {
    } finally {
      setIsLoading(false);
    }
  }, []);

  const addPlayer = useCallback(async (p: Omit<Player, "id" | "createdAt">) => {
    const newPlayer: Player = { ...p, id: genId(), createdAt: new Date().toISOString() };
    try {
      const database = getDb();
      database.runSync(
        `INSERT INTO players (id, name, dateOfBirth, parentName, phone, address, batch, jerseyNumber, photoUri, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        newPlayer.id, newPlayer.name, newPlayer.dateOfBirth, newPlayer.parentName,
        newPlayer.phone, newPlayer.address, newPlayer.batch, newPlayer.jerseyNumber,
        newPlayer.photoUri ?? null, newPlayer.createdAt
      );
      setPlayers((prev) => [...prev, newPlayer]);
    } catch (e) {}
  }, []);

  const updatePlayer = useCallback(async (p: Player) => {
    try {
      const database = getDb();
      database.runSync(
        `UPDATE players SET name=?, dateOfBirth=?, parentName=?, phone=?, address=?, batch=?, jerseyNumber=?, photoUri=?, createdAt=? WHERE id=?;`,
        p.name, p.dateOfBirth, p.parentName, p.phone, p.address, p.batch, p.jerseyNumber,
        p.photoUri ?? null, p.createdAt, p.id
      );
      setPlayers((prev) => prev.map((x) => (x.id === p.id ? p : x)));
    } catch (e) {}
  }, []);

  const deletePlayer = useCallback(async (id: string) => {
    try {
      const database = getDb();
      database.runSync(`DELETE FROM players WHERE id=?;`, id);
      setPlayers((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {}
  }, []);

  const addCoach = useCallback(async (c: Omit<Coach, "id">) => {
    const newCoach: Coach = { ...c, id: genId() };
    try {
      const database = getDb();
      database.runSync(
        `INSERT INTO coaches (id, name, phone, specialization, salary, joiningDate, photoUri)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        newCoach.id, newCoach.name, newCoach.phone, newCoach.specialization,
        newCoach.salary, newCoach.joiningDate, newCoach.photoUri ?? null
      );
      setCoaches((prev) => [...prev, newCoach]);
    } catch (e) {}
  }, []);

  const updateCoach = useCallback(async (c: Coach) => {
    try {
      const database = getDb();
      database.runSync(
        `UPDATE coaches SET name=?, phone=?, specialization=?, salary=?, joiningDate=?, photoUri=? WHERE id=?;`,
        c.name, c.phone, c.specialization, c.salary, c.joiningDate, c.photoUri ?? null, c.id
      );
      setCoaches((prev) => prev.map((x) => (x.id === c.id ? c : x)));
    } catch (e) {}
  }, []);

  const deleteCoach = useCallback(async (id: string) => {
    try {
      const database = getDb();
      database.runSync(`DELETE FROM coaches WHERE id=?;`, id);
      setCoaches((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {}
  }, []);

  const saveAttendance = useCallback(async (date: string, entries: AttendanceRecord["entries"]) => {
    try {
      const database = getDb();
      const existing = database.getFirstSync<any>(`SELECT id FROM attendance WHERE date=?;`, date);
      const id = existing ? existing.id : genId();
      const entriesJson = JSON.stringify(entries);
      if (existing) {
        database.runSync(`UPDATE attendance SET entries=? WHERE date=?;`, entriesJson, date);
      } else {
        database.runSync(`INSERT INTO attendance (id, date, entries) VALUES (?, ?, ?);`, id, date, entriesJson);
      }
      setAttendanceRecords((prev) => {
        const idx = prev.findIndex((r) => r.date === date);
        const record: AttendanceRecord = { id, date, entries };
        if (idx >= 0) {
          return prev.map((r) => (r.date === date ? record : r));
        }
        return [...prev, record];
      });
    } catch (e) {}
  }, []);

  const getAttendanceForDate = useCallback(
    (date: string) => attendanceRecords.find((r) => r.date === date),
    [attendanceRecords]
  );

  const addFeePayment = useCallback(async (f: Omit<FeePayment, "id">) => {
    const newFee: FeePayment = { ...f, id: genId() };
    try {
      const database = getDb();
      database.runSync(
        `INSERT INTO fee_payments (id, playerId, playerName, amount, month, year, paidDate, paymentMethod, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        newFee.id, newFee.playerId, newFee.playerName, newFee.amount,
        newFee.month, newFee.year, newFee.paidDate, newFee.paymentMethod, newFee.notes ?? null
      );
      setFeePayments((prev) => [...prev, newFee]);
    } catch (e) {}
  }, []);

  const deleteFeePayment = useCallback(async (id: string) => {
    try {
      const database = getDb();
      database.runSync(`DELETE FROM fee_payments WHERE id=?;`, id);
      setFeePayments((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {}
  }, []);

  const addExpense = useCallback(async (e: Omit<Expense, "id">) => {
    const newExpense: Expense = { ...e, id: genId() };
    try {
      const database = getDb();
      database.runSync(
        `INSERT INTO expenses (id, title, amount, category, date, notes) VALUES (?, ?, ?, ?, ?, ?);`,
        newExpense.id, newExpense.title, newExpense.amount,
        newExpense.category, newExpense.date, newExpense.notes ?? null
      );
      setExpenses((prev) => [...prev, newExpense]);
    } catch (e) {}
  }, []);

  const updateExpense = useCallback(async (e: Expense) => {
    try {
      const database = getDb();
      database.runSync(
        `UPDATE expenses SET title=?, amount=?, category=?, date=?, notes=? WHERE id=?;`,
        e.title, e.amount, e.category, e.date, e.notes ?? null, e.id
      );
      setExpenses((prev) => prev.map((x) => (x.id === e.id ? e : x)));
    } catch (e) {}
  }, []);

  const deleteExpense = useCallback(async (id: string) => {
    try {
      const database = getDb();
      database.runSync(`DELETE FROM expenses WHERE id=?;`, id);
      setExpenses((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {}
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
