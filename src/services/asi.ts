import type {
  Activity,
  EmergencyRequest,
  Responder,
  Resource,
  Shelter,
} from "../data/mockData";

export type ForecastHorizon = "Current" | "3 Hours" | "6 Hours" | "12 Hours" | "24 Hours";
export type ForecastScenario =
  | "Improving Conditions"
  | "Continued Heavy Rainfall"
  | "Severe Rainfall and Rising Water Levels";

export interface AsiDataContext {
  requests: EmergencyRequest[];
  resources: Resource[];
  responders: Responder[];
  shelters: Shelter[];
  activities: Activity[];
}

export interface IncidentAnalysis {
  id: string;
  requestId: string;
  generatedAt: string;
  suggestedPriority: "Critical" | "High" | "Medium" | "Low";
  summary: string;
  riskFactors: string[];
  vulnerabilities: string[];
  missingInformation: string[];
  relatedIncidents: Array<{ id: string; reason: string }>;
  responseConsiderations: string[];
  assumptions: string[];
  limitations: string[];
  reviewStatus: "Awaiting review" | "Potentially outdated";
}

export interface SituationAnalysis {
  generatedAt: string;
  summary: string;
  attentionIncidentIds: string[];
  resourceShortages: string[];
  responderConcerns: string[];
  shelterConcerns: string[];
  emergingRisks: string[];
}

export interface AreaForecast {
  area: string;
  currentSeverity: string;
  predictedSeverity: string;
  additionalRequests: string;
  accessRestrictions: string;
  shelterDemand: string;
  risk: "Low" | "Moderate" | "High" | "Severe";
  explanation: string;
}

export interface ForecastResult {
  id: string;
  generatedAt: string;
  scenario: ForecastScenario;
  horizon: ForecastHorizon;
  overallRisk: "Low" | "Moderate" | "High" | "Severe";
  summary: string;
  areas: AreaForecast[];
  additionalRequests: string;
  shelterDemand: string;
  resourceRequirements: Array<{
    name: string;
    required: number;
    available: number;
    shortage: number;
  }>;
  observedRainfall: number[];
  predictedRainfall: number[];
  observedWaterLevel: number[];
  predictedWaterLevel: number[];
  assumptions: string[];
  limitations: string[];
  preparednessActions: string[];
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  references?: Array<{ type: "incident" | "resource" | "responder" | "shelter" | "forecast"; id: string; label: string }>;
  followUps?: string[];
}

export interface AsiConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ConversationMessage[];
  context?: { type: string; id: string; label: string };
}

export interface ResponseStrategy {
  id: string;
  title: string;
  description: string;
  objective: string;
  resources: string[];
  capabilities: string[];
  advantages: string[];
  disadvantages: string[];
  risks: string[];
  dependencies: string[];
  uncertainties: string[];
  feasibility: "Feasible" | "Feasible with constraints" | "Requires additional support";
  complexity: "Low" | "Moderate" | "High";
  urgency: "Immediate" | "Rapid" | "Planned";
}

export interface DecisionRecord {
  id: string;
  requestId: string;
  analysisId: string;
  selectedStrategyId: string;
  selectedStrategyTitle: string;
  preferredStrategyId: string;
  rationale: string;
  decidedBy: string;
  decidedAt: string;
  status: "Confirmed" | "Deferred";
}

const priorityRank = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const areas = ["Taman Sri Muda", "Shah Alam", "Klang", "Meru", "Kapar"];

function stamp(prefix: string) {
  return `${prefix}-${Date.now()}`;
}

export function analyseIncident(request: EmergencyRequest, context: AsiDataContext): IncidentAnalysis {
  const text = `${request.description} ${(request.immediateHazards ?? []).join(" ")}`.toLowerCase();
  const vulnerabilities = request.vulnerabilities ?? [];
  const riskFactors = [...(request.immediateHazards ?? [])];
  if (request.peopleAffected >= 5) riskFactors.push(`${request.peopleAffected} affected individuals`);
  if ((request.vulnerableCount ?? 0) > 0) riskFactors.push("Vulnerable individuals present");
  if (text.includes("rising")) riskFactors.push("Water conditions may worsen");
  const critical = request.peopleAffected >= 5 || (request.vulnerableCount ?? 0) > 0 || text.includes("medical emergency");
  const suggestedPriority = critical ? "Critical" : riskFactors.length >= 2 ? "High" : request.priority;
  const relatedIncidents = context.requests
    .filter((item) => item.id !== request.id)
    .map((item) => {
      const reasons = [];
      if (item.area === request.area) reasons.push(`same affected area (${request.area})`);
      if (item.category === request.category) reasons.push("similar emergency category");
      if (item.immediateHazards?.some((hazard) => request.immediateHazards?.includes(hazard))) reasons.push("shared reported hazard");
      return { id: item.id, reason: reasons.join(" and ") };
    })
    .filter((item) => item.reason)
    .slice(0, 4);
  const missingInformation = [
    !request.latitude || !request.longitude ? "Verified coordinates" : "",
    request.waterDepthM === undefined ? "Confirmed floodwater depth" : "",
    !request.contactNumber ? "Reliable caller contact" : "",
  ].filter(Boolean);
  return {
    id: stamp("ASI-INC"),
    requestId: request.id,
    generatedAt: new Date().toISOString(),
    suggestedPriority,
    summary: `${request.peopleAffected} individual(s) are affected by ${request.category.toLowerCase()} conditions in ${request.area}. ${riskFactors.length ? `Primary concerns include ${riskFactors.slice(0, 3).join(", ").toLowerCase()}.` : "Hazard information remains limited."}`,
    riskFactors: [...new Set(riskFactors)],
    vulnerabilities,
    missingInformation,
    relatedIncidents,
    responseConsiderations: [
      "Verify current access and responder safety before approach.",
      `Review availability of ${request.assistanceTypes?.slice(0, 2).join(" and ") || "requested assistance"}.`,
      "Maintain contact with the reporting party where possible.",
    ],
    assumptions: ["Caller-reported information remains materially current.", "No unreported deterioration has occurred."],
    limitations: ["Simulation uses prototype records rather than verified real-time feeds.", "A coordinator must review all recommendations."],
    reviewStatus: request.lastUpdatedAt && request.asiAssessedAt && new Date(request.lastUpdatedAt) > new Date(request.asiAssessedAt) ? "Potentially outdated" : "Awaiting review",
  };
}

export function analyseSituation(context: AsiDataContext, scenario: ForecastScenario = "Continued Heavy Rainfall"): SituationAnalysis {
  const active = context.requests.filter((item) => !["Resolved", "Closed", "Cancelled"].includes(item.status));
  const attention = active.filter((item) => (item.coordinatorPriority ?? item.asiPriority ?? item.priority) === "Critical");
  const pending = active.filter((item) => item.status.toLowerCase().includes("pending assignment"));
  const lowResources = context.resources.filter((item) => item.available / Math.max(1, item.quantity) < 0.3);
  const nearShelters = context.shelters.filter((item) => item.occupancy / item.capacity >= 0.9);
  const available = context.responders.filter((item) => item.status === "Available").length;
  return {
    generatedAt: new Date().toISOString(),
    summary: `${active.length} active incidents span ${new Set(active.map((item) => item.area)).size} affected areas. ${attention.length} critical incident(s) and ${pending.length} request(s) awaiting assignment require coordination.`,
    attentionIncidentIds: attention.map((item) => item.id),
    resourceShortages: lowResources.map((item) => `${item.name}: ${item.available} of ${item.quantity} units available`),
    responderConcerns: available < 20 ? [`Only ${available} responders are currently available.`] : [],
    shelterConcerns: nearShelters.map((item) => `${item.name} is at ${Math.round(item.occupancy / item.capacity * 100)}% occupancy.`),
    emergingRisks: scenario === "Improving Conditions"
      ? ["Residual access restrictions may continue despite improving rainfall."]
      : ["Additional access restrictions may emerge around Taman Sri Muda and Klang.", "Incident demand may rise if heavy rainfall continues."],
  };
}

export function generateForecast(context: AsiDataContext, scenario: ForecastScenario, horizon: ForecastHorizon): ForecastResult {
  const horizonFactor = { Current: 0, "3 Hours": 1, "6 Hours": 2, "12 Hours": 3, "24 Hours": 4 }[horizon];
  const scenarioFactor = scenario === "Improving Conditions" ? -1 : scenario === "Continued Heavy Rainfall" ? 1 : 2;
  const intensity = Math.max(0, horizonFactor + scenarioFactor);
  const rainfallTrend = scenario === "Improving Conditions" ? -8 : scenario === "Continued Heavy Rainfall" ? 7 : 14;
  const waterTrend = scenario === "Improving Conditions" ? -0.08 : scenario === "Continued Heavy Rainfall" ? 0.1 : 0.18;
  const horizonScale = Math.max(0.4, horizonFactor || 0.4);
  const overallRisk = intensity >= 5 ? "Severe" : intensity >= 3 ? "High" : intensity >= 1 ? "Moderate" : "Low";
  const areaForecasts: AreaForecast[] = areas.map((area, index) => {
    const local = Math.max(0, intensity + (area === "Taman Sri Muda" ? 1 : area === "Klang" ? 0.5 : -index * 0.15));
    const risk = local >= 5 ? "Severe" : local >= 3 ? "High" : local >= 1 ? "Moderate" : "Low";
    return {
      area,
      currentSeverity: context.requests.some((item) => item.area === area && (item.coordinatorPriority ?? item.priority) === "Critical") ? "High" : "Moderate",
      predictedSeverity: risk,
      additionalRequests: local <= 0 ? "0–2" : local >= 5 ? "10–16" : local >= 3 ? "6–10" : "2–6",
      accessRestrictions: local >= 4 ? "Multiple routes potentially restricted" : local >= 2 ? "Localized restrictions possible" : "Existing restrictions may ease",
      shelterDemand: local >= 4 ? "80–140 additional spaces" : local >= 2 ? "30–80 additional spaces" : "0–30 additional spaces",
      risk,
      explanation: `${scenario} over the next ${horizon.toLowerCase()} could produce ${risk.toLowerCase()} localized flood risk in ${area}.`,
    };
  });
  const resourceNames = [
    ["Rescue boats", 2], ["Life jackets", 30], ["Medical assistance kits", 6],
    ["Responder teams", 2], ["4WD vehicles", 3], ["Shelter spaces", 60],
  ] as const;
  const requirements = resourceNames.map(([name, base]) => {
    const required = Math.max(0, Math.round(base * Math.max(0, intensity) / 2));
    const matching = context.resources.find((item) => item.name.toLowerCase().includes(name.split(" ")[0].toLowerCase()));
    const available = name === "Responder teams"
      ? context.responders.filter((item) => item.status === "Available").length
      : name === "Shelter spaces"
        ? context.shelters.reduce((sum, item) => sum + Math.max(0, item.capacity - item.occupancy), 0)
        : matching?.available ?? 0;
    return { name, required, available, shortage: Math.max(0, required - available) };
  });
  return {
    id: stamp("ASI-FC"),
    generatedAt: new Date().toISOString(),
    scenario,
    horizon,
    overallRisk,
    summary: `${scenario} produces a ${overallRisk.toLowerCase()} simulated outlook for the ${horizon.toLowerCase()} horizon. Taman Sri Muda and Klang remain the principal areas requiring preparedness review.`,
    areas: areaForecasts,
    additionalRequests: intensity <= 0 ? "0–4" : intensity >= 5 ? "24–40" : intensity >= 3 ? "14–26" : "6–14",
    shelterDemand: intensity <= 0 ? "0–40 spaces" : intensity >= 5 ? "240–420 spaces" : intensity >= 3 ? "120–260 spaces" : "40–140 spaces",
    resourceRequirements: requirements,
    observedRainfall: [18, 27, 39, 54, 71, 86],
    predictedRainfall: Array.from({ length: 6 }, (_, index) => Math.max(4, Math.round(86 + rainfallTrend * horizonScale * ((index + 1) / 3)))),
    observedWaterLevel: [0.72, 0.88, 1.06, 1.29, 1.54, 1.8],
    predictedWaterLevel: Array.from({ length: 6 }, (_, index) => Number(Math.max(0.5, 1.8 + waterTrend * horizonScale * (index + 1)).toFixed(2))),
    assumptions: ["Scenario rainfall continues across the selected horizon.", "Current resource availability remains unchanged.", "No major drainage failure is introduced."],
    limitations: ["Forecasts are simulated for the alpha prototype.", "Boundaries are schematic and not verified real-world flood extents.", "Actual conditions may differ materially."],
    preparednessActions: ["Review rescue boat readiness.", "Confirm access routes to high-risk areas.", "Contact shelters approaching capacity.", "Maintain reserve responder coverage."],
  };
}

export function generateStrategies(request: EmergencyRequest, context: AsiDataContext, safetyWeight = 3): { analysisId: string; preferredId: string; strategies: ResponseStrategy[] } {
  const waterRescue = request.category.toLowerCase().includes("rescue") || request.immediateHazards?.some((item) => item.toLowerCase().includes("water"));
  const availableBoat = context.resources.find((item) => item.name.toLowerCase().includes("boat"))?.available ?? 0;
  const availableQualified = context.responders.filter((item) => item.status === "Available" && item.skills?.some((skill) => /water|flood|boat/i.test(skill))).length;
  const directFeasibility = availableBoat > 0 && availableQualified > 0 ? "Feasible" : "Requires additional support";
  const commonUncertainty = ["Road and water access conditions require field verification.", "Incident information may change before deployment."];
  const strategies: ResponseStrategy[] = waterRescue ? [
    {
      id: "STR-A", title: "Immediate Direct Rescue", description: "Deploy a qualified water-rescue unit directly after an access and safety check.", objective: "Reach affected individuals as rapidly as safely possible.",
      resources: ["Rescue boat", "Life jackets", "Medical assistance kit"], capabilities: ["Water rescue", "Boat operation", "First aid"],
      advantages: ["Fastest potential contact with affected individuals", "Directly addresses immediate life-safety risk"], disadvantages: ["Higher exposure to uncertain access conditions"], risks: ["Strong currents", "Electrical or structural hazards"], dependencies: ["Safe launch point", "Qualified crew availability"], uncertainties: commonUncertainty,
      feasibility: directFeasibility, complexity: "Moderate", urgency: "Immediate",
    },
    {
      id: "STR-B", title: "Staged Rescue Operation", description: "Establish a safe staging location and verify access before approaching the property.", objective: "Balance response speed with responder safety.",
      resources: ["Rescue boat", "4WD vehicle", "Communications equipment"], capabilities: ["Flood rescue", "Access assessment", "Evacuation coordination"],
      advantages: ["Improves access awareness", "Reduces avoidable responder exposure"], disadvantages: ["May delay direct contact"], risks: ["Conditions may worsen during staging"], dependencies: ["Suitable staging area", "Reliable communications"], uncertainties: commonUncertainty,
      feasibility: availableBoat > 0 ? "Feasible" : "Requires additional support", complexity: "Moderate", urgency: "Rapid",
    },
    {
      id: "STR-C", title: "Coordinated Multi-Agency Response", description: "Coordinate nearby agency capabilities and medical support for a reinforced operation.", objective: "Increase capability where local resources may be insufficient.",
      resources: ["Additional rescue crew", "Medical support", "Evacuation transport"], capabilities: ["Multi-agency coordination", "Water rescue", "Emergency medical assistance"],
      advantages: ["Broader capability and contingency cover"], disadvantages: ["Longer coordination time", "Higher operational complexity"], risks: ["Communication or command delays"], dependencies: ["Partner agency availability", "Shared command channel"], uncertainties: commonUncertainty,
      feasibility: "Feasible with constraints", complexity: "High", urgency: "Planned",
    },
  ] : [
    {
      id: "STR-A", title: "Targeted Immediate Assistance", description: `Deploy a small qualified team with the requested ${request.assistanceTypes?.slice(0, 2).join(" and ") || "support equipment"}.`, objective: "Address the reported need with minimal delay.",
      resources: request.assistanceTypes ?? request.requiredResources, capabilities: ["First aid", "Logistics support"], advantages: ["Rapid, focused response"], disadvantages: ["Limited contingency capacity"], risks: ["Incomplete incident information"], dependencies: ["Access route availability"], uncertainties: commonUncertainty, feasibility: availableQualified > 0 ? "Feasible" : "Feasible with constraints", complexity: "Low", urgency: "Immediate",
    },
    {
      id: "STR-B", title: "Assessment-led Response", description: "Send an assessment unit before committing broader operational resources.", objective: "Reduce uncertainty before deployment.", resources: ["4WD vehicle", "Communications equipment"], capabilities: ["Situation assessment", "First aid"], advantages: ["Improves information quality"], disadvantages: ["Delays full assistance"], risks: ["Need may escalate"], dependencies: ["Safe access"], uncertainties: commonUncertainty, feasibility: "Feasible", complexity: "Low", urgency: "Rapid",
    },
    {
      id: "STR-C", title: "Area-coordinated Support", description: `Coordinate this incident with other active requests in ${request.area}.`, objective: "Use shared area logistics efficiently.", resources: ["Area logistics support", "Evacuation transport"], capabilities: ["Coordination", "Logistics support"], advantages: ["Efficient area coverage"], disadvantages: ["More complex scheduling"], risks: ["Competing priorities"], dependencies: ["Compatible nearby operations"], uncertainties: commonUncertainty, feasibility: "Feasible with constraints", complexity: "High", urgency: "Planned",
    },
  ];
  const feasible = strategies.find((item) => item.feasibility === "Feasible");
  return { analysisId: stamp("ASI-DS"), preferredId: safetyWeight >= 4 ? "STR-B" : feasible?.id ?? "STR-B", strategies };
}

export function answerQuery(query: string, context: AsiDataContext, role: "helpline" | "coordinator", activeEntityId?: string): ConversationMessage {
  const lower = query.toLowerCase();
  const requestId = lower.match(/req-\d+/i)?.[0].toUpperCase() ?? (activeEntityId?.startsWith("REQ-") ? activeEntityId : undefined);
  const request = requestId ? context.requests.find((item) => item.id === requestId) : undefined;
  const refs: ConversationMessage["references"] = [];
  let text = "";
  if (request && /compare|strateg/.test(lower) && role === "coordinator") {
    const generated = generateStrategies(request, context);
    text = `Three response strategies were generated for ${request.id}: ${generated.strategies.map((item) => `${item.title} (${item.feasibility})`).join("; ")}. The simulated preferred option is ${generated.strategies.find((item) => item.id === generated.preferredId)?.title}. No operational action has been taken.`;
    refs.push({ type: "incident", id: request.id, label: request.id });
  } else if (request && /resource|equipment|available/.test(lower)) {
    const requested = request.assistanceTypes ?? request.requiredResources;
    const matching = context.resources.filter((item) => requested.some((need) => item.name.toLowerCase().includes(need.split(" ")[0].toLowerCase())));
    text = `${request.id} requests ${requested.join(", ")}. Matching recorded availability: ${matching.length ? matching.map((item) => `${item.name}: ${item.available}`).join("; ") : "no direct inventory match was found"}.`;
    matching.forEach((item) => refs.push({ type: "resource", id: item.id, label: item.name }));
    refs.push({ type: "incident", id: request.id, label: request.id });
  } else if (request) {
    refs.push({ type: "incident", id: request.id, label: request.id });
    text = `${request.id} is a ${request.coordinatorPriority ?? request.asiPriority ?? request.priority} priority ${request.category.toLowerCase()} incident in ${request.area}. Current status: ${request.status}. ${request.peopleAffected} individual(s) are reported affected. ${request.assignedTeam ? `Assigned to ${request.assignedTeam}.` : "It is awaiting responder assignment."}`;
  } else if (/summarize|current situation|operational bottleneck|immediate attention/.test(lower)) {
    const situation = analyseSituation(context);
    text = `${situation.summary} ${situation.resourceShortages.length ? `Potential shortages: ${situation.resourceShortages.join("; ")}.` : "No current inventory category is below the simulated shortage threshold."}`;
    situation.attentionIncidentIds.slice(0, 5).forEach((id) => refs.push({ type: "incident", id, label: id }));
  } else if (/resource|boat|shortage|available/.test(lower) && !/responder|shelter/.test(lower)) {
    const resources = context.resources.filter((item) => item.available > 0);
    text = resources.length ? `Current available inventory includes ${resources.slice(0, 6).map((item) => `${item.name}: ${item.available}`).join("; ")}.` : "No available resource inventory was found.";
    resources.slice(0, 5).forEach((item) => refs.push({ type: "resource", id: item.id, label: item.name }));
  } else if (/responder|team|skill|boat operation/.test(lower)) {
    if (role === "helpline") {
      text = "Responder capability details are restricted to emergency coordinators. I can provide the assignment status of a specific request.";
    } else {
      const available = context.responders.filter((item) => item.status === "Available" && (!/boat/.test(lower) || item.skills?.some((skill) => /boat|water|flood/i.test(skill))));
      text = `${available.length} matching responder(s) are available. ${available.slice(0, 5).map((item) => `${item.id} (${item.skills?.join(", ")})`).join("; ")}.`;
      available.slice(0, 5).forEach((item) => refs.push({ type: "responder", id: item.id, label: item.callSign }));
    }
  } else if (/shelter|capacity|spaces|medical facilities/.test(lower)) {
    const shelters = context.shelters.filter((item) => !/medical/.test(lower) || item.facilities?.some((facility) => /medical/i.test(facility)));
    text = shelters.length ? shelters.slice(0, 5).map((item) => `${item.name}: ${Math.max(0, item.capacity - item.occupancy)} spaces available (${Math.round(item.occupancy / item.capacity * 100)}% occupied)`).join("; ") : "No matching shelters were found.";
    shelters.slice(0, 5).forEach((item) => refs.push({ type: "shelter", id: item.id, label: item.name }));
  } else if (/forecast|next six|next 6|future risk|flood development/.test(lower)) {
    if (role === "helpline") {
      text = "Predictive operational intelligence is restricted to emergency coordinators. I can summarize confirmed request information.";
    } else {
      const forecast = generateForecast(context, "Continued Heavy Rainfall", "6 Hours");
      text = `${forecast.summary} Potential additional demand is ${forecast.additionalRequests} requests and ${forecast.shelterDemand}. This is a simulated scenario, not a verified forecast.`;
      refs.push({ type: "forecast", id: forecast.id, label: "6-hour forecast" });
    }
  } else if (/critical|incident|request|awaiting assignment/.test(lower)) {
    const matches = context.requests.filter((item) => /critical/.test(lower)
      ? (item.coordinatorPriority ?? item.asiPriority ?? item.priority) === "Critical"
      : /awaiting assignment/.test(lower) ? item.status.toLowerCase().includes("pending assignment") : !["Resolved", "Closed", "Cancelled"].includes(item.status));
    text = matches.length ? `${matches.length} matching incident(s): ${matches.slice(0, 8).map((item) => `${item.id} in ${item.area} (${item.status})`).join("; ")}.` : "No matching incidents were found.";
    matches.slice(0, 8).forEach((item) => refs.push({ type: "incident", id: item.id, label: item.id }));
  } else {
    text = "I could not retrieve sufficient information for that question. Try asking about an incident ID, critical incidents, available resources, responder availability, shelter capacity, or a six-hour forecast.";
  }
  return {
    id: stamp("MSG"),
    role: "assistant",
    text,
    timestamp: new Date().toISOString(),
    references: refs,
    followUps: ["Which incidents require immediate attention?", "Identify potential resource shortages.", "Summarize recent operational activity."],
  };
}
