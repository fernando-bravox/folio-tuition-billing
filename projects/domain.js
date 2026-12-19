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
    case "issue":
    case "pay":
      billing(s, a);
      break;
    default:
      throw Error("Unknown operation.");
  }
  s.version++;
  return s;
}
