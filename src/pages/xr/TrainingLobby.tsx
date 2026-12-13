import { BookOpen, Clock3, History, Play, ShieldCheck, SlidersHorizontal, Star } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { XRFrame } from "../../components/xr/XRFrame";
import { Button, Card, SelectField } from "../../components/ui";
import { useAppState } from "../../state/AppState";
import { trainingScenarios, type TrainingMode } from "../../xr/types";
import lobbyEnvironment from "../../assets/xr/training-lobby.webp";
import floodEnvironment from "../../assets/xr/training-environment.webp";
import arEnvironment from "../../assets/xr/ar-frontline.webp";
import commandEnvironment from "../../assets/xr/mr-command-room.webp";

const scenarioPreviews: Record<string, string> = {
  "residential-flood": floodEnvironment,
  "urban-flood": arEnvironment,
  "shelter-coordination": lobbyEnvironment,
  "multi-incident": commandEnvironment,
  "responder-safety": arEnvironment,
};

export default function TrainingLobby() {
  const { user } = useAuth();
  const state = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState("residential-flood");
  const [mode, setMode] = useState<TrainingMode>("Guided");
  const [muted, setMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sensitivity, setSensitivity] = useState("Standard");
  const selected = trainingScenarios.find((item) => item.id === selectedId) ?? trainingScenarios[0];
  const results = state.trainingResults.filter((item) => item.traineeId === user?.id);
  const origin = params.get("origin") ?? (user?.role === "coordinator" ? "/app/coordinator" : "/responder/dashboard");

  const start = () => {
    if (!user) return;
    const sessionId = state.startTrainingSession(selected.id, user.id, mode);
    navigate(`/xr/training/${selected.id}?session=${sessionId}&origin=${encodeURIComponent(origin)}&audio=${muted ? "off" : "on"}&motion=${reducedMotion ? "reduced" : "standard"}`);
  };

  return (
    <XRFrame title="ResQ Training Simulation" label="S26 · Immersive training lobby" fallbackPath={origin} muted={muted} onMute={() => setMuted((value) => !value)} reducedMotion={reducedMotion} onReducedMotion={() => setReducedMotion((value) => !value)}>
      <div className="relative min-h-[calc(100vh-7rem)] overflow-hidden p-4 md:p-7">
        <img src={lobbyEnvironment} alt="" className="pointer-events-none absolute inset-0 size-full object-cover object-center" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/35 to-slate-950/95" />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_10rem_theme(colors.slate.950)]" />
        <div className="relative mx-auto max-w-7xl">
          <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div><div className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">Selangor response academy</div><h1 className="mt-2 text-3xl font-bold tracking-tight">Choose your training environment</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Practice repeatable emergency-response decisions in an isolated browser simulation. Training never changes live operational records.</p></div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-300"><strong className="text-white">{results.length}</strong> completed sessions · <strong className="text-white">{results.length ? Math.round(results.reduce((sum, item) => sum + item.score, 0) / results.length) : "—"}</strong> average score</div>
          </div>
          <div className="grid gap-4 [perspective:90rem] md:grid-cols-2 xl:grid-cols-5">
            {trainingScenarios.map((scenario, index) => {
              const previous = results.find((item) => item.scenarioId === scenario.id);
              const active = selected.id === scenario.id;
              return (
                <button key={scenario.id} onClick={() => setSelectedId(scenario.id)} style={{ transform: `translateY(${Math.abs(2 - index) * 10}px) rotateY(${(index - 2) * -3}deg) ${active ? "scale(1.035)" : ""}` }} className={`group min-h-64 overflow-hidden rounded-2xl border text-left shadow-2xl backdrop-blur-md transition duration-300 ${active ? "border-cyan-200 bg-slate-900/88 ring-2 ring-cyan-300/30" : "border-white/20 bg-slate-950/68 hover:border-cyan-200/60 hover:bg-slate-900/80"}`}>
                  <div className="relative h-28 overflow-hidden"><img src={scenarioPreviews[scenario.id]} alt={`${scenario.title} environment preview`} className="size-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" /><span className="absolute bottom-2 left-3 right-3 text-[9px] font-bold uppercase tracking-wide text-cyan-100">{scenario.environment}</span></div>
                  <div className="p-4"><div className="text-sm font-bold text-white">{scenario.title}</div><div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-200"><span>{scenario.difficulty}</span><span>·</span><span>{scenario.duration}</span></div><div className="mt-3 text-[10px] leading-4 text-slate-300">{scenario.focus} · {scenario.criteria.slice(0, 2).join(" · ")}</div><div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-cyan-200"><Star size={12} /> {previous ? `Previous ${previous.score}%` : "Not attempted"}</div></div>
                </button>
              );
            })}
          </div>
          <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_0.7fr]">
            <Card className="border-white/15 bg-slate-950/75 p-5 text-white shadow-2xl backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Expanded briefing</div><h2 className="mt-1 text-xl font-bold">{selected.title}</h2></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs">{selected.difficulty} · {selected.duration}</span></div>
              <p className="mt-4 text-sm leading-6 text-slate-300">{selected.background}</p>
              <div className="mt-5 grid gap-4 md:grid-cols-2"><Brief icon={ShieldCheck} label="Your role" value={selected.role} /><Brief icon={BookOpen} label="Environment" value={selected.environment} /><Brief icon={SlidersHorizontal} label="Equipment" value={selected.equipment.join(", ")} /><Brief icon={Star} label="Assessment criteria" value={selected.criteria.join(", ")} /></div>
              <div className="mt-5 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-4 text-xs leading-5 text-slate-300"><strong className="text-cyan-200">Controls:</strong> mouse/touch selects scene objects; WASD or arrow keys adjust viewpoint; E activates a focused object; Escape pauses. Fixed viewpoint controls remain available and pointer lock is never used.</div>
            </Card>
            <div className="space-y-4">
              <Card className="border-white/15 bg-slate-950/75 p-5 text-white shadow-2xl backdrop-blur-xl"><div className="text-sm font-bold">Session setup</div><div className="mt-4 space-y-3"><SelectField label="Training mode" value={mode} onChange={(event) => setMode(event.target.value as TrainingMode)}><option>Guided</option><option>Assessment</option></SelectField><SelectField label="Control sensitivity" value={sensitivity} onChange={(event) => setSensitivity(event.target.value)}><option>Low</option><option>Standard</option><option>High</option></SelectField><div className="text-[10px] leading-4 text-slate-300">Audio is {muted ? "off" : "on"} with visual equivalents. Motion is {reducedMotion ? "reduced" : "standard"}.</div><Button className="w-full" icon={Play} onClick={start}>Enter Simulation</Button></div></Card>
              <Card className="border-white/15 bg-slate-950/75 p-5 text-white shadow-2xl backdrop-blur-xl"><div className="flex items-center gap-2 text-sm font-bold"><History size={16} /> Training history</div><div className="mt-3 space-y-2">{results.slice(0, 3).map((result) => <div key={result.id} className="rounded-lg bg-white/10 p-3"><div className="flex justify-between text-xs font-bold"><span>{trainingScenarios.find((item) => item.id === result.scenarioId)?.title}</span><span className="text-cyan-300">{result.score}%</span></div><div className="mt-1 flex items-center gap-1 text-[9px] text-slate-300"><Clock3 size={10} /> {new Date(result.completedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div><div className="mt-1 text-[9px] text-slate-300">{result.completedObjectiveIds.length}/6 objectives · Improve: {result.improvementAreas.join(", ")}</div></div>)}{results.length === 0 && <div className="text-xs text-slate-300">No sessions completed yet.</div>}</div></Card>
            </div>
          </div>
        </div>
      </div>
    </XRFrame>
  );
}

function Brief({ icon: Icon, label, value }: { icon: typeof ShieldCheck; label: string; value: string }) {
  return <div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-cyan-300/10 text-cyan-300"><Icon size={17} /></span><div><div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 text-xs leading-5 text-slate-200">{value}</div></div></div>;
}
