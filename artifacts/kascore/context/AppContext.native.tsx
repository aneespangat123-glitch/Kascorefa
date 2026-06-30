import * as SQLite from "expo-sqlite";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AttendanceRecord, Coach, Expense, FeePayment, Player } from "@/types";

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

let db: SQLite.SQLiteDatabase | null = null;
function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync("kascore.db");
    db.execSync(`PRAGMA journal_mode = WAL;`);
    db.execSync(`
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, dateOfBirth TEXT DEFAULT '',
        parentName TEXT DEFAULT '', phone TEXT DEFAULT '', address TEXT DEFAULT '',
        batch TEXT DEFAULT '', jerseyNumber TEXT DEFAULT '', photoUri TEXT, createdAt TEXT DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS coaches (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT DEFAULT '',
        specialization TEXT DEFAULT '', salary REAL DEFAULT 0,
        joiningDate TEXT DEFAULT '', photoUri TEXT
      );
      CREATE TABLE IF NOT EXISTS attendance (
        id TEXT PRIMARY KEY, date TEXT UNIQUE NOT NULL, entries TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS fee_payments (
        id TEXT PRIMARY KEY, playerId TEXT DEFAULT '', playerName TEXT DEFAULT '',
        amount REAL DEFAULT 0, month INTEGER DEFAULT 0, year INTEGER DEFAULT 0,
        paidDate TEXT DEFAULT '', paymentMethod TEXT DEFAULT 'cash', notes TEXT
      );
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, amount REAL DEFAULT 0,
        category TEXT DEFAULT 'other', date TEXT DEFAULT '', notes TEXT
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
      const d = getDb();
      setPlayers(d.getAllSync<any>("SELECT * FROM players;") as Player[]);
      setCoaches(d.getAllSync<any>("SELECT * FROM coaches;") as Coach[]);
      setAttendanceRecords(d.getAllSync<any>("SELECT * FROM attendance;").map((r: any) => ({ id: r.id, date: r.date, entries: JSON.parse(r.entries) })));
      setFeePayments(d.getAllSync<any>("SELECT * FROM fee_payments;") as FeePayment[]);
      setExpenses(d.getAllSync<any>("SELECT * FROM expenses;") as Expense[]);
    } catch (_) {
    } finally { setIsLoading(false); }
  }, []);

  const addPlayer = useCallback(async (p: Omit<Player, "id" | "createdAt">) => {
    const n: Player = { ...p, id: genId(), createdAt: new Date().toISOString() };
    try {
      getDb().runSync(`INSERT INTO players (id,name,dateOfBirth,parentName,phone,address,batch,jerseyNumber,photoUri,createdAt) VALUES (?,?,?,?,?,?,?,?,?,?);`,
        n.id, n.name, n.dateOfBirth, n.parentName, n.phone, n.address, n.batch, n.jerseyNumber, n.photoUri ?? null, n.createdAt);
      setPlayers(p => [...p, n]);
    } catch (_) {}
  }, []);

  const updatePlayer = useCallback(async (p: Player) => {
    try {
      getDb().runSync(`UPDATE players SET name=?,dateOfBirth=?,parentName=?,phone=?,address=?,batch=?,jerseyNumber=?,photoUri=?,createdAt=? WHERE id=?;`,
        p.name, p.dateOfBirth, p.parentName, p.phone, p.address, p.batch, p.jerseyNumber, p.photoUri ?? null, p.createdAt, p.id);
      setPlayers(prev => prev.map(x => x.id === p.id ? p : x));
    } catch (_) {}
  }, []);

  const deletePlayer = useCallback(async (id: string) => {
    try { getDb().runSync(`DELETE FROM players WHERE id=?;`, id); setPlayers(p => p.filter(x => x.id !== id)); } catch (_) {}
  }, []);

  const addCoach = useCallback(async (c: Omit<Coach, "id">) => {
    const n: Coach = { ...c, id: genId() };
    try {
      getDb().runSync(`INSERT INTO coaches (id,name,phone,specialization,salary,joiningDate,photoUri) VALUES (?,?,?,?,?,?,?);`,
        n.id, n.name, n.phone, n.specialization, n.salary, n.joiningDate, n.photoUri ?? null);
      setCoaches(p => [...p, n]);
    } catch (_) {}
  }, []);

  const updateCoach = useCallback(async (c: Coach) => {
    try {
      getDb().runSync(`UPDATE coaches SET name=?,phone=?,specialization=?,salary=?,joiningDate=?,photoUri=? WHERE id=?;`,
        c.name, c.phone, c.specialization, c.salary, c.joiningDate, c.photoUri ?? null, c.id);
      setCoaches(prev => prev.map(x => x.id === c.id ? c : x));
    } catch (_) {}
  }, []);

  const deleteCoach = useCallback(async (id: string) => {
    try { getDb().runSync(`DELETE FROM coaches WHERE id=?;`, id); setCoaches(p => p.filter(x => x.id !== id)); } catch (_) {}
  }, []);

  const saveAttendance = useCallback(async (date: string, entries: AttendanceRecord["entries"]) => {
    try {
      const d = getDb();
      const existing = d.getFirstSync<any>(`SELECT id FROM attendance WHERE date=?;`, date);
      const id = existing ? existing.id : genId();
      const json = JSON.stringify(entries);
      if (existing) d.runSync(`UPDATE attendance SET entries=? WHERE date=?;`, json, date);
      else d.runSync(`INSERT INTO attendance (id,date,entries) VALUES (?,?,?);`, id, date, json);
      const record: AttendanceRecord = { id, date, entries };
      setAttendanceRecords(prev => {
        const idx = prev.findIndex(r => r.date === date);
        return idx >= 0 ? prev.map(r => r.date === date ? record : r) : [...prev, record];
      });
    } catch (_) {}
  }, []);

  const getAttendanceForDate = useCallback((date: string) => attendanceRecords.find(r => r.date === date), [attendanceRecords]);

  const addFeePayment = useCallback(async (f: Omit<FeePayment, "id">) => {
    const n: FeePayment = { ...f, id: genId() };
    try {
      getDb().runSync(`INSERT INTO fee_payments (id,playerId,playerName,amount,month,year,paidDate,paymentMethod,notes) VALUES (?,?,?,?,?,?,?,?,?);`,
        n.id, n.playerId, n.playerName, n.amount, n.month, n.year, n.paidDate, n.paymentMethod, n.notes ?? null);
      setFeePayments(p => [...p, n]);
    } catch (_) {}
  }, []);

  const deleteFeePayment = useCallback(async (id: string) => {
    try { getDb().runSync(`DELETE FROM fee_payments WHERE id=?;`, id); setFeePayments(p => p.filter(x => x.id !== id)); } catch (_) {}
  }, []);

  const addExpense = useCallback(async (e: Omit<Expense, "id">) => {
    const n: Expense = { ...e, id: genId() };
    try {
      getDb().runSync(`INSERT INTO expenses (id,title,amount,category,date,notes) VALUES (?,?,?,?,?,?);`,
        n.id, n.title, n.amount, n.category, n.date, n.notes ?? null);
      setExpenses(p => [...p, n]);
    } catch (_) {}
  }, []);

  const updateExpense = useCallback(async (e: Expense) => {
    try {
      getDb().runSync(`UPDATE expenses SET title=?,amount=?,category=?,date=?,notes=? WHERE id=?;`, e.title, e.amount, e.category, e.date, e.notes ?? null, e.id);
      setExpenses(prev => prev.map(x => x.id === e.id ? e : x));
    } catch (_) {}
  }, []);

  const deleteExpense = useCallback(async (id: string) => {
    try { getDb().runSync(`DELETE FROM expenses WHERE id=?;`, id); setExpenses(p => p.filter(x => x.id !== id)); } catch (_) {}
  }, []);

  const exportAllData = useCallback((): BackupData => ({
    version: "1.0", exportedAt: new Date().toISOString(),
    players, coaches, attendanceRecords, feePayments, expenses,
  }), [players, coaches, attendanceRecords, feePayments, expenses]);

  const restoreAllData = useCallback(async (data: BackupData) => {
    const p = data.players ?? [], c = data.coaches ?? [], a = data.attendanceRecords ?? [],
          f = data.feePayments ?? [], e = data.expenses ?? [];
    try {
      const d = getDb();
      d.execSync(`DELETE FROM players; DELETE FROM coaches; DELETE FROM attendance; DELETE FROM fee_payments; DELETE FROM expenses;`);
      p.forEach(pl => d.runSync(`INSERT OR REPLACE INTO players (id,name,dateOfBirth,parentName,phone,address,batch,jerseyNumber,photoUri,createdAt) VALUES (?,?,?,?,?,?,?,?,?,?);`,
        pl.id, pl.name, pl.dateOfBirth, pl.parentName, pl.phone, pl.address, pl.batch, pl.jerseyNumber, pl.photoUri ?? null, pl.createdAt));
      c.forEach(co => d.runSync(`INSERT OR REPLACE INTO coaches (id,name,phone,specialization,salary,joiningDate,photoUri) VALUES (?,?,?,?,?,?,?);`,
        co.id, co.name, co.phone, co.specialization, co.salary, co.joiningDate, co.photoUri ?? null));
      a.forEach(at => d.runSync(`INSERT OR REPLACE INTO attendance (id,date,entries) VALUES (?,?,?);`, at.id, at.date, JSON.stringify(at.entries)));
      f.forEach(fe => d.runSync(`INSERT OR REPLACE INTO fee_payments (id,playerId,playerName,amount,month,year,paidDate,paymentMethod,notes) VALUES (?,?,?,?,?,?,?,?,?);`,
        fe.id, fe.playerId, fe.playerName, fe.amount, fe.month, fe.year, fe.paidDate, fe.paymentMethod, fe.notes ?? null));
      e.forEach(ex => d.runSync(`INSERT OR REPLACE INTO expenses (id,title,amount,category,date,notes) VALUES (?,?,?,?,?,?);`,
        ex.id, ex.title, ex.amount, ex.category, ex.date, ex.notes ?? null));
    } catch (_) {}
    setPlayers(p); setCoaches(c); setAttendanceRecords(a); setFeePayments(f); setExpenses(e);
  }, []);

  return (
    <AppContext.Provider value={{
      players, coaches, attendanceRecords, feePayments, expenses,
      addPlayer, updatePlayer, deletePlayer, addCoach, updateCoach, deleteCoach,
      saveAttendance, getAttendanceForDate, addFeePayment, deleteFeePayment,
      addExpense, updateExpense, deleteExpense, exportAllData, restoreAllData, isLoading,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
