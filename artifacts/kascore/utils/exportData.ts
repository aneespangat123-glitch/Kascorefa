import * as FileSystem from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Alert, Platform } from "react-native";
import { AttendanceRecord, Coach, Expense, FeePayment, Player } from "@/types";

const MONTHS_FULL = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

async function shareFile(path: string, mimeType: string, title: string) {
  if (Platform.OS === "web") { Alert.alert("Not supported on web"); return; }
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) { Alert.alert("Sharing not available on this device"); return; }
  await Sharing.shareAsync(path, { mimeType, dialogTitle: title });
}

export async function sharePlayersCSV(players: Player[]) {
  const lines = [
    "Name,Batch,Jersey,Date of Birth,Parent Name,Phone,Address,Registered On",
    ...players.map((p) =>
      `"${p.name}","${p.batch}","${p.jerseyNumber}","${p.dateOfBirth}","${p.parentName}","${p.phone}","${p.address}","${p.createdAt.split("T")[0]}"`
    ),
  ];
  const path = FileSystem.documentDirectory + `kascore_players_${todayStr()}.csv`;
  await FileSystem.writeAsStringAsync(path, lines.join("\n"), { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(path, "text/csv", "Export Players");
}

export async function shareFeesCSV(feePayments: FeePayment[]) {
  const lines = [
    "Player,Month,Year,Amount (₹),Method,Paid Date,Notes",
    ...feePayments.map((f) =>
      `"${f.playerName}","${MONTHS_FULL[f.month - 1]}","${f.year}","${f.amount}","${f.paymentMethod}","${f.paidDate}","${f.notes ?? ""}"`
    ),
  ];
  const path = FileSystem.documentDirectory + `kascore_fees_${todayStr()}.csv`;
  await FileSystem.writeAsStringAsync(path, lines.join("\n"), { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(path, "text/csv", "Export Fees");
}

export async function shareAttendanceCSV(
  records: AttendanceRecord[],
  players: Player[]
) {
  const playerMap = new Map(players.map((p) => [p.id, p.name]));
  const lines = ["Date,Player,Status"];
  records.forEach((r) => {
    r.entries.forEach((e) => {
      lines.push(`"${r.date}","${playerMap.get(e.playerId) ?? e.playerId}","${e.status}"`);
    });
  });
  const path = FileSystem.documentDirectory + `kascore_attendance_${todayStr()}.csv`;
  await FileSystem.writeAsStringAsync(path, lines.join("\n"), { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(path, "text/csv", "Export Attendance");
}

export async function shareExpensesCSV(expenses: Expense[]) {
  const lines = [
    "Title,Category,Amount (₹),Date,Notes",
    ...expenses.map((e) =>
      `"${e.title}","${e.category}","${e.amount}","${e.date}","${e.notes ?? ""}"`
    ),
  ];
  const path = FileSystem.documentDirectory + `kascore_expenses_${todayStr()}.csv`;
  await FileSystem.writeAsStringAsync(path, lines.join("\n"), { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(path, "text/csv", "Export Expenses");
}

export async function shareCoachesCSV(coaches: Coach[]) {
  const lines = [
    "Name,Specialization,Salary (₹),Phone,Joining Date",
    ...coaches.map((c) =>
      `"${c.name}","${c.specialization}","${c.salary}","${c.phone}","${c.joiningDate}"`
    ),
  ];
  const path = FileSystem.documentDirectory + `kascore_coaches_${todayStr()}.csv`;
  await FileSystem.writeAsStringAsync(path, lines.join("\n"), { encoding: FileSystem.EncodingType.UTF8 });
  await shareFile(path, "text/csv", "Export Coaches");
}

export async function generateFeeReceiptPDF(payment: FeePayment) {
  if (Platform.OS === "web") { Alert.alert("Not supported on web"); return; }
  const month = MONTHS_FULL[payment.month - 1];
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8"/>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: Arial, sans-serif; background:#fff; padding: 40px; color:#111; }
        .header { text-align:center; border-bottom:3px solid #00C853; padding-bottom:20px; margin-bottom:24px; }
        .logo-placeholder { font-size:32px; font-weight:bold; color:#00C853; letter-spacing:4px; }
        .sub { font-size:13px; color:#555; margin-top:4px; }
        h2 { font-size:18px; color:#333; margin-bottom:20px; text-align:center; }
        .receipt-box { border:1px solid #e0e0e0; border-radius:10px; overflow:hidden; }
        .row { display:flex; justify-content:space-between; padding:12px 18px; border-bottom:1px solid #f0f0f0; }
        .row:last-child { border-bottom:none; }
        .label { color:#666; font-size:13px; }
        .value { font-weight:bold; font-size:13px; color:#111; }
        .amount-row { background:#f0fff4; }
        .amount-row .value { color:#00C853; font-size:18px; }
        .footer { text-align:center; margin-top:32px; color:#999; font-size:11px; }
        .receipt-id { text-align:center; font-size:11px; color:#aaa; margin-top:8px; }
        .paid-stamp { display:inline-block; border:3px solid #00C853; border-radius:6px; padding:4px 16px; color:#00C853; font-weight:bold; font-size:20px; transform:rotate(-10deg); margin:16px auto; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo-placeholder">KASCORE</div>
        <div class="sub">Soccer Academy — Official Fee Receipt</div>
      </div>
      <h2>Payment Receipt</h2>
      <div class="receipt-box">
        <div class="row"><span class="label">Player Name</span><span class="value">${payment.playerName}</span></div>
        <div class="row"><span class="label">Fee For Month</span><span class="value">${month} ${payment.year}</span></div>
        <div class="row"><span class="label">Payment Date</span><span class="value">${payment.paidDate}</span></div>
        <div class="row"><span class="label">Payment Method</span><span class="value">${payment.paymentMethod.toUpperCase()}</span></div>
        ${payment.notes ? `<div class="row"><span class="label">Notes</span><span class="value">${payment.notes}</span></div>` : ""}
        <div class="row amount-row"><span class="label">Amount Paid</span><span class="value">₹${payment.amount.toLocaleString()}</span></div>
      </div>
      <div style="text-align:center; margin-top:24px;">
        <div class="paid-stamp">PAID ✓</div>
      </div>
      <div class="receipt-id">Receipt ID: ${payment.id}</div>
      <div class="footer">
        Thank you for your payment • KASCORE Soccer Academy<br/>
        Generated on ${new Date().toDateString()}
      </div>
    </body>
    </html>
  `;
  try {
    const { uri } = await Print.printToFileAsync({ html, base64: false });
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Fee Receipt" });
  } catch (e) {
    Alert.alert("Receipt generation failed", String(e));
  }
}
