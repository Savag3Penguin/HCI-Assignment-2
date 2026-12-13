import { AlertTriangle, Building2, Check, ClipboardCheck, LifeBuoy, MessageSquare, Navigation, Radio, RotateCcw, Ship, Users, Waves, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { XRFrame } from "../../components/xr/XRFrame";
import { Button, Card } from "../../components/ui";
import { useAppState } from "../../state/AppState";
import { scenarioObjectives, trainingScenarios, type TrainingObjective } from "../../xr/types";
import floodEnvironment from "../../assets/xr/training-environment.webp";
import arEnvironment from "../../assets/xr/ar-frontline.webp";
import lobbyEnvironment from "../../assets/xr/training-lobby.webp";
import commandEnvironment from "../../assets/xr/mr-command-room.webp";

const environments: Record<string, string> = {
  "residential-flood": floodEnvironment,
  "urban-flood": arEnvironment,
  "shelter-coordination": lobbyEnvironment,
  "multi-incident": commandEnvironment,
  "responder-safety": arEnvironment,
};

const objectiveIcons: Record<TrainingObjective["id"], LucideIcon> = {
  briefing: ClipboardCheck,
  hazards: AlertTriangle,
  equipment: LifeBuoy,
  people: Users,
  command: Radio,
  evacuation: Ship,
};

const hotspotPositions: Record<string, Array<[string, string]>> = {
  "residential-flood": [["9%", "28%"], ["82%", "24%"], ["49%", "70%"], ["66%", "38%"], ["76%", "57%"], ["18%", "64%"]],
  "urban-flood": [["8%", "24%"], ["64%", "39%"], ["18%", "70%"], ["84%", "39%"], ["10%", "52%"], ["50%", "76%"]],
  "shelter-coordination": [["9%", "27%"], ["35%", "45%"], ["20%", "72%"], ["64%", "43%"], ["83%", "27%"], ["52%", "72%"]],
  "multi-incident": [["8%", "24%"], ["71%", "35%"], ["22%", "68%"], ["80%", "64%"], ["46%", "23%"], ["52%", "74%"]],
  "responder-safety": [["8%", "24%"], ["64%", "39%"], ["18%", "70%"], ["84%", "39%"], ["10%", "52%"], ["50%", "76%"]],
};

export default function TrainingEnvironment() {
  const { scenarioId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = useAppState();
  const scenario = trainingScenarios.find((item) => item.id === scenarioId) ?? trainingScenarios[0];
  const objectives = scenarioObjectives[scenario.id] ?? scenarioObjectives["residential-flood"];
  const session = state.trainingSessions.find((item) => item.id === params.get("session"));
  const [completed, setCompleted] = useState<string[]>(session?.completedObjectiveIds ?? []);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(params.get("audio") !== "on");
  const [reducedMotion, setReducedMotion] = useState(params.get("motion") === "reduced");
  const [elapsed, setElapsed] = useState(0);
  const [view, setView] = useState(0);
  const [feedback, setFeedback] = useState("Select the incident briefing to begin.");
  const guided = session?.mode !== "Assessment";

  useEffect(() => {
    if (!session || paused || session.status === "Completed") return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [paused, session]);
  useEffect(() => {
    const controls = (event: KeyboardEvent) => {
      if (["ArrowLeft", "a", "A"].includes(event.key)) setView((value) => value - 1);
      if (["ArrowRight", "d", "D"].includes(event.key)) setView((value) => value + 1);
      if (event.key === "e" || event.key === "E") complete(objectives[Math.min(completed.length, objectives.length - 1)].id);
    };
    window.addEventListener("keydown", controls);
    return () => window.removeEventListener("keydown", controls);
  });

  const complete = (id: string) => {
    if (paused || completed.includes(id)) return;
    const next = [...completed, id];
    setCompleted(next);
    state.updateTrainingSession(session?.id ?? "", { completedObjectiveIds: next });
    const objective = objectives.find((item) => item.id === id);
    setFeedback(`${objective?.label} recorded.${guided ? ` Next: ${objectives.find((item) => !next.includes(item.id))?.label ?? "review results"}.` : ""}`);
  };
  const score = useMemo(() => Math.round(completed.length / objectives.length * 100), [completed, objectives.length]);
  const finish = () => {
    if (!session) return;
    const missed = objectives.filter((item) => !completed.includes(item.id)).map((item) => item.label);
    state.completeTrainingSession(session.id, {
      score,
      objectiveScore: score,
      safetyScore: completed.includes("hazards") && completed.includes("equipment") ? 100 : completed.includes("hazards") ? 60 : 30,
      communicationScore: completed.includes("command") ? 100 : 40,
      completedObjectiveIds: completed,
      missedObjectives: missed,
      mistakes: session.mistakes,
      elapsedSeconds: elapsed,
      improvementAreas: missed.length ? missed.slice(0, 3) : ["Maintain concise command updates"],
    });
    navigate(`/xr/training?origin=${encodeURIComponent(params.get("origin") ?? "/app/coordinator")}`);
  };

  return (
    <XRFrame title={scenario.title} label="S27 · Emergency training environment" fallbackPath="/xr/training" paused={paused} onPause={() => setPaused((value) => !value)} muted={muted} onMute={() => setMuted((value) => !value)} reducedMotion={reducedMotion} onReducedMotion={() => setReducedMotion((value) => !value)}>
      <div className="grid min-h-[calc(100vh-7rem)] xl:grid-cols-[1fr_19rem]">
        <div className="relative min-h-[38rem] overflow-hidden bg-slate-950">
          <div className="absolute -inset-5 transition-transform duration-500 ease-out" style={{ transform: `translateX(${view * 12}px) scale(1.06)` }}>
            <img src={environments[scenario.id]} alt={`${scenario.title} simulated environment`} className="size-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/20 via-transparent to-slate-950/70" />
            {objectives.map((objective, index) => {
              const Icon = objectiveIcons[objective.id];
              const [left, top] = hotspotPositions[scenario.id]?.[index] ?? ["50%", "50%"];
              return <SceneObject key={objective.id} left={left} top={top} icon={Icon} label={objective.label} onClick={() => complete(objective.id)} done={completed.includes(objective.id)} tone={objective.id === "hazards" ? "amber" : objective.id === "people" ? "violet" : objective.id === "evacuation" ? "green" : "cyan"} />;
            })}
          </div>
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_7rem_theme(colors.slate.950)]" />
          <div className="absolute left-4 top-4 z-20 rounded-xl border border-white/15 bg-slate-950/78 p-3 shadow-xl backdrop-blur-md"><div className="text-[10px] font-bold uppercase text-cyan-200">{session?.mode ?? "Guided"} training</div><div className="mt-1 text-xs font-semibold text-white">{completed.length}/{objectives.length} objectives · {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</div><div className="mt-1 max-w-60 text-[9px] text-slate-300">{scenario.environment}</div></div>
          <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-300/20 bg-slate-950/85 p-3 backdrop-blur"><div className="flex items-center gap-2 text-xs"><Navigation size={16} className="text-cyan-300" /><span>{feedback}</span></div><div className="flex gap-2"><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" onClick={() => setView((value) => value - 1)}>View left</Button><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" onClick={() => setView(0)} icon={RotateCcw}>Reset</Button><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" onClick={() => setView((value) => value + 1)}>View right</Button></div></div>
          {paused && <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/80"><Card className="w-full max-w-sm border-white/10 bg-slate-900 p-6 text-center text-white"><div className="text-xl font-bold">Simulation paused</div><p className="mt-2 text-sm text-slate-300">Recorded objectives are preserved.</p><div className="mt-5 grid gap-2"><Button onClick={() => setPaused(false)}>Resume</Button><Button variant="secondary" onClick={() => { setCompleted([]); setElapsed(0); state.updateTrainingSession(session?.id ?? "", { completedObjectiveIds: [], mistakes: 0 }); }}>Restart scenario</Button><Button variant="danger" onClick={() => navigate(`/xr/training?origin=${encodeURIComponent(params.get("origin") ?? "/app/coordinator")}`)}>Exit without result</Button></div></Card></div>}
        </div>
        <aside className="border-l border-white/10 bg-slate-950/95 p-5 shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Objectives</div><div className="mt-4 space-y-2">{objectives.map((objective, index) => <button key={objective.id} onClick={() => complete(objective.id)} className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left text-xs ${completed.includes(objective.id) ? "border-green-400/30 bg-green-400/10 text-green-200" : "border-white/10 bg-white/5 text-slate-300"}`}><span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10">{completed.includes(objective.id) ? <Check size={13} /> : index + 1}</span>{objective.label}</button>)}</div>
          <div className="mt-5 rounded-xl bg-white/5 p-4"><div className="flex items-center justify-between text-xs"><span>Recorded objective score</span><strong className="text-cyan-300">{score}%</strong></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-cyan-400" style={{ width: `${score}%` }} /></div><p className="mt-3 text-[10px] leading-4 text-slate-400">Score derives only from recorded objectives. No random performance values are used.</p></div>
          <Button className="mt-5 w-full" disabled={completed.length === 0} onClick={finish}>Complete & view result</Button>
          <div className="mt-4 flex items-start gap-2 text-[10px] leading-4 text-slate-400"><Waves size={14} className="shrink-0" /> Visual prompts duplicate all optional audio cues. Use Tab and Enter for keyboard-only interaction.</div>
        </aside>
      </div>
    </XRFrame>
  );
}

function SceneObject({ left, top, icon: Icon, label, onClick, done, tone = "cyan" }: { left: string; top: string; icon: LucideIcon; label: string; onClick: () => void; done: boolean; tone?: "cyan" | "amber" | "violet" | "green" }) {
  const colors = { cyan: "border-cyan-200 bg-cyan-950/85 text-cyan-50", amber: "border-amber-200 bg-amber-950/85 text-amber-50", violet: "border-violet-200 bg-violet-950/85 text-violet-50", green: "border-green-200 bg-green-950/85 text-green-50" };
  return <button onClick={onClick} style={{ left, top }} className={`absolute z-10 flex min-h-11 max-w-52 -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border px-3 py-2 text-left text-[10px] font-bold shadow-2xl backdrop-blur-md transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-white ${colors[tone]} ${done ? "ring-4 ring-green-300/50" : ""}`}><span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/15"><Icon size={15} /></span>{done ? <><Check size={13} /> Recorded</> : label}</button>;
}
