import { transfer } from "./wallet.js";
export function billing(s, a) {
  if (a.type === "issue") {
    if (!Number.isInteger(a.amount) || a.amount < 1 || a.amount > 1000000)
      throw Error("Invalid invoice amount.");
    s.bills.unshift({
      id: 4101 + s.bills.length,
      label: a.label,
      amount: a.amount,
      paid: false,
    });
  } else {
    const bill = s.bills.find((b) => b.id === a.id);
    if (!bill || bill.paid) throw Error("Invoice unavailable or already paid.");
    transfer(s, {
      amount: bill.amount,
      label: "INV-" + bill.id + " · " + bill.label,
    });
    bill.paid = true;
  }
}
