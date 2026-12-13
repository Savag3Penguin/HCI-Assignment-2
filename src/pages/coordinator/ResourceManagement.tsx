import { Boxes, Plus, RefreshCw, Search, Sparkles, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal, SelectField, TextInput } from "../../components/ui";
import { useAppState } from "../../state/AppState";

const categories = ["Rescue boats", "Rescue vehicles", "Evacuation transport", "Life jackets", "Medical equipment", "Food supplies", "Drinking water", "Communication equipment", "Emergency power equipment", "Other rescue equipment"];

export default function ResourceManagement() {
  const state = useAppState();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [availability, setAvailability] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [modal, setModal] = useState<"add" | "allocate" | "edit" | null>(null);
  const [incidentId, setIncidentId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState({ name: "", category: categories[0], quantity: "1", location: "", condition: "Operational", notes: "" });
  const resource = state.resources.find((item) => item.id === selected);
  const filtered = useMemo(() => state.resources.filter((item) => (`${item.id} ${item.name}`.toLowerCase().includes(search.toLowerCase())) && (category === "All" || (item.category ?? item.type) === category) && (availability === "All" || (availability === "Available" ? item.available > 0 : item.available === 0))), [state.resources, search, category, availability]);
  const total = state.resources.reduce((sum, item) => sum + item.quantity, 0);
  const available = state.resources.reduce((sum, item) => sum + item.available, 0);
  const allocated = state.resources.reduce((sum, item) => sum + (item.allocated ?? 0), 0);
  const maintenance = state.resources.filter((item) => item.condition === "Maintenance").length;
  const low = state.resources.filter((item) => item.available / item.quantity < 0.25).length;

  const add = () => {
    const count = Number(form.quantity);
    if (!form.name.trim() || !form.location.trim() || !Number.isInteger(count) || count < 0) { setFeedback("Enter a name, storage location and valid non-negative quantity."); return; }
    state.addResource({ name: form.name, type: form.category, category: form.category, quantity: count, available: count, allocated: 0, unavailable: 0, location: form.location, condition: form.condition as "Operational", reusable: !["Food supplies", "Drinking water"].includes(form.category), notes: form.notes });
    setModal(null); setFeedback("Resource registered successfully.");
  };
  const allocate = () => {
    if (!resource || !incidentId) { setFeedback("Select an incident."); return; }
    const result = state.allocateResource(incidentId, resource.id, Number(quantity));
    setFeedback(result.message); if (result.ok) setModal(null);
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Resource Management" }]} />
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-950">Resource Management</h1><p className="mt-1 text-sm text-slate-500">Monitor and manage emergency response resources.</p></div><div className="flex gap-2"><Button variant="secondary" icon={Sparkles} onClick={() => navigate("/app/coordinator/future/resource-allocation")}>Quantum-Assisted Allocation</Button><Button variant="secondary" icon={RefreshCw} onClick={() => setFeedback("Inventory synchronized with the prototype dataset.")}>Refresh Inventory</Button><Button icon={Plus} onClick={() => setModal("add")}>Add Resource</Button></div></div>
      {feedback && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-700">{feedback}</div>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[["Total inventory units", total], ["Available units", available], ["Allocated units", allocated], ["Under maintenance", maintenance], ["Low-stock categories", low]].map(([label, value]) => <Card key={label} className="p-4"><div className="text-2xl font-bold">{value}</div><div className="mt-1 text-xs font-semibold text-slate-600">{label}</div></Card>)}</div>
      <Card className="p-4"><div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]"><label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search resource ID or name" className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500" /></label><SelectField value={category} onChange={(e) => setCategory(e.target.value)}><option>All</option>{[...new Set(state.resources.map((item) => item.category ?? item.type))].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField value={availability} onChange={(e) => setAvailability(e.target.value)}><option>All</option><option>Available</option><option>Unavailable</option></SelectField></div></Card>
      <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><th className="px-4 py-3">Resource</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Storage location</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Available</th><th className="px-4 py-3">Allocated</th><th className="px-4 py-3">Condition</th><th className="px-4 py-3">Updated</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((item) => <tr key={item.id} className="text-xs hover:bg-blue-50/30"><td className="px-4 py-3"><div className="font-bold">{item.id}</div><div className="mt-0.5 text-slate-500">{item.name}</div></td><td className="px-4 py-3">{item.category ?? item.type}</td><td className="px-4 py-3">{item.location}</td><td className="px-4 py-3 font-bold">{item.quantity}</td><td className={`px-4 py-3 font-bold ${item.available / item.quantity < 0.25 ? "text-red-600" : "text-green-700"}`}>{item.available}</td><td className="px-4 py-3">{item.allocated ?? 0}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 font-bold ${item.condition === "Operational" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{item.condition}</span></td><td className="px-4 py-3 text-slate-500">{item.lastUpdatedAt ? new Date(item.lastUpdatedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) : "—"}</td><td className="px-4 py-3"><div className="flex gap-2"><button onClick={() => setSelected(item.id)} className="font-bold text-blue-600">Details</button><button onClick={() => { setSelected(item.id); setModal("allocate"); }} className="font-bold text-slate-600">Allocate</button></div></td></tr>)}</tbody></table></div></Card>

      <Modal open={Boolean(selected) && !modal} title={resource?.name ?? "Resource details"} onClose={() => setSelected(null)}>
        {resource && <div><div className="grid grid-cols-2 gap-3">{[["Resource ID", resource.id], ["Category", resource.category ?? resource.type], ["Available", `${resource.available} / ${resource.quantity}`], ["Allocated", resource.allocated ?? 0], ["Condition", resource.condition], ["Location", resource.location]].map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-3"><div className="text-[10px] uppercase text-slate-400">{label}</div><div className="mt-1 text-xs font-bold text-slate-700">{value}</div></div>)}</div><div className="mt-4 text-xs font-bold text-slate-700">Active allocations</div><div className="mt-2 space-y-2">{state.resourceAllocations.filter((item) => item.resourceId === resource.id && item.status === "Active").map((item) => <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs"><span>{item.requestId} · {item.quantity} unit(s)</span><button onClick={() => { const result = state.releaseResource(item.id); setFeedback(result.message); }} className="font-bold text-blue-600">Release</button></div>)}</div><Button className="mt-5 w-full" onClick={() => setModal("allocate")}>Allocate Resource</Button></div>}
      </Modal>
      <Modal open={modal === "add"} title="Register resource" onClose={() => setModal(null)}><div className="space-y-4"><TextInput label="Resource name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><SelectField label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.map((item) => <option key={item}>{item}</option>)}</SelectField><TextInput label="Quantity" type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /><TextInput label="Storage location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /><SelectField label="Condition" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}><option>Operational</option><option>Maintenance</option><option>Unavailable</option></SelectField></div>{feedback && <div className="mt-3 text-xs text-red-600">{feedback}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button onClick={add}>Register Resource</Button></div></Modal>
      <Modal open={modal === "allocate"} title={`Allocate ${resource?.name ?? "resource"}`} onClose={() => setModal(null)}><SelectField label="Emergency incident" value={incidentId} onChange={(e) => setIncidentId(e.target.value)}><option value="">Select incident</option>{state.requests.filter((item) => !["Resolved", "Closed", "Cancelled"].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}</SelectField><TextInput className="mt-4" label={`Quantity (${resource?.available ?? 0} available)`} type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />{feedback && <div className="mt-3 text-xs font-semibold text-red-600">{feedback}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button onClick={allocate}>Confirm Allocation</Button></div></Modal>
    </div>
  );
}
