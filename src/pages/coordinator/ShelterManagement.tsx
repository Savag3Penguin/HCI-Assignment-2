import { Building2, Plus, RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal, SelectField, TextInput } from "../../components/ui";
import { useAppState } from "../../state/AppState";

const facilities = ["Drinking water", "Food distribution", "Medical assistance", "Accessible facilities", "Electricity", "Sanitation", "Sleeping areas", "Family accommodation"];

function capacityLabel(occupancy: number, capacity: number) {
  const ratio = capacity ? occupancy / capacity : 0;
  if (ratio > 1) return "Over capacity";
  if (ratio === 1) return "Full capacity";
  if (ratio >= 0.9) return "Near capacity";
  if (ratio >= 0.7) return "Approaching capacity";
  return "Available capacity";
}

export default function ShelterManagement() {
  const state = useAppState();
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("All");
  const [capacityFilter, setCapacityFilter] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [modal, setModal] = useState<"add" | "occupancy" | "edit" | null>(null);
  const [feedback, setFeedback] = useState("");
  const [occupancy, setOccupancy] = useState("0");
  const [overConfirmed, setOverConfirmed] = useState(false);
  const [form, setForm] = useState({ name: "", area: "Shah Alam", capacity: "100", occupancy: "0", status: "Active", contact: "", facilities: ["Drinking water", "Sanitation"] as string[] });
  const shelter = state.shelters.find((item) => item.id === selected);
  const filtered = useMemo(() => state.shelters.filter((item) => (`${item.id} ${item.name}`.toLowerCase().includes(search.toLowerCase())) && (area === "All" || item.area === area) && (capacityFilter === "All" || (capacityFilter === "Available" ? item.occupancy < item.capacity : item.occupancy / item.capacity >= 0.9))), [state.shelters, search, area, capacityFilter]);
  const totalCapacity = state.shelters.reduce((sum, item) => sum + item.capacity, 0);
  const totalOccupancy = state.shelters.reduce((sum, item) => sum + item.occupancy, 0);

  const updateOccupancy = () => {
    if (!shelter) return;
    const value = Number(occupancy);
    if (!Number.isInteger(value) || value < 0) { setFeedback("Enter a valid non-negative occupancy."); return; }
    if (value > shelter.capacity && !overConfirmed) { setFeedback(`Reported occupancy exceeds capacity by ${value - shelter.capacity}. Confirm to preserve the actual count.`); return; }
    const result = state.updateShelter(shelter.id, { occupancy: value, status: value >= shelter.capacity ? "Full" : shelter.status === "Full" ? "Active" : shelter.status });
    setFeedback(result.message); if (result.ok) { setModal(null); setOverConfirmed(false); }
  };
  const add = () => {
    const cap = Number(form.capacity); const occ = Number(form.occupancy);
    if (!form.name.trim() || cap < 0 || occ < 0) { setFeedback("Enter a shelter name and valid non-negative capacity values."); return; }
    state.addShelter({ name: form.name, area: form.area, capacity: cap, occupancy: occ, status: form.status as "Active", facilities: form.facilities, contact: form.contact });
    setModal(null); setFeedback("Shelter registered.");
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Shelter Management" }]} />
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-950">Shelter Management</h1><p className="mt-1 text-sm text-slate-500">Monitor emergency shelter capacity, facilities and operational status.</p></div><div className="flex gap-2"><Button variant="secondary" icon={RefreshCw} onClick={() => setFeedback("Shelter information refreshed.")}>Refresh Information</Button><Button icon={Plus} onClick={() => setModal("add")}>Add Shelter</Button></div></div>
      {feedback && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-700">{feedback}</div>}
      <div className="grid gap-3 sm:grid-cols-5">{[["Active shelters", state.shelters.filter((item) => !["Closed", "Temporarily Unavailable"].includes(item.status)).length], ["Total capacity", totalCapacity.toLocaleString()], ["Current occupancy", totalOccupancy.toLocaleString()], ["Available spaces", Math.max(0, totalCapacity - totalOccupancy).toLocaleString()], ["Near capacity", state.shelters.filter((item) => item.occupancy / item.capacity >= 0.9).length]].map(([label, value]) => <Card key={label} className="p-4"><div className="text-2xl font-bold">{value}</div><div className="mt-1 text-xs font-semibold text-slate-600">{label}</div></Card>)}</div>
      <Card className="p-4"><div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]"><label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search shelter name or ID" className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500" /></label><SelectField value={area} onChange={(e) => setArea(e.target.value)}><option>All</option>{[...new Set(state.shelters.map((item) => item.area))].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField value={capacityFilter} onChange={(e) => setCapacityFilter(e.target.value)}><option>All</option><option>Available</option><option>Near capacity</option></SelectField></div></Card>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{filtered.map((item) => { const ratio = item.capacity ? item.occupancy / item.capacity : 0; const label = capacityLabel(item.occupancy, item.capacity); return <Card key={item.id} className="p-5"><div className="flex items-start justify-between"><div><div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{item.id} · {item.area}</div><div className="mt-1 text-sm font-bold text-slate-900">{item.name}</div></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${ratio >= 1 ? "bg-red-50 text-red-700" : ratio >= 0.9 ? "bg-orange-50 text-orange-700" : ratio >= 0.7 ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"}`}>{label}</span></div><div className="mt-5 flex items-end justify-between"><div><div className="text-2xl font-bold">{item.occupancy}</div><div className="text-xs text-slate-500">of {item.capacity} occupants</div></div><div className="text-xs font-bold text-slate-600">{Math.round(ratio * 100)}%</div></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${ratio >= 1 ? "bg-red-600" : ratio >= 0.9 ? "bg-orange-600" : ratio >= 0.7 ? "bg-amber-500" : "bg-green-600"}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div><div className="mt-4 flex flex-wrap gap-1">{item.facilities?.slice(0, 4).map((facility) => <span key={facility} className="rounded bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{facility}</span>)}</div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-xs font-semibold text-slate-600">{item.status}</span><div className="flex gap-2"><button onClick={() => setSelected(item.id)} className="text-xs font-bold text-blue-600">Details</button><button onClick={() => { setSelected(item.id); setOccupancy(String(item.occupancy)); setModal("occupancy"); }} className="text-xs font-bold text-slate-600">Update</button></div></div></Card>; })}</div>
      <div className="rounded-lg border border-slate-200 bg-white p-3 text-[11px] text-slate-500"><strong>Prototype capacity indicators:</strong> below 70% available · 70–89% approaching capacity · 90–99% near capacity · 100% full · above 100% over capacity.</div>

      <Modal open={Boolean(selected) && !modal} title={shelter?.name ?? "Shelter details"} onClose={() => setSelected(null)}>{shelter && <div><div className="grid grid-cols-2 gap-3">{[["Location", shelter.area], ["Status", shelter.status], ["Occupancy", `${shelter.occupancy} / ${shelter.capacity}`], ["Available spaces", Math.max(0, shelter.capacity - shelter.occupancy)], ["Contact", shelter.contact ?? "Not recorded"], ["Updated", shelter.lastUpdatedAt ? new Date(shelter.lastUpdatedAt).toLocaleString("en-MY") : "—"]].map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-3"><div className="text-[10px] uppercase text-slate-400">{label}</div><div className="mt-1 text-xs font-bold">{value}</div></div>)}</div><div className="mt-4 text-xs font-bold">Facilities</div><div className="mt-2 flex flex-wrap gap-2">{shelter.facilities?.map((item) => <span key={item} className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">{item}</span>)}</div><div className="mt-5 grid grid-cols-2 gap-2"><Button variant="secondary" onClick={() => setModal("occupancy")}>Update Occupancy</Button><Button onClick={() => setModal("edit")}>Edit Shelter</Button></div></div>}</Modal>
      <Modal open={modal === "occupancy"} title={`Update ${shelter?.name ?? "shelter"} occupancy`} onClose={() => { setModal(null); setOverConfirmed(false); }}><TextInput label={`Current occupancy (capacity ${shelter?.capacity ?? 0})`} type="number" min="0" value={occupancy} onChange={(e) => { setOccupancy(e.target.value); setOverConfirmed(false); }} />{feedback && <div className={`mt-3 rounded-lg p-3 text-xs ${Number(occupancy) > (shelter?.capacity ?? Infinity) ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"}`}>{feedback}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>{Number(occupancy) > (shelter?.capacity ?? Infinity) && !overConfirmed ? <Button variant="danger" onClick={() => setOverConfirmed(true)}>Confirm Over-Capacity Count</Button> : <Button onClick={updateOccupancy}>Save Occupancy</Button>}</div></Modal>
      <Modal open={modal === "add"} title="Register emergency shelter" onClose={() => setModal(null)}><div className="space-y-4"><TextInput label="Shelter name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><SelectField label="Location" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>{["Shah Alam", "Taman Sri Muda", "Klang", "Meru", "Kapar"].map((item) => <option key={item}>{item}</option>)}</SelectField><div className="grid grid-cols-2 gap-3"><TextInput label="Maximum capacity" type="number" min="0" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /><TextInput label="Current occupancy" type="number" min="0" value={form.occupancy} onChange={(e) => setForm({ ...form, occupancy: e.target.value })} /></div><TextInput label="Contact information" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /><div><div className="text-sm font-semibold text-slate-700">Available facilities</div><div className="mt-2 grid grid-cols-2 gap-2">{facilities.map((item) => <label key={item} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.facilities.includes(item)} onChange={(e) => setForm({ ...form, facilities: e.target.checked ? [...form.facilities, item] : form.facilities.filter((entry) => entry !== item) })} className="accent-blue-600" /> {item}</label>)}</div></div></div>{feedback && <div className="mt-3 text-xs text-red-600">{feedback}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button onClick={add}>Register Shelter</Button></div></Modal>
      <Modal open={modal === "edit"} title={`Edit ${shelter?.name ?? "shelter"}`} onClose={() => setModal(null)}>{shelter && <div><SelectField label="Operational status" value={shelter.status} onChange={(e) => { const result = state.updateShelter(shelter.id, { status: e.target.value as typeof shelter.status }); setFeedback(result.message); }}><option>Active</option><option>Full</option><option>Temporarily Unavailable</option><option>Closed</option></SelectField><TextInput className="mt-4" label="Contact information" value={shelter.contact ?? ""} onChange={(e) => state.updateShelter(shelter.id, { contact: e.target.value })} /><Button className="mt-5 w-full" onClick={() => setModal(null)}>Save Changes</Button></div>}</Modal>
    </div>
  );
}
