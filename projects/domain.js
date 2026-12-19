import { transfer } from "./wallet.js";
import { billing } from "./billing.js";
export function seed(school) {
  const s = { version: 0, balance: 0, entries: [], bills: [] };
  transfer(s, {
    amount: school === "oak" ? 65000 : 92500,
    label: "Opening credit",
    credit: true,
  });
  for (const [label, amount] of [
    ["Art supplies", 3250],
    ["Bus pass", 8000],
    ["Swim club", 4400],
    ["Tuition", 18000],
    ["Science lab", 5200],
  ])
    billing(s, { type: "issue", label, amount });
  for (const id of [4101, 4102, 4103]) billing(s, { type: "pay", id });

  return s;
}
export function apply(source, a) {
  if (a.version !== source.version)
    throw Error("Workspace changed. Refresh and try again.");
  if (
    ["move", "issue", "alert", "advance"].includes(a.type) &&
    (typeof a.label !== "string" || !a.label.trim() || a.label.length > 70)
  )
    throw Error("Enter a short description.");
  const s = structuredClone(source);
  switch (a.type) {
    case "fund":
      transfer(s, { amount: a.amount, label: "Add credit", credit: true });
      break;
    case "void": {
      const b = s.bills.find((b) => b.id === a.id);
      if (!b || b.paid || b.void) throw Error("Invalid invoice.");
      b.void = true;
      break;
    }
    case "issue":
    case "pay":
      if (a.type === "pay" && s.bills.some((b) => b.id === a.id && b.void))
        throw Error("Invalid invoice.");
      billing(s, a);
      break;
    default:
      throw Error("Unknown operation.");
  }
  s.version++;
  return s;
}
