"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, num, td, th, tableWrap, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ORDER_KEY, PRODUCT_KEY, seedOrders, seedProducts } from "../data";
import type { Order, Product } from "../data";

const blank = { sku: "", name: "", category: "", price: "", cost: "", stock: "", reorder: "", active: true };
type Filter = "All" | "Active" | "Hidden" | "Low stock";

export default function ProductsPage() {
  const [products, setProducts] = useStore<Product[]>(PRODUCT_KEY, seedProducts);
  const [orders] = useStore<Order[]>(ORDER_KEY, seedOrders);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const m = (n: number) => money(settings.currency, n);
  const low = (p: Product) => p.stock <= p.reorder;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => {
      if (t && !`${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(t)) return false;
      if (filter === "Active") return p.active;
      if (filter === "Hidden") return !p.active;
      if (filter === "Low stock") return low(p);
      return true;
    });
  }, [products, q, filter]);

  const open = (p?: Product) => {
    setForm(
      p
        ? { sku: p.sku, name: p.name, category: p.category, price: String(p.price), cost: String(p.cost), stock: String(p.stock), reorder: String(p.reorder), active: p.active }
        : blank,
    );
    setEditing(p ? p.id : "new");
  };

  const save = () => {
    const price = parseFloat(form.price);
    const cost = parseFloat(form.cost || "0");
    const stock = parseInt(form.stock || "0", 10);
    const reorder = parseInt(form.reorder || "0", 10);
    if (!form.name.trim() || !(price >= 0) || !(cost >= 0) || !(stock >= 0) || !(reorder >= 0)) return;
    const sku = form.sku.trim();
    if (sku && products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== editing)) {
      window.alert("This SKU is already used by another product.");
      return;
    }
    const data = { sku, name: form.name.trim(), category: form.category.trim() || "General", price, cost, stock, reorder, active: form.active };
    if (editing === "new") {
      const id = nextId("P", products.map((p) => p.id));
      setProducts((prev) => [...prev, { id, ...data }]);
      logActivity("E-Commerce", `New product: ${data.name}`);
    } else {
      setProducts((prev) => prev.map((p) => (p.id === editing ? { ...p, ...data } : p)));
      logActivity("E-Commerce", `Product updated: ${data.name}`);
    }
    setEditing(null);
  };

  const remove = (p: Product) => {
    if (orders.some((o) => o.lines.some((l) => l.product === p.id))) {
      window.alert("This product appears in orders. Hide it instead of deleting.");
      return;
    }
    if (window.confirm(`Delete ${p.name}?`)) {
      logActivity("E-Commerce", `Product deleted: ${p.name}`);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    }
  };

  const set = (k: keyof typeof blank, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const stockValue = products.reduce((s, p) => s + p.stock * p.cost, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Products"
        desc="Catalog with price, cost, stock and reorder level. Orders reduce stock automatically."
        right={<button className={btnPrimary} onClick={() => open()}>+ New product</button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Products" value={products.length} sub={`${products.filter((p) => p.active).length} visible`} />
        <Stat label="Stock value" value={m(stockValue)} sub="stock x cost" />
        <Stat label="Low stock" value={products.filter((p) => low(p) && p.stock > 0).length} />
        <Stat label="Out of stock" value={products.filter((p) => p.stock <= 0).length} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search name, SKU or category..." value={q} onChange={(e) => setQ(e.target.value)} />
        {(["All", "Active", "Hidden", "Low stock"] as Filter[]).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Chip>
        ))}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Product</th><th className={th}>Category</th><th className={`${th} text-right`}>Price</th>
              <th className={`${th} text-right`}>Margin</th><th className={`${th} text-right`}>Stock</th><th className={th}>Status</th><th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className={td}><div className="font-semibold">{p.name}</div><div className="text-xs font-bold text-[#00682A]">{p.sku || p.id}</div></td>
                <td className={td}>{p.category}</td>
                <td className={`${td} text-right`}>{m(p.price)}</td>
                <td className={`${td} text-right`}>{p.price > 0 ? `${(((p.price - p.cost) / p.price) * 100).toFixed(0)}%` : "-"}</td>
                <td className={`${td} text-right font-semibold`}>{num(p.stock)}</td>
                <td className={td}>
                  {!p.active ? <Badge kind="mute">Hidden</Badge> : p.stock <= 0 ? <Badge kind="bad">Out of stock</Badge> : low(p) ? <Badge kind="warn">Low stock</Badge> : <Badge kind="ok">Active</Badge>}
                </td>
                <td className={td}>
                  <div className="flex gap-2">
                    <button className={btnGhost} onClick={() => open(p)}>Edit</button>
                    <button className={btnGhost} onClick={() => remove(p)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No products match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New product" : "Edit product"} onClose={() => setEditing(null)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="SKU"><input className={inputCls} value={form.sku} onChange={(e) => set("sku", e.target.value)} /></Field>
            <Field label="Category"><input className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)} /></Field>
            <Field label="Selling price"><input type="number" min="0" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} /></Field>
            <Field label="Cost price"><input type="number" min="0" className={inputCls} value={form.cost} onChange={(e) => set("cost", e.target.value)} /></Field>
            <Field label="Stock on hand"><input type="number" min="0" className={inputCls} value={form.stock} onChange={(e) => set("stock", e.target.value)} /></Field>
            <Field label="Reorder level"><input type="number" min="0" className={inputCls} value={form.reorder} onChange={(e) => set("reorder", e.target.value)} /></Field>
          </div>
          <label className="mb-4 flex items-center gap-2 text-sm text-[#0B2E17]">
            <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Available for new orders
          </label>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button>
            <button className={btnPrimary} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
