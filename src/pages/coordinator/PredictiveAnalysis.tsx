import { AlertTriangle, BrainCircuit, Building2, CloudRain, Cuboid, RefreshCw, ShipWheel, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import OperationalMap from "../../components/coordinator/OperationalMap";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, SelectField, StatCard } from "../../components/ui";
import { operation } from "../../data/mockData";
import { generateForecast, type ForecastHorizon, type ForecastScenario } from "../../services/asi";
import { useAppState } from "../../state/AppState";

const horizons: ForecastHorizon[] = ["Current", "3 Hours", "6 Hours", "12 Hours", "24 Hours"];
const scenarios: ForecastScenario[] = ["Improving Conditions", "Continued Heavy Rainfall", "Severe Rainfall and Rising Water Levels"];

export default function PredictiveAnalysis() {
  const state = useAppState();
  const navigate = useNavigate();
  const [selectedArea, setSelectedArea] = useState("Taman Sri Muda");
  const [generatedAt, setGeneratedAt] = useState(new Date().toISOString());
  const context = { requests: state.requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities: state.activities };
  const forecast = useMemo(() => generateForecast(context, state.forecastScenario, state.forecastHorizon), [state.requests, state.resources, state.responders, state.shelters, state.activities, state.forecastScenario, state.forecastHorizon, generatedAt]);
  const area = forecast.areas.find((item) => item.area === selectedArea) ?? forecast.areas[0];
  const elevated = forecast.areas.filter((item) => ["High", "Severe"].includes(item.risk)).length;
  const shortages = forecast.resourceRequirements.filter((item) => item.shortage > 0);
  const changeScenario = (scenario: ForecastScenario) => {
    state.setForecastContext(scenario, state.forecastHorizon);
    setGeneratedAt(new Date().toISOString());
  };
  const changeHorizon = (horizon: ForecastHorizon) => {
    state.setForecastContext(state.forecastScenario, horizon);
    setGeneratedAt(new Date().toISOString());
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Predictive Flood Analysis" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-700"><BrainCircuit size={15} /> S10 · Simulated predictive intelligence</div><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Predictive Flood Analysis</h1><p className="mt-1 text-sm text-slate-500">Anticipate flood developments and prepare for emerging emergency needs.</p><div className="mt-2 text-xs text-slate-400">{operation.name} · Last analysis {new Date(generatedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div>
        <div className="flex flex-wrap gap-2"><SelectField aria-label="Forecast horizon" value={state.forecastHorizon} onChange={(event) => changeHorizon(event.target.value as ForecastHorizon)}>{horizons.map((item) => <option key={item}>{item}</option>)}</SelectField><Button icon={Cuboid} onClick={() => navigate("/xr/mr?origin=%2Fapp%2Fcoordinator%2Fpredictive")}>Explore in MR</Button><Button variant="secondary" icon={RefreshCw} onClick={() => setGeneratedAt(new Date().toISOString())}>Refresh Analysis</Button></div>
      </div>

      <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs leading-5 text-indigo-800"><strong>Simulated ASI service available.</strong> Forecast outputs are scenario-based prototype intelligence, not verified weather or flood observations.</div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Elevated-risk areas" value={elevated} detail={`of ${forecast.areas.length} monitored areas`} icon={AlertTriangle} tone="red" />
        <StatCard label="Potential requests" value={forecast.additionalRequests} detail={`Over ${forecast.horizon.toLowerCase()}`} icon={TrendingUp} />
        <StatCard label="Resource shortages" value={shortages.length} detail="Potential requirement gaps" icon={ShipWheel} tone="amber" />
        <StatCard label="Shelter demand" value={forecast.shelterDemand} detail="Illustrative additional spaces" icon={Building2} tone="teal" />
        <StatCard label="Overall risk" value={forecast.overallRisk} detail={forecast.scenario} icon={CloudRain} tone={forecast.overallRisk === "Severe" ? "red" : "amber"} />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-sm font-bold text-slate-900">Scenario exploration</div><div className="text-xs text-slate-500">Development-only controls; operational records are not changed.</div></div><div className="flex flex-wrap gap-2">{scenarios.map((item) => <button key={item} onClick={() => changeScenario(item)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${state.forecastScenario === item ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"}`}>{item}</button>)}</div></div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_0.8fr]">
        <Card className="overflow-hidden"><div className="border-b border-slate-200 px-4 py-3"><div className="text-sm font-bold">Interactive predictive flood map</div><div className="text-xs text-slate-500">Solid blue: current simulated observations · Dashed indigo: predicted conditions</div></div><div className="p-3"><OperationalMap prediction forecastHorizon={state.forecastHorizon} /></div></Card>
        <Card className="p-5"><div className="text-xs font-bold uppercase tracking-wide text-indigo-700">ASI forecast explanation</div><h2 className="mt-2 text-lg font-bold text-slate-900">{area.area} · {area.risk} risk</h2><p className="mt-3 text-sm leading-6 text-slate-600">{area.explanation}</p><div className="mt-4 space-y-3 text-xs"><div><strong className="text-slate-700">Potential demand:</strong> <span className="text-slate-500">{area.additionalRequests} requests; {area.shelterDemand}</span></div><div><strong className="text-slate-700">Access:</strong> <span className="text-slate-500">{area.accessRestrictions}</span></div><div><strong className="text-slate-700">Main factors:</strong> <span className="text-slate-500">simulated rainfall persistence, current water level and active incident concentration.</span></div></div><div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Uncertainty remains high because verified drainage, route and sensor coverage is incomplete.</div><div className="mt-4 text-xs font-bold text-slate-700">Preparedness actions</div><ul className="mt-2 space-y-1 text-xs text-slate-600">{forecast.preparednessActions.map((item) => <li key={item}>• {item}</li>)}</ul></Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-sm font-bold">Prediction timeline</div><div className="text-xs text-slate-500">Outputs change with both horizon and scenario.</div></div><div className="flex flex-wrap gap-1">{horizons.map((item) => <button key={item} onClick={() => changeHorizon(item)} className={`rounded-lg px-3 py-2 text-xs font-bold ${state.forecastHorizon === item ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>{item}</button>)}</div></div>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <TrendChart title="Rainfall intensity" unit="mm/hr" observed={forecast.observedRainfall} predicted={forecast.predictedRainfall} horizon={state.forecastHorizon} />
          <TrendChart title="River water level" unit="m" observed={forecast.observedWaterLevel} predicted={forecast.predictedWaterLevel} horizon={state.forecastHorizon} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><div><div className="text-sm font-bold">Predicted risk by area</div><div className="text-xs text-slate-500">Select an area to focus the explanation and map context.</div></div><SelectField value={selectedArea} onChange={(event) => setSelectedArea(event.target.value)}>{forecast.areas.map((item) => <option key={item.area}>{item.area}</option>)}</SelectField></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><th className="px-4 py-3">Area</th><th className="px-4 py-3">Current</th><th className="px-4 py-3">Predicted</th><th className="px-4 py-3">Additional requests</th><th className="px-4 py-3">Access</th><th className="px-4 py-3">Shelter demand</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{forecast.areas.map((item) => <tr key={item.area} className={selectedArea === item.area ? "bg-indigo-50/60" : ""}><td className="px-4 py-3 text-sm font-bold">{item.area}</td><td className="px-4 py-3 text-xs">{item.currentSeverity}</td><td className="px-4 py-3 text-xs font-bold">{item.predictedSeverity}</td><td className="px-4 py-3 text-xs">{item.additionalRequests}</td><td className="px-4 py-3 text-xs text-slate-600">{item.accessRestrictions}</td><td className="px-4 py-3 text-xs">{item.shelterDemand}</td><td className="px-4 py-3"><button onClick={() => setSelectedArea(item.area)} className="text-xs font-bold text-blue-600">View analysis</button></td></tr>)}</tbody></table></div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <Card className="p-5"><div className="flex items-center justify-between"><div><div className="text-sm font-bold">Predicted resource requirements</div><div className="text-xs text-slate-500">Potential needs compared with current shared availability.</div></div><Button variant="secondary" onClick={() => navigate(`/app/coordinator/future/resource-allocation?scenario=${encodeURIComponent(state.forecastScenario)}&area=${encodeURIComponent(selectedArea)}`)}>Quantum-Assisted Allocation</Button></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{forecast.resourceRequirements.map((item) => <div key={item.name} className={`rounded-lg border p-3 ${item.shortage ? "border-red-200 bg-red-50" : "border-slate-200 bg-slate-50"}`}><div className="text-xs font-bold text-slate-800">{item.name}</div><div className="mt-2 text-xs text-slate-500">Potential need <strong className="text-slate-800">{item.required}</strong> · Available <strong className="text-slate-800">{item.available}</strong></div><div className={`mt-2 text-xs font-bold ${item.shortage ? "text-red-700" : "text-green-700"}`}>{item.shortage ? `Potential shortage: ${item.shortage}` : "No indicated shortage"}</div></div>)}</div></Card>
        <Card className="p-5"><div className="text-sm font-bold">Forecast limitations</div><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-600">{forecast.limitations.map((item) => <li key={item}>• {item}</li>)}</ul><div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] leading-5 text-slate-500">Emergency coordinators must review simulated outputs, assumptions and current operational information before taking action.</div></Card>
      </div>
    </div>
  );
}

function TrendChart({ title, unit, observed, predicted, horizon }: { title: string; unit: string; observed: number[]; predicted: number[]; horizon: ForecastHorizon }) {
  const width = 560;
  const height = 270;
  const margin = { left: 48, right: 18, top: 22, bottom: 42 };
  const chartWidth = width - margin.left - margin.right;
  const chartHeight = height - margin.top - margin.bottom;
  const currentX = margin.left + chartWidth * 0.48;
  const max = Math.ceil(Math.max(...observed, ...predicted, 1) * 1.14 * (unit === "m" ? 10 : 1)) / (unit === "m" ? 10 : 1);
  const xObserved = (index: number) => margin.left + (currentX - margin.left) * index / Math.max(1, observed.length - 1);
  const xPredicted = (index: number) => currentX + (margin.left + chartWidth - currentX) * (index + 1) / predicted.length;
  const y = (value: number) => margin.top + chartHeight - value / max * chartHeight;
  const observedPoints = observed.map((value, index) => `${xObserved(index)},${y(value)}`).join(" ");
  const predictedPoints = [`${currentX},${y(observed.at(-1) ?? 0)}`, ...predicted.map((value, index) => `${xPredicted(index)},${y(value)}`)].join(" ");
  const horizonHours = horizon === "Current" ? "Now" : horizon.replace(" Hours", "h");
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3"><div><div className="text-sm font-bold text-slate-800">{title}</div><div className="text-[10px] text-slate-500">Fictional observations and scenario projection · {unit}</div></div><div className="flex gap-3 text-[10px] font-semibold text-slate-600"><span className="flex items-center gap-1.5"><span className="h-0.5 w-5 bg-blue-600" /> Historical</span><span className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-teal-600" /> Predicted</span></div></div>
      <svg className="h-64 w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title} chart showing historical observations and ${horizon} predictions`}>
        <rect x={margin.left} y={margin.top} width={chartWidth} height={chartHeight} className="fill-slate-50" rx="4" />
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const gridY = margin.top + chartHeight * ratio;
          const value = max * (1 - ratio);
          return <g key={ratio}><line x1={margin.left} x2={margin.left + chartWidth} y1={gridY} y2={gridY} className="stroke-slate-200" strokeWidth="1" /><text x={margin.left - 8} y={gridY + 4} textAnchor="end" className="fill-slate-500 text-[9px]">{unit === "m" ? value.toFixed(1) : Math.round(value)}</text></g>;
        })}
        <line x1={currentX} x2={currentX} y1={margin.top} y2={margin.top + chartHeight} className="stroke-slate-500" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x={currentX - 20} y={margin.top + 5} width="40" height="18" rx="9" className="fill-slate-700" /><text x={currentX} y={margin.top + 17} textAnchor="middle" className="fill-white text-[9px] font-bold">NOW</text>
        <polyline points={observedPoints} fill="none" className="stroke-blue-600" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <polyline points={predictedPoints} fill="none" className="stroke-teal-600" strokeWidth="3" strokeDasharray="8 6" strokeLinejoin="round" strokeLinecap="round" />
        {observed.map((value, index) => <circle key={`observed-${index}`} cx={xObserved(index)} cy={y(value)} r="3.5" className="fill-white stroke-blue-600" strokeWidth="2"><title>{`Observed ${value} ${unit}`}</title></circle>)}
        {predicted.map((value, index) => <circle key={`predicted-${index}`} cx={xPredicted(index)} cy={y(value)} r="3.5" className="fill-white stroke-teal-600" strokeWidth="2"><title>{`Predicted ${value} ${unit}`}</title></circle>)}
        <text x={margin.left} y={height - 17} textAnchor="start" className="fill-slate-500 text-[9px]">−5h</text><text x={xObserved(2)} y={height - 17} textAnchor="middle" className="fill-slate-500 text-[9px]">−3h</text><text x={currentX} y={height - 17} textAnchor="middle" className="fill-slate-700 text-[9px] font-bold">Current</text><text x={margin.left + chartWidth} y={height - 17} textAnchor="end" className="fill-teal-700 text-[9px] font-bold">{horizonHours === "Now" ? "Near-term" : `+${horizonHours}`}</text>
        <text x="13" y={margin.top + chartHeight / 2} textAnchor="middle" transform={`rotate(-90 13 ${margin.top + chartHeight / 2})`} className="fill-slate-500 text-[9px]">{unit}</text>
      </svg>
    </div>
  );
}
