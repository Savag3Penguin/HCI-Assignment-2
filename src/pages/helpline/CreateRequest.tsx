import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  Crosshair,
  FileText,
  MapPin,
  Save,
  ShieldAlert,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useBlocker, useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal, PriorityBadge, SelectField, TextInput } from "../../components/ui";
import { operation, type EmergencyRequest, type Priority } from "../../data/mockData";
import { useAppState } from "../../state/AppState";

const categories = ["Rescue and Evacuation", "Medical Assistance", "Food and Water Supply", "Temporary Shelter", "Transportation Assistance", "Infrastructure and Access Issues", "Other Emergency Assistance"];
const vulnerabilityOptions = ["Children", "Elderly individuals", "Persons with disabilities", "Pregnant individuals", "Individuals requiring medical assistance"];
const hazardOptions = ["Rising floodwater", "Strong water currents", "Medical emergency", "Electrical hazard", "Blocked access route", "Structural damage", "Unknown conditions"];
const assistanceOptions = ["Rescue boat", "Evacuation transport", "Medical assistance", "Food and drinking water", "Temporary shelter", "Rescue equipment", "Other assistance"];

interface FormData {
  requesterName: string;
  contactNumber: string;
  alternativeContactNumber: string;
  relationship: string;
  callerUnavailable: boolean;
  title: string;
  category: string;
  description: string;
  peopleAffected: string;
  vulnerableCount: string;
  vulnerabilities: string[];
  area: string;
  customLocation: string;
  address: string;
  landmark: string;
  latitude: string;
  longitude: string;
  locationConfirmed: boolean;
  hazards: string[];
  waterDepth: string;
  situation: string;
  assistance: string[];
  informationConfidence: "Confirmed" | "Caller-reported" | "Unknown";
  urgency: Priority | "Unable to determine";
  notes: string;
}

const emptyForm: FormData = {
  requesterName: "", contactNumber: "", alternativeContactNumber: "", relationship: "", callerUnavailable: false,
  title: "", category: "", description: "", peopleAffected: "", vulnerableCount: "", vulnerabilities: [],
  area: "", customLocation: "", address: "", landmark: "", latitude: "", longitude: "", locationConfirmed: false,
  hazards: [], waterDepth: "", situation: "", assistance: [], informationConfidence: "Caller-reported",
  urgency: "Unable to determine", notes: "",
};

function Section({ icon: Icon, title, description, children }: { icon: typeof UserRound; title: string; description: string; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600"><Icon size={18} /></span><div><h2 className="text-sm font-bold text-slate-900">{title}</h2><p className="mt-0.5 text-xs text-slate-500">{description}</p></div></div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

function ChoiceGroup({ options, values, onChange }: { options: string[]; values: string[]; onChange: (values: string[]) => void }) {
  return <div className="flex flex-wrap gap-2">{options.map((option) => { const selected = values.includes(option); return <button type="button" key={option} onClick={() => onChange(selected ? values.filter((item) => item !== option) : [...values, option])} className={`min-h-9 rounded-lg border px-3 text-xs font-semibold ${selected ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-300 bg-white text-slate-600 hover:border-blue-300"}`}>{selected && <Check className="mr-1 inline" size={13} />}{option}</button>; })}</div>;
}

export default function CreateRequest() {
  const { user } = useAuth();
  const { requests, drafts, addRequest, addActivity, addNotification, saveDraft, deleteDraft, generateRequestId } = useAppState();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormData>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [asi, setAsi] = useState<{ priority: Priority; explanation: string; risks: string[]; missing: string[] } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [draftMessage, setDraftMessage] = useState("");
  const blocker = useBlocker(dirty);
  const latestDraft = drafts[0];

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  const set = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    setDirty(true);
  };
  const location = form.area === "Other" ? form.customLocation : form.area;
  const duplicate = useMemo(() => {
    if (!location || !form.category) return undefined;
    return requests.find((item) => {
      const sameLocation = item.area.toLowerCase().includes(location.toLowerCase()) || location.toLowerCase().includes(item.area.toLowerCase());
      const sameContact = Boolean(form.contactNumber && item.contactNumber?.replace(/\s/g, "") === form.contactNumber.replace(/\s/g, ""));
      const sameCategory = item.category.toLowerCase() === form.category.toLowerCase();
      const words = form.description.toLowerCase().split(/\s+/).filter((word) => word.length > 5);
      const similarDescription = words.length > 2 && words.filter((word) => item.description.toLowerCase().includes(word)).length >= 2;
      return (sameLocation && sameCategory && similarDescription) || sameContact;
    });
  }, [requests, location, form.category, form.contactNumber, form.description]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = "Enter an emergency request title.";
    if (!form.category) next.category = "Select an emergency category.";
    if (!location.trim()) next.area = "Select or enter the incident location.";
    if (!form.description.trim()) next.description = "Describe the emergency situation.";
    if (form.contactNumber && !/^[+()\d\s-]{8,20}$/.test(form.contactNumber)) next.contactNumber = "Enter a valid contact number.";
    if (form.alternativeContactNumber && !/^[+()\d\s-]{8,20}$/.test(form.alternativeContactNumber)) next.alternativeContactNumber = "Enter a valid alternative contact number.";
    if (Number(form.peopleAffected) < 0) next.peopleAffected = "Value cannot be negative.";
    if (Number(form.vulnerableCount) < 0) next.vulnerableCount = "Value cannot be negative.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const generateAsi = () => {
    const risks = [...form.hazards];
    if (Number(form.vulnerableCount) > 0) risks.push(`${form.vulnerableCount} vulnerable individual(s)`);
    if (Number(form.peopleAffected) >= 5) risks.push("Multiple affected individuals");
    const critical = risks.some((risk) => ["Rising floodwater", "Strong water currents", "Medical emergency", "Electrical hazard"].includes(risk)) && (Number(form.vulnerableCount) > 0 || Number(form.peopleAffected) >= 3);
    const priority: Priority = critical ? "Critical" : risks.length >= 2 ? "High" : risks.length === 1 ? "Medium" : "Low";
    const missing = [!form.peopleAffected && "Number of affected individuals", !form.waterDepth && "Estimated water depth", !form.locationConfirmed && "Confirmed location"].filter(Boolean) as string[];
    setAsi({ priority, risks, missing, explanation: critical ? "Life-safety indicators and vulnerable individuals suggest immediate review is needed." : "The recommendation reflects reported hazards, affected people and available location information." });
  };

  const draftData = (): Partial<EmergencyRequest> => ({
    id: latestDraft?.id,
    title: form.title,
    requesterName: form.callerUnavailable ? "Unavailable" : form.requesterName,
    contactNumber: form.contactNumber,
    alternativeContactNumber: form.alternativeContactNumber,
    relationship: form.relationship,
    category: form.category,
    description: form.description,
    peopleAffected: Number(form.peopleAffected) || 0,
    vulnerableCount: Number(form.vulnerableCount) || 0,
    vulnerabilities: form.vulnerabilities,
    area: location,
    location,
    address: form.address,
    landmark: form.landmark,
    latitude: Number(form.latitude) || undefined,
    longitude: Number(form.longitude) || undefined,
    immediateHazards: form.hazards,
    waterDepthM: Number(form.waterDepth) || undefined,
    assistanceTypes: form.assistance,
    requiredResources: form.assistance,
    informationConfidence: form.informationConfidence,
    agentUrgency: form.urgency,
    additionalNotes: form.notes,
  });

  const saveCurrentDraft = () => {
    saveDraft(draftData());
    setDirty(false);
    setDraftMessage("Draft saved locally. It has not been published as an active request.");
    window.setTimeout(() => setDraftMessage(""), 3500);
  };

  const restoreDraft = () => {
    if (!latestDraft) return;
    const data = latestDraft.data;
    setForm((current) => ({
      ...current,
      title: data.title ?? "",
      requesterName: data.requesterName === "Unavailable" ? "" : data.requesterName ?? "",
      callerUnavailable: data.requesterName === "Unavailable",
      contactNumber: data.contactNumber ?? "",
      alternativeContactNumber: data.alternativeContactNumber ?? "",
      relationship: data.relationship ?? "",
      category: data.category ?? "",
      description: data.description ?? "",
      peopleAffected: data.peopleAffected ? String(data.peopleAffected) : "",
      vulnerableCount: data.vulnerableCount ? String(data.vulnerableCount) : "",
      vulnerabilities: data.vulnerabilities ?? [],
      area: operation.affectedAreas.includes(data.area ?? "") ? data.area! : data.area ? "Other" : "",
      customLocation: operation.affectedAreas.includes(data.area ?? "") ? "" : data.area ?? "",
      address: data.address ?? "",
      landmark: data.landmark ?? "",
      latitude: data.latitude ? String(data.latitude) : "",
      longitude: data.longitude ? String(data.longitude) : "",
      hazards: data.immediateHazards ?? [],
      waterDepth: data.waterDepthM ? String(data.waterDepthM) : "",
      assistance: data.assistanceTypes ?? [],
      informationConfidence: data.informationConfidence ?? "Caller-reported",
      urgency: data.agentUrgency ?? "Unable to determine",
      notes: data.additionalNotes ?? "",
    }));
    setDirty(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate() || submitting) return;
    setSubmitting(true);
    const now = new Date().toISOString();
    const id = generateRequestId();
    const request: EmergencyRequest = {
      ...(draftData() as EmergencyRequest),
      id,
      location: form.address ? `${form.address}, ${location}, Selangor` : `${location}, Selangor`,
      area: location,
      sourceId: "SRC-001",
      incidentId: `INC-NEW-${id.replace("REQ-", "")}`,
      priority: asi?.priority ?? (form.urgency === "Unable to determine" ? "Medium" : form.urgency),
      status: "Pending Review",
      reportedAt: now,
      lastUpdatedAt: now,
      createdBy: user?.id ?? "USR-001",
      asiPriority: asi?.priority,
      asiExplanation: asi?.explanation,
      asiRiskFactors: asi?.risks,
      asiAssessedAt: asi ? now : undefined,
    };
    addRequest(request);
    addActivity({ actorId: user?.id ?? "USR-001", action: "Emergency request created", entityId: id, detail: request.title });
    addNotification({ title: "New helpline request pending review", message: `${id} was submitted by ${user?.name ?? "a helpline agent"}.`, level: request.priority === "Critical" ? "Critical" : "Info", read: false, requestId: id, relatedEntityId: id, entityType: "incident", targetRole: "coordinator" });
    if (latestDraft) deleteDraft(latestDraft.id);
    setDirty(false);
    window.setTimeout(() => navigate(`/app/helpline/requests/${id}?created=1`, { replace: true }), 0);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-[1300px]">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/helpline" }, { label: "Emergency Requests", path: "/app/helpline/requests" }, { label: "Create Request" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-slate-950">Create Emergency Request</h1><p className="mt-1 text-sm text-slate-500">Record emergency information received through a helpline call.</p></div><div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => navigate("/app/helpline/requests")}>Cancel</Button><Button type="button" variant="secondary" icon={Save} onClick={saveCurrentDraft}>Save Draft</Button></div></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs"><span className="font-semibold text-blue-800">Source automatically set to: Helpline Call</span>{latestDraft && <button type="button" onClick={restoreDraft} className="font-bold text-blue-700 underline">Restore draft saved {new Date(latestDraft.savedAt).toLocaleString("en-MY")}</button>}</div>
      {draftMessage && <div className="mt-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{draftMessage}</div>}
      {duplicate && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4"><AlertTriangle className="text-amber-600" size={20} /><div className="flex-1"><div className="text-sm font-bold text-amber-900">Potential duplicate request found: {duplicate.id}</div><div className="mt-0.5 text-xs text-amber-800">{duplicate.location} · {duplicate.description} · {duplicate.status}</div></div><Button type="button" variant="secondary" onClick={() => navigate(`/app/helpline/requests/${duplicate.id}`)}>View Existing Request</Button></div>}

      <div className="mt-4 grid gap-4">
        <Section icon={UserRound} title="A · Requester Information" description="Record only the contact details necessary for emergency follow-up.">
          <label className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.callerUnavailable} onChange={(event) => set("callerUnavailable", event.target.checked)} className="size-4 accent-blue-600" /> Caller details unavailable</label>
          <div className="grid gap-4 md:grid-cols-2"><TextInput label="Full name" value={form.requesterName} disabled={form.callerUnavailable} onChange={(event) => set("requesterName", event.target.value)} /><TextInput label="Relationship to affected individuals" value={form.relationship} disabled={form.callerUnavailable} onChange={(event) => set("relationship", event.target.value)} /><TextInput label="Contact number" value={form.contactNumber} disabled={form.callerUnavailable} onChange={(event) => set("contactNumber", event.target.value)} error={errors.contactNumber} placeholder="+60 12-345 6789" /><TextInput label="Alternative contact number" value={form.alternativeContactNumber} disabled={form.callerUnavailable} onChange={(event) => set("alternativeContactNumber", event.target.value)} error={errors.alternativeContactNumber} /></div>
        </Section>
        <Section icon={FileText} title="B · Emergency Information" description="Capture a concise title and enough detail to understand the emergency.">
          <div className="grid gap-4 md:grid-cols-2"><TextInput label="Emergency request title *" value={form.title} onChange={(event) => set("title", event.target.value)} error={errors.title} /><SelectField label="Emergency category *" value={form.category} onChange={(event) => set("category", event.target.value)}><option value="">Select category</option>{categories.map((item) => <option key={item}>{item}</option>)}</SelectField><label className="md:col-span-2"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Detailed emergency description *</span><textarea value={form.description} onChange={(event) => set("description", event.target.value)} rows={4} className={`w-full rounded-lg border p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${errors.description ? "border-red-500" : "border-slate-300"}`} />{errors.description && <span className="mt-1 block text-xs text-red-600">{errors.description}</span>}</label><TextInput type="number" min="0" label="Number of affected individuals" value={form.peopleAffected} onChange={(event) => set("peopleAffected", event.target.value)} error={errors.peopleAffected} placeholder="Unknown allowed" /><TextInput type="number" min="0" label="Number of vulnerable individuals" value={form.vulnerableCount} onChange={(event) => set("vulnerableCount", event.target.value)} error={errors.vulnerableCount} placeholder="Unknown allowed" /></div><div className="mt-4"><div className="mb-2 text-sm font-semibold text-slate-700">Vulnerability indicators</div><ChoiceGroup options={vulnerabilityOptions} values={form.vulnerabilities} onChange={(values) => set("vulnerabilities", values)} /></div>
        </Section>
        <Section icon={MapPin} title="C · Incident Location" description="Confirm the most precise location available. Map preview is simulated.">
          <div className="grid gap-5 lg:grid-cols-[1fr_360px]"><div className="grid gap-4 md:grid-cols-2"><TextInput label="State" value="Selangor" disabled /><SelectField label="District or affected area *" value={form.area} onChange={(event) => set("area", event.target.value)}><option value="">Select affected area</option>{operation.affectedAreas.map((item) => <option key={item}>{item}</option>)}<option>Other</option></SelectField>{form.area === "Other" && <TextInput label="Custom location *" value={form.customLocation} onChange={(event) => set("customLocation", event.target.value)} error={errors.area} />}<TextInput label="Address" value={form.address} onChange={(event) => set("address", event.target.value)} /><TextInput label="Landmark" value={form.landmark} onChange={(event) => set("landmark", event.target.value)} /><div className="grid grid-cols-2 gap-3"><TextInput label="Latitude" type="number" value={form.latitude} onChange={(event) => set("latitude", event.target.value)} /><TextInput label="Longitude" type="number" value={form.longitude} onChange={(event) => set("longitude", event.target.value)} /></div><label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.locationConfirmed} onChange={(event) => set("locationConfirmed", event.target.checked)} className="size-4 accent-blue-600" /> Location confirmed with caller</label></div><div className="relative min-h-64 overflow-hidden rounded-xl border border-slate-300 bg-slate-100"><div className="absolute inset-0 opacity-40 [background-image:linear-gradient(#cbd5e1_1px,transparent_1px),linear-gradient(90deg,#cbd5e1_1px,transparent_1px)] [background-size:32px_32px]" /><div className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-blue-600 text-white shadow-lg"><Crosshair size={22} /></div><div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs shadow"><strong className="block text-slate-700">{location || "Select an affected area"}</strong><span className="text-slate-500">Simulated location preview</span></div></div></div>
        </Section>
        <Section icon={ShieldAlert} title="D & E · Emergency Conditions and Requested Assistance" description="Record observed hazards and requested help; these are not confirmed resource allocations.">
          <div className="text-sm font-semibold text-slate-700">Immediate hazards</div><div className="mt-2"><ChoiceGroup options={hazardOptions} values={form.hazards} onChange={(values) => set("hazards", values)} /></div><div className="mt-4 grid gap-4 md:grid-cols-2"><TextInput label="Estimated water depth (metres)" type="number" min="0" step="0.1" value={form.waterDepth} onChange={(event) => set("waterDepth", event.target.value)} /><SelectField label="Information status" value={form.informationConfidence} onChange={(event) => set("informationConfidence", event.target.value as FormData["informationConfidence"])}><option>Confirmed</option><option>Caller-reported</option><option>Unknown</option></SelectField><label className="md:col-span-2"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Current situation description</span><textarea value={form.situation} onChange={(event) => set("situation", event.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500" /></label></div><div className="mt-4 text-sm font-semibold text-slate-700">Immediate assistance required</div><div className="mt-2"><ChoiceGroup options={assistanceOptions} values={form.assistance} onChange={(values) => set("assistance", values)} /></div>
        </Section>
        <Section icon={Sparkles} title="F · Initial Urgency Assessment" description="Agent urgency and simulated ASI advice remain separate from coordinator-confirmed priority.">
          <div className="grid gap-4 md:grid-cols-[1fr_auto]"><SelectField label="Helpline agent initial assessment" value={form.urgency} onChange={(event) => set("urgency", event.target.value as FormData["urgency"])}>{["Unable to determine", "Critical", "High", "Medium", "Low"].map((item) => <option key={item}>{item}</option>)}</SelectField><Button type="button" variant="secondary" icon={Bot} className="self-end" onClick={generateAsi}>Generate ASI Assessment</Button></div>{asi && <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-center justify-between gap-3"><div className="text-xs font-bold uppercase tracking-wide text-blue-700">Simulated ASI recommendation</div><PriorityBadge priority={asi.priority} /></div><p className="mt-3 text-sm leading-6 text-slate-700">{asi.explanation}</p><div className="mt-3 text-xs text-slate-600"><strong>Risk factors:</strong> {asi.risks.length ? asi.risks.join(", ") : "No specific risk factors selected."}</div>{asi.missing.length > 0 && <div className="mt-1 text-xs text-amber-700"><strong>Missing information:</strong> {asi.missing.join(", ")}</div>}<div className="mt-3 text-[11px] text-blue-600">Requires coordinator review. No operational priority decision has been approved.</div></div>}
        </Section>
        <Section icon={FileText} title="G · Additional Notes" description="Add supplementary context or caller instructions.">
          <textarea value={form.notes} onChange={(event) => set("notes", event.target.value)} rows={4} className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500" placeholder="Supplementary notes, access instructions or follow-up information…" />
        </Section>
      </div>
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-100/95 py-4 backdrop-blur"><Button type="button" variant="secondary" onClick={() => navigate("/app/helpline/requests")}>Cancel</Button><Button type="button" variant="secondary" icon={Save} onClick={saveCurrentDraft}>Save Draft</Button><Button type="submit" disabled={submitting}>{submitting ? "Submitting…" : "Submit Emergency Request"}</Button></div>
      <Modal open={blocker.state === "blocked"} title="Unsaved changes" onClose={() => blocker.reset?.()}>
        <p className="text-sm leading-6 text-slate-600">You have unsaved emergency information. Choose how you want to continue.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={() => blocker.reset?.()}>Continue Editing</Button><Button variant="secondary" onClick={() => { saveCurrentDraft(); window.setTimeout(() => blocker.proceed?.(), 0); }}>Save Draft</Button><Button variant="danger" onClick={() => { setDirty(false); window.setTimeout(() => blocker.proceed?.(), 0); }}>Discard Changes</Button></div>
      </Modal>
    </form>
  );
}
