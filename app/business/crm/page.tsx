"use client";

import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  Suspense,
  useSyncExternalStore,
} from "react";

type Stage = "Lead" | "Qualified" | "Proposal" | "Negotiation" | "Won";
type Status = "Active" | "Pending" | "At Risk";
type Priority = "High" | "Medium" | "Low";
type SortKey = "aiScore" | "revenue" | "lastContact" | "name";

type Note = { id: string; text: string; at: string };
type Task = { id: string; title: string; due: string; done: boolean };

type Customer = {
  id: string;
  name: string;
  company: string;
  revenue: number;
  stage: Stage;
  status: Status;
  priority: Priority;
  aiScore: number;
  country: string;
  lastContact: string;
  email: string;
  phone: string;
  followUp: string;
  notes: Note[];
  tasks: Task[];
};

type FormState = {
  email: string;
  phone: string;
  followUp: string;
  name: string;
  company: string;
  revenue: string;
  stage: Stage;
  status: Status;
  priority: Priority;
  country: string;
};

const STORAGE_KEY = "alimxl-crm-customers";
const PAGE_SIZE = 6;
const STAGES: Stage[] = ["Lead", "Qualified", "Proposal", "Negotiation", "Won"];
const STATUSES: Status[] = ["Active", "Pending", "At Risk"];
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
const PROB: Record<Stage, number> = { Lead: 0.1, Qualified: 0.25, Proposal: 0.5, Negotiation: 0.75, Won: 1 };

const cn = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");

const money = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const timeAgo = (iso: string) => {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  return Math.floor(h / 24) + "d ago";
};

const scoreFor = (stage: Stage, status: Status, priority: Priority) => {
  const base: Record<Stage, number> = {
    Lead: 55,
    Qualified: 65,
    Proposal: 75,
    Negotiation: 85,
    Won: 95,
  };
  const st: Record<Status, number> = { Active: 5, Pending: 0, "At Risk": -10 };
  const pr: Record<Priority, number> = { High: 4, Medium: 0, Low: -4 };
  return Math.max(0, Math.min(100, base[stage] + st[status] + pr[priority]));
};

const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 3600000).toISOString();

const localDay = (d: Date = new Date()) =>
  d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

type SeedRow = Omit<Customer, "email" | "phone" | "followUp" | "notes" | "tasks">;

const rawSeed = (): SeedRow[] => [
  { id: "CRM-1001", name: "Ahmed Al-Farsi", company: "NovaCore Technologies", revenue: 184000, stage: "Negotiation", status: "Active", priority: "High", aiScore: 94, country: "Saudi Arabia", lastContact: hoursAgo(2) },
  { id: "CRM-1002", name: "Sara Mansour", company: "Vertex Logistics", revenue: 92400, stage: "Proposal", status: "Pending", priority: "Medium", aiScore: 82, country: "UAE", lastContact: hoursAgo(5) },
  { id: "CRM-1003", name: "Khalid Hassan", company: "Apex Retail", revenue: 210300, stage: "Won", status: "Active", priority: "High", aiScore: 97, country: "Qatar", lastContact: hoursAgo(24) },
  { id: "CRM-1004", name: "Layla Noor", company: "Orion Health", revenue: 64800, stage: "Qualified", status: "At Risk", priority: "Low", aiScore: 74, country: "Kuwait", lastContact: hoursAgo(72) },
  { id: "CRM-1005", name: "Daniel Carter", company: "Skyline Dynamics", revenue: 142000, stage: "Lead", status: "Pending", priority: "Medium", aiScore: 79, country: "Bahrain", lastContact: hoursAgo(6) },
];

const makeSeed = (): Customer[] =>
  rawSeed().map((c, i) => ({
    ...c,
    aiScore: scoreFor(c.stage, c.status, c.priority),
    email: c.name.toLowerCase().replace(/[^a-z]+/g, ".") + "@example.com",
    phone: "",
    followUp: localDay(new Date(Date.now() + (i - 1) * 86400000)),
    notes: [],
    tasks: [],
  }));

const normalize = (c: Customer): Customer => ({
  ...c,
  email: c.email ?? "",
  phone: c.phone ?? "",
  followUp: c.followUp ?? "",
  notes: c.notes ?? [],
  tasks: c.tasks ?? [],
});

const parseCsv = (t: string) => {
  const rows: string[][] = [];
  let r: string[] = [];
  let f = "";
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') { f += '"'; i++; } else q = false;
      } else f += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { r.push(f); f = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      r.push(f); f = "";
      if (r.some((x) => x)) rows.push(r);
      r = [];
    } else f += ch;
  }
  r.push(f);
  if (r.some((x) => x)) rows.push(r);
  return rows;
};

function loadCustomers(): Customer[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return makeSeed();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalize) : makeSeed();
  } catch {
    return makeSeed();
  }
}

function persistCustomers(list: Customer[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked */
  }
}

const stageStyles: Record<Stage, string> = {
  Lead: "border-sky-500/20 bg-sky-500/10 text-sky-300",
  Qualified: "border-violet-500/20 bg-violet-500/10 text-violet-300",
  Proposal: "border-cyan-500/20 bg-cyan-500/10 text-cyan-300",
  Negotiation: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  Won: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
};

const statusStyles: Record<Status, string> = {
  Active: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  Pending: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  "At Risk": "border-rose-500/20 bg-rose-500/10 text-rose-300",
};

const priorityStyles: Record<Priority, string> = {
  High: "border-rose-500/20 bg-rose-500/10 text-rose-300",
  Medium: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  Low: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
};

const emptyForm: FormState = {
  name: "",
  company: "",
  revenue: "",
  stage: "Lead",
  status: "Pending",
  priority: "Medium",
  country: "",
  email: "",
  phone: "",
  followUp: "",
};

const inputCls =
  "h-11 w-full rounded-2xl border border-white/10 bg-[#0b1220]/80 px-4 text-sm text-white outline-none transition-all placeholder:text-zinc-500 focus:border-cyan-400/40";

const StatCard = memo(function StatCard({
  title,
  value,
  sub,
}: {
  title: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-2xl transition-all duration-500 hover:-translate-y-1 hover:border-cyan-400/20">
      <div className="text-sm text-zinc-400">{title}</div>
      <div className="mt-3 text-3xl font-black tracking-tight text-white">{value}</div>
      <div className="mt-2 text-xs text-zinc-500">{sub}</div>
    </div>
  );
});

function CRMPageInner() {
  const [customers, setCustomers] = useState<Customer[]>(() => loadCustomers());
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<"All" | Stage>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | Status>("All");
  const [sortBy, setSortBy] = useState<SortKey>("aiScore");
  const [page, setPage] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  const [view, setView] = useState<"table" | "board">("table");
  const [selected, setSelected] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [todayStr] = useState(() => localDay());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [taskText, setTaskText] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  useEffect(() => {
    if (hydrated) persistCustomers(customers);
  }, [customers, hydrated]);

  useEffect(() => {
    const t = window.setTimeout(() => setPage(0), 0);
    return () => window.clearTimeout(t);
  }, [search, stageFilter, statusFilter, sortBy]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      const match =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q);
      return (
        match &&
        (stageFilter === "All" || c.stage === stageFilter) &&
        (statusFilter === "All" || c.status === statusFilter) &&
        (!overdueOnly || (c.stage !== "Won" && !!c.followUp && c.followUp < localDay()))
      );
    });
    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "revenue":
          return b.revenue - a.revenue;
        case "lastContact":
          return new Date(b.lastContact).getTime() - new Date(a.lastContact).getTime();
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return b.aiScore - a.aiScore;
      }
    });
  }, [customers, search, stageFilter, statusFilter, sortBy, overdueOnly]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const metrics = useMemo(() => {
    const total = customers.length;
    const pipeline = customers.reduce((s, c) => s + c.revenue, 0);
    const won = customers.filter((c) => c.stage === "Won");
    const wonValue = won.reduce((s, c) => s + c.revenue, 0);
    const atRisk = customers.filter((c) => c.status === "At Risk").length;
    const avg = total ? Math.round(customers.reduce((s, c) => s + c.aiScore, 0) / total) : 0;
    const winRate = total ? Math.round((won.length / total) * 100) : 0;
    const open = customers.filter((c) => c.stage !== "Won").length;
    const forecast = customers.filter((c) => c.stage !== "Won").reduce((s, c) => s + c.revenue * PROB[c.stage], 0);
    const today = todayStr;
    const overdue = customers.filter((c) => c.stage !== "Won" && c.followUp && c.followUp < today).length;
    return { total, pipeline, wonValue, atRisk, avg, winRate, open, forecast, overdue };
  }, [customers, todayStr]);

  const stageStats = useMemo(
    () =>
      STAGES.map((s) => {
        const items = customers.filter((c) => c.stage === s);
        return {
          stage: s,
          count: items.length,
          value: items.reduce((sum, c) => sum + c.revenue, 0),
          share: customers.length ? Math.round((items.length / customers.length) * 100) : 0,
        };
      }),
    [customers]
  );

  const insights = useMemo(() => {
    const out: string[] = [];
    const openDeals = customers.filter((c) => c.stage !== "Won");
    const top = [...openDeals].sort((a, b) => b.aiScore - a.aiScore)[0];
    if (top) out.push("Highest-probability open deal: " + top.company + " (" + top.aiScore + "% AI score, " + money(top.revenue) + ").");
    const neg = customers.filter((c) => c.stage === "Negotiation");
    if (neg.length) out.push(neg.length + " deal(s) in negotiation worth " + money(neg.reduce((s, c) => s + c.revenue, 0)) + ".");
    const risky = customers.filter((c) => c.status === "At Risk");
    if (risky.length) out.push("Churn risk: " + risky.map((c) => c.company).join(", ") + ".");
    const stale = customers.filter((c) => c.stage !== "Won" && nowMs - new Date(c.lastContact).getTime() > 3 * 86400000);
    if (stale.length) out.push(stale.length + " open account(s) not contacted for over 3 days.");
    const today = todayStr;
    const late = customers.filter((c) => c.stage !== "Won" && c.followUp && c.followUp < today);
    if (late.length) out.push("Overdue follow-up: " + late.map((c) => c.name).join(", ") + ".");
    if (!out.length) out.push("Add customers to generate insights.");
    return out;
  }, [customers, todayStr, nowMs]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEdit = (c: Customer) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      company: c.company,
      revenue: String(c.revenue),
      stage: c.stage,
      status: c.status,
      priority: c.priority,
      country: c.country,
      email: c.email,
      phone: c.phone,
      followUp: c.followUp,
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => setShowModal(false);

  const handleSave = () => {
    const name = form.name.trim();
    const company = form.company.trim();
    const revenue = Number(form.revenue || 0);
    if (!name || !company) {
      setError("Name and company are required.");
      return;
    }
    if (!Number.isFinite(revenue) || revenue < 0) {
      setError("Revenue must be a valid non-negative number.");
      return;
    }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    const dup = customers.find(
      (c) =>
        c.id !== editingId &&
        ((form.email.trim() && c.email.toLowerCase() === form.email.trim().toLowerCase()) ||
          (c.name.toLowerCase() === name.toLowerCase() && c.company.toLowerCase() === company.toLowerCase()))
    );
    if (dup && !window.confirm("Possible duplicate of " + dup.name + " (" + dup.id + "). Save anyway?")) return;
    const aiScore = scoreFor(form.stage, form.status, form.priority);
    const country = form.country.trim() || "-";
    if (editingId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editingId
            ? { ...c, name, company, revenue, stage: form.stage, status: form.status, priority: form.priority, country, aiScore, email: form.email.trim(), phone: form.phone.trim(), followUp: form.followUp }
            : c
        )
      );
    } else {
      setCustomers((prev) => {
        const next = prev.reduce((m, c) => Math.max(m, Number(c.id.replace("CRM-", "")) || 0), 1000) + 1;
        const created: Customer = {
          id: "CRM-" + next,
          name,
          company,
          revenue,
          stage: form.stage,
          status: form.status,
          priority: form.priority,
          country,
          aiScore,
          lastContact: new Date().toISOString(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          followUp: form.followUp,
          notes: [],
          tasks: [],
        };
        return [created, ...prev];
      });
    }
    closeModal();
  };

  const handleDelete = (id: string) => {
    if (!window.confirm("Delete this customer?")) return;
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setSelected((s) => s.filter((x) => x !== id));
  };

  const changeStage = useCallback((id: string, stage: Stage) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, stage, aiScore: scoreFor(stage, c.status, c.priority) } : c
      )
    );
  }, []);

  const markContacted = useCallback((id: string) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lastContact: new Date().toISOString() } : c))
    );
  }, []);

  const exportCsv = () => {
    const head = ["ID", "Name", "Company", "Revenue", "Stage", "Status", "Priority", "AI Score", "Country", "Last Contact", "Email", "Phone", "Follow-up"];
    const esc = (v: string | number) => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = filtered.map((c) =>
      [c.id, c.name, c.company, c.revenue, c.stage, c.status, c.priority, c.aiScore, c.country, c.lastContact, c.email, c.phone, c.followUp].map(esc).join(",")
    );
    const blob = new Blob([[head.map(esc).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "crm-customers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDetailId(null);
        setShowModal(false);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const detail = customers.find((c) => c.id === detailId);
  const allVisibleSelected = visible.length > 0 && visible.every((c) => selected.includes(c.id));

  const toggleSel = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const toggleAll = () =>
    setSelected((s) =>
      allVisibleSelected ? s.filter((id) => !visible.some((c) => c.id === id)) : [...new Set([...s, ...visible.map((c) => c.id)])]
    );

  const bulkDelete = () => {
    if (!window.confirm("Delete " + selected.length + " customer(s)?")) return;
    setCustomers((prev) => prev.filter((c) => !selected.includes(c.id)));
    setSelected([]);
  };

  const bulkStage = (stage: Stage) => {
    setCustomers((prev) =>
      prev.map((c) => (selected.includes(c.id) ? { ...c, stage, aiScore: scoreFor(stage, c.status, c.priority) } : c))
    );
    setSelected([]);
  };

  const addNote = (id: string) => {
    const text = noteText.trim();
    if (!text) return;
    const now = new Date().toISOString();
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, lastContact: now, notes: [{ id: String(Date.now()), text, at: now }, ...c.notes] } : c
      )
    );
    setNoteText("");
  };

  const setFollowUp = (id: string, followUp: string) =>
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, followUp } : c)));

  const importCsv = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result || "").replace(/^\uFEFF/, ""));
      if (rows.length < 2) {
        window.alert("No data rows found in this CSV.");
        return;
      }
      const h = rows[0].map((x) => x.trim().toLowerCase());
      const col = (r: string[], k: string) => (r[h.indexOf(k)] ?? "").trim();
      const pick = <T extends string>(v: string, all: T[], d: T): T =>
        all.find((a) => a.toLowerCase() === v.toLowerCase()) ?? d;
      let n = customers.reduce((m, c) => Math.max(m, Number(c.id.replace("CRM-", "")) || 0), 1000);
      const added: Customer[] = [];
      rows.slice(1).forEach((r) => {
        const name = col(r, "name");
        const company = col(r, "company");
        if (!name || !company) return;
        const stage = pick(col(r, "stage"), STAGES, "Lead");
        const status = pick(col(r, "status"), STATUSES, "Pending");
        const priority = pick(col(r, "priority"), PRIORITIES, "Medium");
        const revenue = Math.max(0, Number(col(r, "revenue").replace(/[^0-9.]/g, "")) || 0);
        n++;
        added.push({
          id: "CRM-" + n, name, company, revenue, stage, status, priority,
          aiScore: scoreFor(stage, status, priority),
          country: col(r, "country") || "-",
          lastContact: new Date().toISOString(),
          email: col(r, "email"), phone: col(r, "phone"), followUp: col(r, "follow-up"), notes: [], tasks: [],
        });
      });
      setCustomers((prev) => [...added, ...prev]);
      window.alert(added.length + " customer(s) imported.");
    };
    reader.readAsText(file);
  };

  const patchTasks = (id: string, fn: (t: Task[]) => Task[]) =>
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, tasks: fn(c.tasks) } : c)));

  const addTask = (id: string) => {
    const title = taskText.trim();
    if (!title) return;
    patchTasks(id, (t) => [{ id: String(Date.now()), title, due: taskDue, done: false }, ...t]);
    setTaskText("");
    setTaskDue("");
  };

  const toggleTask = (id: string, tid: string) =>
    patchTasks(id, (t) => t.map((x) => (x.id === tid ? { ...x, done: !x.done } : x)));

  const delTask = (id: string, tid: string) => patchTasks(id, (t) => t.filter((x) => x.id !== tid));

  const backupJson = () => {
    const blob = new Blob([JSON.stringify(customers, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "crm-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const restoreJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data)) throw new Error("not a list");
        if (!window.confirm("Replace all current data with " + data.length + " customer(s) from this backup?")) return;
        setCustomers(data.map(normalize));
      } catch {
        window.alert("This file is not a valid CRM backup.");
      }
    };
    reader.readAsText(file);
  };

  const resetDemo = () => {
    if (!window.confirm("Reset all CRM data to demo data?")) return;
    setCustomers(makeSeed());
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050816] text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.12),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(139,92,246,0.12),transparent_24%)]" />

      <div className="relative z-10 px-4 py-2 md:px-6 md:py-3 xl:px-8 xl:py-4">
        <div className="mx-auto max-w-[1900px] space-y-5">
          <section className="relative overflow-hidden rounded-[38px] border border-white/10 bg-white/[0.04] px-6 py-3 backdrop-blur-2xl md:px-8 md:py-4">
            <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="max-w-3xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-cyan-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
                  AI CRM Intelligence Active
                </div>
                <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">CRM Dashboard</h1>
                <p className="mt-1 max-w-2xl text-sm leading-5 text-zinc-400 md:text-sm">
                  Customer pipeline, deal tracking and engagement insights. Data is stored offline in this browser.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={openAdd} className="rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-3 text-sm font-bold text-white transition hover:opacity-90">
                  + New Customer
                </button>
                <button type="button" onClick={exportCsv} className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08]">
                  Export CSV
                </button>
                <label className="cursor-pointer rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08]">
                  Import CSV
                  <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { importCsv(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <button type="button" onClick={resetDemo} className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-400 transition hover:bg-white/[0.08]">
                  Reset Demo
                </button>
                <button type="button" onClick={backupJson} className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08]">
                  Backup
                </button>
                <label className="cursor-pointer rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08]">
                  Restore
                  <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { restoreJson(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {hydrated ? (
              <>
                <StatCard title="Total Pipeline" value={money(metrics.pipeline)} sub={metrics.total + " customers"} />
                <StatCard title="Won Revenue" value={money(metrics.wonValue)} sub={"Win rate " + metrics.winRate + "%"} />
                <StatCard title="Open Opportunities" value={String(metrics.open)} sub={metrics.atRisk + " at risk"} />
                <StatCard title="Avg AI Score" value={metrics.avg + "%"} sub="Across all customers" />
                <StatCard title="Weighted Forecast" value={money(metrics.forecast)} sub="Open deals x stage probability" />
                <StatCard title="Overdue Follow-ups" value={String(metrics.overdue)} sub="Open accounts past follow-up date" />
              </>
            ) : (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-36 animate-pulse rounded-[30px] border border-white/10 bg-white/[0.03]" />
              ))
            )}
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-[32px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-2xl">
              <h2 className="text-2xl font-black text-white">Pipeline Intelligence</h2>
              <p className="mt-1 mb-6 text-sm text-zinc-400">Customers and value per stage</p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-5">
                {stageStats.map((s) => (
                  <div key={s.stage} className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-400/20 hover:bg-white/[0.05]">
                    <div className="text-xs uppercase tracking-wider text-zinc-500">{s.stage}</div>
                    <div className="mt-3 text-3xl font-black text-white">{s.count}</div>
                    <div className="mt-1 text-xs text-emerald-300">{money(s.value)}</div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-violet-500" style={{ width: s.share + "%" }} />
                    </div>
                    <div className="mt-2 text-xs text-zinc-500">{s.share}% of customers</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[32px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-2xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">AI Insights</h2>
                  <p className="mt-1 text-sm text-zinc-400">Generated from your data</p>
                </div>
                <div className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">LIVE</div>
              </div>
              <div className="space-y-3">
                {insights.map((t, i) => (
                  <div key={i} className="flex gap-3 rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <div className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.8)]" />
                    <p className="text-sm leading-6 text-zinc-300">{t}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-[32px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-2xl">
            <h2 className="text-2xl font-black text-white">Revenue by Region</h2>
            <div className="mt-5 space-y-3">
              {(() => {
                const m = new Map<string, number>();
                customers.forEach((c) => m.set(c.country, (m.get(c.country) || 0) + c.revenue));
                const rows = [...m.entries()].sort((a, b) => b[1] - a[1]);
                const max = rows[0]?.[1] || 1;
                return rows.map(([k, v]) => (
                  <div key={k} className="flex items-center gap-3 text-sm">
                    <span className="w-28 shrink-0 text-zinc-400">{k}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500" style={{ width: (v / max) * 100 + "%" }} />
                    </div>
                    <span className="w-24 text-right text-emerald-300">{money(v)}</span>
                  </div>
                ));
              })()}
            </div>
          </section>

          <section className="rounded-[32px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-2xl">
            <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-3xl font-black text-white">Customer Intelligence Matrix</h2>
                <p className="mt-1 text-sm text-zinc-400">{filtered.length} result(s)</p>
              </div>
              <div className="flex flex-col gap-3 md:flex-row">
                <div className="flex h-11 shrink-0 overflow-hidden rounded-2xl border border-white/10 text-sm font-semibold">
                  {(["table", "board"] as const).map((v) => (
                    <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={cn("px-4", view === v ? "bg-cyan-500/20 text-cyan-300" : "text-zinc-400 hover:bg-white/[0.06]")}>
                      {v === "table" ? "Table" : "Board"}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setOverdueOnly((v) => !v)} aria-pressed={overdueOnly} className={cn("h-11 shrink-0 whitespace-nowrap rounded-2xl border px-4 text-sm font-semibold", overdueOnly ? "border-rose-400/30 bg-rose-500/15 text-rose-300" : "border-white/10 text-zinc-400 hover:bg-white/[0.06]")}>
                  Overdue only
                </button>
                <input aria-label="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers..." className={inputCls} />
                <select aria-label="Stage filter" value={stageFilter} onChange={(e) => setStageFilter(e.target.value as "All" | Stage)} className={inputCls}>
                  <option value="All">All Stages</option>
                  {STAGES.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
                <select aria-label="Status filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "All" | Status)} className={inputCls}>
                  <option value="All">All Status</option>
                  {STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
                <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className={inputCls}>
                  <option value="aiScore">AI Score</option>
                  <option value="revenue">Revenue</option>
                  <option value="lastContact">Last Contact</option>
                  <option value="name">Name</option>
                </select>
              </div>
            </div>

            {view === "board" ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                {STAGES.map((s) => {
                  const items = filtered.filter((c) => c.stage === s);
                  return (
                    <div
                      key={s}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const id = e.dataTransfer.getData("text/plain");
                        if (id) changeStage(id, s);
                      }}
                      className="min-h-[220px] rounded-[24px] border border-white/10 bg-white/[0.03] p-3"
                    >
                      <div className="mb-3 flex items-center justify-between px-1 text-xs font-bold text-zinc-400">
                        <span>{s} ({items.length})</span>
                        <span className="text-emerald-300">{money(items.reduce((sum, c) => sum + c.revenue, 0))}</span>
                      </div>
                      <div className="space-y-3">
                        {items.map((c) => (
                          <div
                            key={c.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                            onClick={() => setDetailId(c.id)}
                            className="cursor-grab rounded-2xl border border-white/10 bg-[#0b1220]/80 p-3 hover:border-cyan-400/30"
                          >
                            <div className="text-sm font-semibold text-white">{c.company}</div>
                            <div className="text-xs text-zinc-500">{c.name}</div>
                            <div className="mt-2 flex items-center justify-between text-xs">
                              <span className="font-semibold text-emerald-300">{money(c.revenue)}</span>
                              <span className={cn("rounded-full border px-2 py-0.5 font-bold", statusStyles[c.status])}>{c.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
            <>
            {selected.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-200">
                <span>{selected.length} selected</span>
                <select aria-label="Move selected to stage" value="" onChange={(e) => e.target.value && bulkStage(e.target.value as Stage)} className="rounded-xl border border-white/10 bg-[#0b1220] px-3 py-1.5 text-xs text-white">
                  <option value="">Move to stage...</option>
                  {STAGES.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
                <button type="button" onClick={bulkDelete} className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300">Delete</button>
                <button type="button" onClick={() => setSelected([])} className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-zinc-300">Clear</button>
              </div>
            )}
            <div className="overflow-hidden rounded-[30px] border border-white/10">
              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse">
                  <thead className="bg-white/[0.04]">
                    <tr>
                      <th className="px-5 py-4">
                        <input type="checkbox" aria-label="Select all on this page" checked={allVisibleSelected} onChange={toggleAll} />
                      </th>
                      {["Customer", "Company", "Revenue", "Stage", "Status", "Priority", "AI Score", "Region", "Last Contact", "Follow-up", "Actions"].map((h) => (
                        <th key={h} className="whitespace-nowrap px-5 py-4 text-left text-xs font-black uppercase tracking-wider text-zinc-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((c) => (
                      <tr key={c.id} className="border-t border-white/5 transition hover:bg-white/[0.03]">
                        <td className="px-5 py-4">
                          <input type="checkbox" aria-label={"Select " + c.name} checked={selected.includes(c.id)} onChange={() => toggleSel(c.id)} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <button type="button" onClick={() => setDetailId(c.id)} className="text-left font-semibold text-white hover:text-cyan-300">{c.name}</button>
                            <span className="mt-1 text-xs text-zinc-500">{c.id}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-zinc-300">{c.company}</td>
                        <td className="px-5 py-4 text-sm font-semibold text-emerald-300">{money(c.revenue)}</td>
                        <td className="px-5 py-4">
                          <select
                            aria-label={"Stage for " + c.name}
                            value={c.stage}
                            onChange={(e) => changeStage(c.id, e.target.value as Stage)}
                            className={cn("rounded-full border bg-transparent px-3 py-1 text-xs font-bold outline-none", stageStyles[c.stage])}
                          >
                            {STAGES.map((s) => (<option key={s} value={s} className="bg-[#0b1220] text-white">{s}</option>))}
                          </select>
                        </td>
                        <td className="px-5 py-4">
                          <span className={cn("inline-flex rounded-full border px-3 py-1 text-xs font-bold", statusStyles[c.status])}>{c.status}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={cn("inline-flex rounded-full border px-3 py-1 text-xs font-bold", priorityStyles[c.priority])}>{c.priority}</span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-white/10">
                              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-violet-500" style={{ width: c.aiScore + "%" }} />
                            </div>
                            <span className="text-sm text-cyan-300">{c.aiScore}%</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-zinc-400">{c.country}</td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-zinc-500">{timeAgo(c.lastContact)}</td>
                        <td className={cn("whitespace-nowrap px-5 py-4 text-sm", c.stage !== "Won" && c.followUp && c.followUp < localDay() ? "font-semibold text-rose-300" : "text-zinc-400")}>
                          {c.followUp || "-"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <div className="flex gap-2">
                            <button type="button" onClick={() => markContacted(c.id)} className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06]">Contacted</button>
                            <button type="button" onClick={() => openEdit(c)} className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20">Edit</button>
                            <button type="button" onClick={() => handleDelete(c.id)} className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!visible.length && (
                      <tr>
                        <td colSpan={12} className="px-5 py-16 text-center text-sm text-zinc-500">
                          {hydrated ? "No customer records found." : "Loading..."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between text-sm text-zinc-400">
              <span>Page {safePage + 1} of {pageCount}</span>
              <div className="flex gap-2">
                <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="rounded-xl border border-white/10 px-4 py-2 disabled:opacity-40">Prev</button>
                <button type="button" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)} className="rounded-xl border border-white/10 px-4 py-2 disabled:opacity-40">Next</button>
              </div>
            </div>
            </>
            )}
          </section>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-[32px] border border-white/10 bg-[#07111d] p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between">
              <h2 className="text-2xl font-black text-white">{editingId ? "Edit Customer" : "New Customer"}</h2>
              <button type="button" onClick={closeModal} aria-label="Close" className="rounded-xl border border-white/10 px-3 py-1.5 text-zinc-300 hover:bg-white/[0.06]">X</button>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <input className={inputCls} placeholder="Customer name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className={inputCls} placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              <input className={inputCls} type="number" min="0" placeholder="Revenue (USD)" value={form.revenue} onChange={(e) => setForm({ ...form, revenue: e.target.value })} />
              <input className={inputCls} placeholder="Country / Region" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
              <select className={inputCls} value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}>
                {STAGES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>
                {STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>
              <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                {PRIORITIES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>
              <input className={inputCls} type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input className={inputCls} type="tel" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <label className="flex items-center gap-3 whitespace-nowrap text-sm text-zinc-400">
                Follow-up
                <input className={inputCls} type="date" value={form.followUp} onChange={(e) => setForm({ ...form, followUp: e.target.value })} />
              </label>
              <div className="flex h-11 items-center rounded-2xl border border-white/10 px-4 text-sm text-zinc-400">
                AI Score: {scoreFor(form.stage, form.status, form.priority)}%
              </div>
            </div>
            {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={closeModal} className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-zinc-300 hover:bg-white/[0.06]">Cancel</button>
              <button type="button" onClick={handleSave} className="rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-3 text-sm font-bold text-white hover:opacity-90">Save</button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={() => setDetailId(null)}>
          <aside className="h-full w-full max-w-md overflow-y-auto border-l border-white/10 bg-[#07111d] p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-white">{detail.name}</h2>
                <p className="text-sm text-zinc-400">{detail.company} - {detail.country}</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setDetailId(null)} className="rounded-xl border border-white/10 px-3 py-1.5 text-zinc-300 hover:bg-white/[0.06]">X</button>
            </div>
            <div className="mt-5 space-y-2 text-sm text-zinc-300">
              <div>Email: {detail.email ? <a className="text-cyan-300 hover:underline" href={"mailto:" + detail.email}>{detail.email}</a> : "-"}</div>
              <div>Phone: {detail.phone ? <a className="text-cyan-300 hover:underline" href={"tel:" + detail.phone}>{detail.phone}</a> : "-"}</div>
              <div>Deal value: <span className="font-semibold text-emerald-300">{money(detail.revenue)}</span> - {detail.stage} ({Math.round(PROB[detail.stage] * 100)}% probability)</div>
              <label className="flex items-center gap-3">
                Follow-up
                <input type="date" value={detail.followUp} onChange={(e) => setFollowUp(detail.id, e.target.value)} className="h-9 rounded-xl border border-white/10 bg-[#0b1220]/80 px-3 text-white outline-none" />
              </label>
            </div>
            {detail.email && (
              <a
                className="mt-4 inline-block rounded-2xl border border-cyan-400/20 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-500/20"
                href={"mailto:" + detail.email + "?subject=" + encodeURIComponent("Following up - " + detail.company) + "&body=" + encodeURIComponent("Hi " + detail.name.split(" ")[0] + ",\n\nJust following up on our discussion about " + detail.company + ". Do you have time this week to talk next steps?\n\nBest regards")}
              >
                Send follow-up email
              </a>
            )}
            <h3 className="mt-6 text-sm font-bold text-white">Tasks</h3>
            <div className="mt-2 flex gap-2">
              <input value={taskText} onChange={(e) => setTaskText(e.target.value)} placeholder="New task..." className="h-9 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b1220]/80 px-3 text-sm text-white outline-none placeholder:text-zinc-500" />
              <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="h-9 rounded-xl border border-white/10 bg-[#0b1220]/80 px-2 text-sm text-white outline-none" />
              <button type="button" onClick={() => addTask(detail.id)} className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 text-sm font-semibold text-cyan-300">Add</button>
            </div>
            <ul className="mt-3 space-y-2">
              {detail.tasks.length === 0 && <li className="text-sm text-zinc-500">No tasks yet.</li>}
              {detail.tasks.map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-sm text-zinc-300">
                  <input type="checkbox" checked={t.done} onChange={() => toggleTask(detail.id, t.id)} aria-label={"Done: " + t.title} />
                  <span className={cn("flex-1", t.done && "text-zinc-500 line-through")}>{t.title}</span>
                  <span className={cn("text-xs", !t.done && t.due && t.due < localDay() ? "text-rose-300" : "text-zinc-500")}>{t.due}</span>
                  <button type="button" aria-label="Delete task" onClick={() => delTask(detail.id, t.id)} className="text-xs text-rose-300">x</button>
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-sm font-bold text-white">Log activity</h3>
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} rows={3} placeholder="Call summary, meeting notes, next step..." className="mt-2 w-full rounded-2xl border border-white/10 bg-[#0b1220]/80 p-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-cyan-400/40" />
            <button type="button" onClick={() => addNote(detail.id)} className="mt-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-sm font-bold text-white hover:opacity-90">Add note</button>
            <ol className="mt-6 space-y-3 border-l border-white/10 pl-4">
              {detail.notes.length === 0 && <li className="text-sm text-zinc-500">No activity logged yet.</li>}
              {detail.notes.map((n) => (
                <li key={n.id} className="text-sm text-zinc-300">
                  <div className="text-xs text-zinc-500">{timeAgo(n.at)}</div>
                  {n.text}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </main>
  );
}

export default function CRMPage() {
  return (
    <Suspense fallback={null}>
      <CRMPageInner />
    </Suspense>
  );
}
