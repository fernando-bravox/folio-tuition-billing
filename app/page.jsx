"use client";
import AccountGate from "./account.jsx";
import React, { useState, useEffect } from "react";
import { LanguageProvider, Languages, useLocale } from "./locale.jsx";
import { seed, apply } from "../projects/domain.js";
import { Files as Logo } from "lucide-react";
function exportCsv(rows) {
  const cell = (x) => {
    let v = String(x);
    if (typeof x === "string" && /^\s*[=+@-]/.test(v)) v = "'" + v;
    return '"' + v.replaceAll('"', '""') + '"';
  };
  const blob = new Blob(
    ["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "folio" + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function Workspace({ i, school, setSchool, offline }) {
  const { t, lang } = useLocale();
  const [s, set] = useState(null),
    [busy, lock] = useState(false),
    [msg, note] = useState("");
  async function act(action) {
    lock(true);
    note("");
    try {
      const command = action && { ...action, version: s.version };
      let result;
      if (offline) {
        const key = "folio-tuition-billing-" + school;
        const current = JSON.parse(localStorage.getItem(key)) || seed(school);
        result = command ? apply(current, command) : current;
        localStorage.setItem(key, JSON.stringify(result));
      } else {
        const res = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ school, action: command }),
        });
        result = await res.json();
        if (!res.ok) throw Error(result.error);
      }
      set(result);
      if (action) note("Saved successfully");
      return true;
    } catch (e) {
      note(e.message);
      return false;
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    act();
  }, []);

  const L = (en, es) => (lang === "es" ? es : en);
  const money = (n) =>
    new Intl.NumberFormat(lang === "es" ? "es-EC" : "en-US", {
      style: "currency",
      currency: "USD",
    }).format(n / 100);
  const [editing, edit] = useState(null),
    [query, search] = useState(""),
    [tab, select] = useState("all");
  const contains = (v) => v.toLowerCase().includes(query.toLowerCase().trim());
  async function remove(row) {
    if (
      confirm(L("Delete this record?", "¿Eliminar este registro?")) &&
      (await act({ type: "delete", id: row.id }))
    )
      edit(null);
  }
  function tools(row, canDelete = true) {
    return (
      <div className="tools">
        <button className="lite edit" onClick={() => edit(row)}>
          {L("Edit", "Editar")}
        </button>
        {canDelete && (
          <button className="danger" onClick={() => remove(row)}>
            {L("Delete", "Eliminar")}
          </button>
        )}
      </div>
    );
  }
  function submit(type, extra = {}, after = () => {}) {
    return async (e) => {
      e.preventDefault();
      const f = e.currentTarget,
        v = Object.fromEntries(new FormData(f));
      if (v.amount) v.amount = Math.round(Number(v.amount) * 100);
      if (await act({ ...v, ...extra, type })) {
        f.reset();
        after();
      }
    };
  }
  const entry = (
    <input
      aria-label={L("Description", "Descripción")}
      name="label"
      required
      maxLength={70}
      pattern=".*\S.*"
      defaultValue={editing?.label}
      placeholder={L("Fee description", "Concepto")}
    />
  );
  const amount = (
    <input
      name="amount"
      aria-label={L("Amount in USD", "Monto en USD")}
      type="number"
      required
      min="0.01"
      max="10000"
      step=".01"
      placeholder="USD 0.00"
      defaultValue={editing?.amount / 100 || ""}
    />
  );
  const cancel = editing && (
    <button type="button" className="lite" onClick={() => edit(null)}>
      {L("Cancel", "Cancelar")}
    </button>
  );
  const editor = submit(
    editing ? "update" : "create",
    { id: editing?.id },
    () => edit(null),
  );
  const find = (
    <input
      type="search"
      aria-label={L("Search", "Buscar")}
      value={query}
      placeholder={L("Search…", "Buscar…")}
      onChange={(e) => search(e.target.value)}
    />
  );
  const empty = <p>{L("No records found", "Sin registros")}</p>;
  const brand = (
    <b className="brand">
      <Logo />
      Folio
    </b>
  );
  const nav = (
    <header>
      {brand}
      <a href="https://fernando-bravox.github.io/fernando-bravox/">
        {L("Portfolio", "Portafolio")} ↗
      </a>
      <Languages />
      <select
        aria-label={L("Workspace", "Espacio")}
        value={school}
        disabled={busy}
        onChange={(e) => setSchool(e.target.value)}
      >
        <option value="oak">Oak Academy</option>
        <option value="bay">Bay School</option>
      </select>
    </header>
  );
  const status = (
    <div role="status">
      {t(busy ? "Syncing…" : msg)}
      {msg && msg !== "Saved successfully" && (
        <button onClick={() => act()}>{t("Refresh")}</button>
      )}
    </div>
  );
  if (!s)
    return (
      <>
        {nav}
        {status}
      </>
    );
  const csv = (rows) => (
    <button className="lite" onClick={() => exportCsv(rows)}>
      {t("Export CSV")} ↓
    </button>
  );
  const footer = (
    <footer>
      {L("Sample records", "Datos de ejemplo")} ·{" "}
      {offline
        ? L("Saved on this device", "Guardado en este dispositivo")
        : "PostgreSQL"}
    </footer>
  );
  const bills = s.bills,
    drafts = s.drafts || [],
    state = (b) => (b.void ? "Voided" : b.paid ? "Paid" : "Pending"),
    sum = (key) =>
      bills.filter((b) => state(b) === key).reduce((n, b) => n + b.amount, 0);
  const visible = bills.filter(
    (b) =>
      (tab === "all" || state(b) === tab) &&
      contains(t(b.label) + " INV-" + b.id),
  );
  return (
    <>
      {nav}
      {status}
      <fieldset disabled={busy}>
        <div className="bar">
          <h1>{L("Tuition invoices", "Facturación escolar")}</h1>
          <div className="tools">
            <button className="lite" onClick={() => window.print()}>
              {L("Print", "Imprimir")}
            </button>
            {csv([
              [t("Invoice"), t("Memo"), t("Cents"), t("Status")],
              ...visible.map((b) => [b.id, b.label, b.amount, t(state(b))]),
            ])}
          </div>
        </div>
        <div className="stats">
          {[
            ["Outstanding", "Por cobrar", sum("Pending")],
            ["Collected", "Cobrado", sum("Paid")],
            ["Available credit", "Crédito disponible", s.balance],
          ].map(([a, b, n]) => (
            <div key={a}>
              <small>{L(a, b)}</small>
              <strong>{money(n)}</strong>
            </div>
          ))}
        </div>
        <div className="grid">
          <article>
            <div className="bar">
              <div className="tabs">
                {["all", "Pending", "Paid", "Voided"].map((x) => (
                  <button
                    key={x}
                    className="lite"
                    aria-pressed={tab === x}
                    onClick={() => select(x)}
                  >
                    {x === "all" ? L("All", "Todas") : t(x)}
                  </button>
                ))}
              </div>
              {find}
            </div>
            {!visible.length && empty}
            {visible.map((b) => (
              <div className="row" key={b.id}>
                <div className="grow">
                  <small>INV-{b.id}</small>
                  <b>{t(b.label)}</b>
                </div>
                <b>{money(b.amount)}</b>
                <em className={b.paid ? "paid" : ""}>{t(state(b))}</em>
                {!b.void && !b.paid && (
                  <div className="tools">
                    <button
                      className="lite"
                      onClick={() =>
                        confirm(t("Void this invoice?")) &&
                        act({ type: "void", id: b.id })
                      }
                    >
                      {t("Void")}
                    </button>
                    <button onClick={() => act({ type: "pay", id: b.id })}>
                      {t("Pay")}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </article>
          <div className="stack">
            <aside>
              <form className="editor" key={editing?.id || 0} onSubmit={editor}>
                <h2>{L("Invoice drafts", "Borradores")}</h2>
                {entry}
                {amount}
                <button>{L("Save draft", "Guardar borrador")}</button>
                {cancel}
              </form>
              {drafts.map((d) => (
                <div key={d.id} className="row">
                  <b className="grow">
                    {d.label} · {money(d.amount)}
                  </b>
                  {tools(d)}
                  <button
                    onClick={async () => {
                      if (await act({ type: "publish", id: d.id })) {
                        edit(null);
                        search("");
                        select("all");
                      }
                    }}
                  >
                    {t("Issue invoice")}
                  </button>
                </div>
              ))}
            </aside>
            <form className="bar" onSubmit={submit("fund")}>
              <input
                className="grow"
                name="amount"
                type="number"
                min=".01"
                step=".01"
                max="10000"
                required
                placeholder="USD"
                aria-label={t("Add credit")}
              />
              <button>{t("Add credit")}</button>
            </form>
          </div>
        </div>
      </fieldset>
      {footer}
    </>
  );
}
export default function Page(props) {
  return (
    <LanguageProvider>
      {props.offline ? <Screen {...props} /> : <AccountGate><Screen {...props} /></AccountGate>}
    </LanguageProvider>
  );
}
function Screen({ offline = false }) {
  const { t, lang } = useLocale();
  const [school, setSchool] = useState("oak");
  return (
    <main>
      <Workspace
        key={school}
        school={school}
        setSchool={setSchool}
        offline={offline}
      />
    </main>
  );
}
