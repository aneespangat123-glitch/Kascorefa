export interface Player {
  id: string;
  name: string;
  dateOfBirth: string;
  parentName: string;
  phone: string;
  address: string;
  batch: string;
  jerseyNumber: string;
  photoUri?: string;
  createdAt: string;
}

export interface Coach {
  id: string;
  name: string;
  phone: string;
  specialization: string;
  salary: number;
  joiningDate: string;
  photoUri?: string;
}

export interface AttendanceEntry {
  playerId: string;
  status: "present" | "absent";
}

export interface AttendanceRecord {
  id: string;
  date: string;
  entries: AttendanceEntry[];
}

export interface FeePayment {
  id: string;
  playerId: string;
  playerName: string;
  amount: number;
  month: number;
  year: number;
  paidDate: string;
  paymentMethod: "cash" | "bank" | "upi" | "other";
  notes?: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: "equipment" | "maintenance" | "salary" | "utilities" | "other";
  date: string;
  notes?: string;
}
