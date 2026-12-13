import { Bot, Check, ClipboardCopy, Edit3, LoaderCircle, MessageSquarePlus, RefreshCw, Send, Trash2, X } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal } from "../../components/ui";
import { answerQuery, type AsiConversation, type ConversationMessage } from "../../services/asi";
import { useAppState } from "../../state/AppState";
import { answerWearableQuery } from "../../wearable/analysis";

const suggestions = [
  "Summarize the current flood emergency situation.",
  "Which incidents require immediate attention?",
  "What resources are currently available for REQ-001?",
  "Which responders have flood rescue and boat operation skills?",
  "Which shelters are approaching maximum capacity?",
  "What could happen in Taman Sri Muda over the next six hours?",
  "Identify potential resource shortages.",
  "Compare possible response strategies for REQ-001.",
  "Which responders require a safety check?",
  "Are there any active SOS requests?",
  "Summarize wearable connectivity.",
];

function newConversation(context?: AsiConversation["context"]): AsiConversation {
  const now = new Date().toISOString();
  return {
    id: `CONV-${Date.now()}`,
    title: context ? `${context.label} analysis` : "New operational conversation",
    createdAt: now,
    updatedAt: now,
    context,
    messages: [{
      id: `MSG-${Date.now()}`,
      role: "assistant",
      text: context ? `Context loaded: ${context.label}. Ask me to summarize the record, identify risks or compare response options.` : "I can retrieve operational records and generate simulated analytical interpretations. What would you like to review?",
      timestamp: now,
      followUps: suggestions.slice(0, 3),
    }],
  };
}

export default function AsiAssistantPage() {
  const state = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const incomingContext = params.get("context");
  const initialContext = incomingContext ? { type: params.get("type") ?? "incident", id: incomingContext, label: incomingContext } : undefined;
  const initial = state.asiConversations[0] ?? newConversation(initialContext);
  const [conversation, setConversation] = useState<AsiConversation>(initial);
  const [input, setInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [rename, setRename] = useState(false);
  const [copied, setCopied] = useState("");
  const context = useMemo(() => ({ requests: state.requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities: state.activities }), [state.requests, state.resources, state.responders, state.shelters, state.activities]);

  const persist = (next: AsiConversation) => {
    setConversation(next);
    state.saveConversation(next);
  };

  const send = (text = input) => {
    const clean = text.trim();
    if (!clean || processing) return;
    const userMessage: ConversationMessage = { id: `MSG-${Date.now()}`, role: "user", text: clean, timestamp: new Date().toISOString() };
    const interim = { ...conversation, title: conversation.messages.length <= 1 ? clean.slice(0, 48) : conversation.title, updatedAt: userMessage.timestamp, messages: [...conversation.messages, userMessage] };
    persist(interim);
    setInput("");
    setProcessing(true);
    window.setTimeout(() => {
      const wearableAnswer = answerWearableQuery(clean, state.responders, state.wearableDevices, state.wearableReadings, state.safetyEvents);
      const response = wearableAnswer ? { id: `MSG-${Date.now()}`, role: "assistant" as const, text: wearableAnswer, timestamp: new Date().toISOString(), references: [{ type: "responder" as const, id: "wearable-monitoring", label: "Live Responder Monitoring" }] } : answerQuery(clean, context, "coordinator", conversation.context?.id);
      persist({ ...interim, updatedAt: response.timestamp, messages: [...interim.messages, response] });
      setProcessing(false);
    }, 650);
  };

  const regenerate = () => {
    const lastUser = [...conversation.messages].reverse().find((item) => item.role === "user");
    if (!lastUser) return;
    const withoutLastAssistant = conversation.messages.at(-1)?.role === "assistant" ? conversation.messages.slice(0, -1) : conversation.messages;
    setConversation({ ...conversation, messages: withoutLastAssistant });
    window.setTimeout(() => send(lastUser.text), 0);
  };

  const openReference = (reference: NonNullable<ConversationMessage["references"]>[number]) => {
    if (reference.type === "incident") navigate(`/app/coordinator/incidents/${reference.id}`);
    else if (reference.type === "resource") navigate("/app/coordinator/resources");
    else if (reference.type === "responder") navigate(reference.id === "wearable-monitoring" ? "/app/coordinator/responder-monitoring" : "/app/coordinator/responders");
    else if (reference.type === "shelter") navigate("/app/coordinator/shelters");
    else navigate("/app/coordinator/predictive");
  };

  return (
    <div className="space-y-4">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "ASI Assistant" }]} />
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600"><Bot size={15} /> S11 · Simulated intelligence</div><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">ResQ ASI Assistant</h1><p className="mt-1 text-sm text-slate-500">Context-aware emergency intelligence and operational insights.</p></div><div className="flex gap-2"><span className="flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 text-xs font-bold text-green-700"><span className="size-2 rounded-full bg-green-500" /> Simulated service available</span><Button icon={MessageSquarePlus} onClick={() => persist(newConversation())}>New Conversation</Button></div></div>

      <div className="grid h-[calc(100vh-190px)] min-h-[620px] gap-4 xl:grid-cols-[240px_1fr_290px]">
        <Card className="min-h-0 overflow-hidden">
          <div className="border-b border-slate-200 p-4"><div className="text-sm font-bold">Conversations</div><div className="text-xs text-slate-500">Personal analytical history</div></div>
          <div className="h-[calc(100%-73px)] overflow-y-auto p-2">
            {[conversation, ...state.asiConversations.filter((item) => item.id !== conversation.id)].map((item) => <button key={item.id} onClick={() => setConversation(item)} className={`mb-1 w-full rounded-lg p-3 text-left ${item.id === conversation.id ? "bg-blue-50 text-blue-800" : "hover:bg-slate-50"}`}><div className="truncate text-xs font-bold">{item.title}</div><div className="mt-1 text-[10px] text-slate-400">{item.messages.length} messages · {new Date(item.updatedAt).toLocaleDateString("en-MY")}</div></button>)}
          </div>
        </Card>

        <Card className="flex min-h-0 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div className="min-w-0">{rename ? <input autoFocus value={conversation.title} onChange={(event) => setConversation((current) => ({ ...current, title: event.target.value }))} onBlur={() => { setRename(false); state.saveConversation(conversation); }} onKeyDown={(event) => { if (event.key === "Enter") { setRename(false); state.saveConversation(conversation); } }} className="h-8 w-72 rounded border border-blue-300 px-2 text-sm font-bold outline-none" /> : <div className="truncate text-sm font-bold">{conversation.title}</div>}{conversation.context && <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-blue-600">Context: {conversation.context.label}<button onClick={() => persist({ ...conversation, context: undefined })} aria-label="Remove context"><X size={12} /></button></div>}</div>
            <div className="flex gap-1"><button onClick={() => setRename(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Rename conversation"><Edit3 size={16} /></button><button onClick={() => setDeleteOpen(true)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label="Delete conversation"><Trash2 size={16} /></button></div>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {conversation.messages.map((message) => <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[86%] rounded-xl p-4 ${message.role === "user" ? "bg-blue-600 text-white" : "border border-slate-200 bg-slate-50 text-slate-700"}`}><div className="whitespace-pre-wrap text-sm leading-6">{message.text}</div>{message.references?.length ? <div className="mt-3 border-t border-current/10 pt-3"><div className="text-[10px] font-bold uppercase tracking-wide opacity-70">Supporting information</div><div className="mt-2 flex flex-wrap gap-2">{message.references.map((reference) => <button key={`${reference.type}-${reference.id}`} onClick={() => openReference(reference)} className="rounded-md border border-blue-200 bg-white px-2 py-1 text-[10px] font-bold text-blue-700">{reference.label}</button>)}</div></div> : null}{message.role === "assistant" && <div className="mt-3 flex items-center gap-3 border-t border-slate-200 pt-2"><button onClick={async () => { await navigator.clipboard.writeText(message.text); setCopied(message.id); window.setTimeout(() => setCopied(""), 1200); }} className="flex items-center gap-1 text-[10px] font-bold text-slate-500">{copied === message.id ? <Check size={12} /> : <ClipboardCopy size={12} />} Copy</button><button onClick={regenerate} className="flex items-center gap-1 text-[10px] font-bold text-slate-500"><RefreshCw size={12} /> Regenerate</button></div>}<div className={`mt-2 text-[9px] ${message.role === "user" ? "text-blue-200" : "text-slate-400"}`}>{new Date(message.timestamp).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div></div>)}
            {processing && <div className="flex items-center gap-2 text-xs text-slate-500"><LoaderCircle className="animate-spin" size={16} /> Analysing shared operational records…</div>}
          </div>
          <div className="border-t border-slate-200 p-4"><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder="Ask about incidents, resources, responders, shelters or forecasts…" className="h-20 w-full resize-none rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><div className="mt-2 flex items-center justify-between"><span className="text-[10px] text-slate-400">Enter to send · Shift+Enter for a new line</span><Button icon={Send} disabled={!input.trim() || processing} onClick={() => send()}>Send</Button></div></div>
        </Card>

        <div className="min-h-0 space-y-4 overflow-y-auto">
          <Card className="p-4"><div className="text-sm font-bold">Suggested questions</div><div className="mt-3 space-y-2">{suggestions.map((item) => <button key={item} onClick={() => send(item)} className="w-full rounded-lg border border-slate-200 p-2.5 text-left text-xs leading-5 text-slate-600 hover:border-blue-300 hover:bg-blue-50">{item}</button>)}</div></Card>
          <Card className="p-4"><div className="text-xs font-bold uppercase tracking-wide text-amber-700">Human oversight</div><p className="mt-2 text-xs leading-5 text-slate-600">Responses combine existing prototype records with simulated interpretation. They cannot allocate resources, deploy responders or change operational records.</p></Card>
        </div>
      </div>

      <Modal open={deleteOpen} title="Delete this conversation?" onClose={() => setDeleteOpen(false)}><p className="text-sm leading-6 text-slate-600">Personal conversation history will be removed. Emergency records and operational decisions will not be affected.</p><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button><Button variant="danger" onClick={() => { state.deleteConversation(conversation.id); const next = newConversation(); setConversation(next); setDeleteOpen(false); }}>Delete Conversation</Button></div></Modal>
    </div>
  );
}
