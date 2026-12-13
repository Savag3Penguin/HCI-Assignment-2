import type { EmergencyRequest, Responder, ResponderTeam, Resource, Shelter } from "../data/mockData";

export type OptimizationCategory = "Resource Allocation" | "Responder Assignment" | "Route Planning";
export type OptimizationStatus =
  | "Configuration Required"
  | "Preparing Inputs"
  | "Generating Candidate Solutions"
  | "Validating Constraints"
  | "Results Available"
  | "No Feasible Solution"
  | "Awaiting Review"
  | "Approved"
  | "Rejected"
  | "Outdated";

export interface ConstraintResult {
  label: string;
  type: "Hard" | "Coverage";
  status: "Passed" | "Warning" | "Failed";
  detail: string;
}

export interface ResourceProposal {
  requestId: string;
  resourceId: string;
  resourceName: string;
  required: number;
  existing: number;
  proposed: number;
  unmet: number;
  source: string;
}

export interface ResponderProposal {
  requestId: string;
  targetId: string;
  targetLabel: string;
  responderIds: string[];
  requiredSkills: string[];
  coveredSkills: string[];
  missingSkills: string[];
  distanceKm: number;
}

export type TransportMode = "Rescue vehicle" | "Standard vehicle" | "Rescue boat" | "On-foot evacuation";

export interface RouteSegment {
  id: string;
  name: string;
  distanceKm: number;
  minutes: number;
  modes: TransportMode[];
  accessibility: "Open" | "Restricted" | "Closed";
  hazard: "None" | "Floodwater" | "Debris" | "Strong current";
  observedAt: string;
}

export interface RouteProposal {
  routeId: string;
  name: string;
  segmentIds: string[];
  distanceKm: number;
  minutes: number;
  mode: TransportMode;
  accessibility: "Feasible" | "Restricted" | "Excluded";
  hazards: string[];
  rationale: string;
  violations: string[];
}

export interface CandidateSolution {
  id: string;
  title: string;
  description: string;
  resourceProposals?: ResourceProposal[];
  responderProposals?: ResponderProposal[];
  routeProposal?: RouteProposal;
  constraints: ConstraintResult[];
  explanation: string[];
  assumptions: string[];
  limitations: string[];
  reviewStatus: "Awaiting Review" | "Approved" | "Rejected";
}

export interface OptimizationRun {
  id: string;
  category: OptimizationCategory;
  mode: string;
  incidentIds: string[];
  generatedAt: string;
  inputSignature: string;
  objectives: Record<string, number>;
  constraints: string[];
  candidates: CandidateSolution[];
  selectedSolutionId?: string;
  status: OptimizationStatus;
  responsibleCoordinator?: string;
  approvedAt?: string;
  context?: Record<string, string>;
}

export interface ApprovedRouteRecord {
  id: string;
  runId: string;
  incidentId: string;
  assignmentId?: string;
  origin: string;
  destination: string;
  mode: TransportMode;
  segmentIds: string[];
  distanceKm: number;
  minutes: number;
  restrictions: string[];
  forecastContext?: string;
  notes?: string;
  approvedBy: string;
  approvedAt: string;
  status: "Approved" | "Requires Review";
}

export interface OptimizationContext {
  requests: EmergencyRequest[];
  resources: Resource[];
  responders: Responder[];
  teams: ResponderTeam[];
  shelters: Shelter[];
  assignmentIds: string[];
  forecastScenario?: string;
  forecastHorizon?: string;
}

export function inputSignature(context: OptimizationContext) {
  return JSON.stringify({
    requests: context.requests.map((item) => [item.id, item.lastUpdatedAt, item.status, item.requiredResources]),
    resources: context.resources.map((item) => [item.id, item.available, item.condition]),
    responders: context.responders.map((item) => [item.id, item.status, item.currentAssignmentId]),
    shelters: context.shelters.map((item) => [item.id, item.occupancy, item.status]),
    assignments: context.assignmentIds,
    forecast: [context.forecastScenario, context.forecastHorizon],
  });
}

export function isRunOutdated(run: OptimizationRun, context: OptimizationContext) {
  return run.inputSignature !== inputSignature(context);
}

const needRules: Array<{ match: RegExp; resource: RegExp; quantity: (request: EmergencyRequest) => number }> = [
  { match: /boat/i, resource: /boat/i, quantity: () => 1 },
  { match: /life jacket|rescue equipment/i, resource: /life jacket|safety/i, quantity: (request) => Math.max(1, request.peopleAffected) },
  { match: /medical/i, resource: /medical/i, quantity: () => 1 },
  { match: /evacuation|transport/i, resource: /vehicle|transport/i, quantity: () => 1 },
  { match: /food|water/i, resource: /food|water/i, quantity: (request) => Math.max(1, request.peopleAffected) },
];

function requestRequirements(request: EmergencyRequest, resources: Resource[]) {
  const needs = request.assistanceTypes ?? request.requiredResources;
  return needRules.flatMap((rule) => {
    if (!needs.some((need) => rule.match.test(need))) return [];
    const resource = resources.find((item) => rule.resource.test(`${item.name} ${item.category ?? item.type}`));
    return resource ? [{ resource, required: rule.quantity(request) }] : [];
  });
}

const priorityRank = { Critical: 4, High: 3, Medium: 2, Low: 1 };

function buildResourcePlan(
  title: string,
  requests: EmergencyRequest[],
  resources: Resource[],
  reserveByResource: Record<string, number>,
  order: "priority" | "balanced" | "reserve",
): CandidateSolution {
  const remaining = Object.fromEntries(resources.map((item) => [item.id, Math.max(0, item.available - (reserveByResource[item.id] ?? 0))]));
  const ordered = [...requests].sort((a, b) => order === "balanced" ? a.id.localeCompare(b.id) : priorityRank[b.coordinatorPriority ?? b.asiPriority ?? b.priority] - priorityRank[a.coordinatorPriority ?? a.asiPriority ?? a.priority]);
  const proposals: ResourceProposal[] = [];
  for (const request of ordered) {
    for (const requirement of requestRequirements(request, resources)) {
      const activeExisting = (request.allocatedResources ?? []).some((entry) => entry.toLowerCase().includes(requirement.resource.name.toLowerCase())) ? 1 : 0;
      const outstanding = Math.max(0, requirement.required - activeExisting);
      const cap = order === "reserve" ? Math.max(0, Math.ceil(outstanding * 0.7)) : outstanding;
      const proposed = Math.min(cap, remaining[requirement.resource.id] ?? 0);
      remaining[requirement.resource.id] -= proposed;
      proposals.push({
        requestId: request.id,
        resourceId: requirement.resource.id,
        resourceName: requirement.resource.name,
        required: requirement.required,
        existing: activeExisting,
        proposed,
        unmet: Math.max(0, outstanding - proposed),
        source: requirement.resource.location,
      });
    }
  }
  const hardFailure = proposals.some((item) => item.proposed < 0) || resources.some((item) => (remaining[item.id] ?? 0) < 0);
  const unmet = proposals.reduce((sum, item) => sum + item.unmet, 0);
  return {
    id: `SOL-${order.toUpperCase()}`,
    title,
    description: order === "priority" ? "Supplies critical incidents first." : order === "balanced" ? "Distributes available inventory across incidents in request order." : "Maintains a larger operational reserve where demand permits.",
    resourceProposals: proposals,
    constraints: [
      { label: "Inventory availability", type: "Hard", status: hardFailure ? "Failed" : "Passed", detail: hardFailure ? "A proposal exceeds inventory." : "No proposed quantity exceeds available inventory." },
      { label: "Minimum reserve", type: "Hard", status: "Passed", detail: "Configured reserve quantities remain unallocated." },
      { label: "Outstanding requirements", type: "Coverage", status: unmet ? "Warning" : "Passed", detail: unmet ? `${unmet} requirement unit(s) remain unmet.` : "All mapped requirements are covered." },
    ],
    explanation: [`${proposals.filter((item) => item.unmet === 0).length} mapped requirements are fully supplied.`, order === "priority" ? "Confirmed or recommended priority determined processing order." : "The selected distribution preference determined processing order."],
    assumptions: ["Requested assistance labels are mapped to compatible inventory categories.", "Recorded inventory availability is current at generation time."],
    limitations: ["Transport capacity and loading time are illustrative.", "Unmapped free-text requirements require coordinator review."],
    reviewStatus: "Awaiting Review",
  };
}

export function optimizeResources(
  runId: string,
  requests: EmergencyRequest[],
  resources: Resource[],
  reserveByResource: Record<string, number>,
  objectives: Record<string, number>,
  context: OptimizationContext,
  mode: string,
): OptimizationRun {
  const candidates = [
    buildResourcePlan("Priority-Focused Plan", requests, resources, reserveByResource, "priority"),
    buildResourcePlan("Balanced Coverage Plan", requests, resources, reserveByResource, "balanced"),
    buildResourcePlan("Reserve-Preservation Plan", requests, resources, reserveByResource, "reserve"),
  ];
  return {
    id: runId,
    category: "Resource Allocation",
    mode,
    incidentIds: requests.map((item) => item.id),
    generatedAt: new Date().toISOString(),
    inputSignature: inputSignature(context),
    objectives,
    constraints: ["Inventory cannot be exceeded", "Existing allocations remain committed", "Configured reserve must be preserved"],
    candidates,
    selectedSolutionId: objectives.reservePreservation > objectives.criticalCoverage ? "SOL-RESERVE" : "SOL-PRIORITY",
    status: candidates.some((item) => item.constraints.every((constraint) => constraint.status !== "Failed")) ? "Awaiting Review" : "No Feasible Solution",
  };
}

function requiredSkills(request: EmergencyRequest) {
  if (/rescue|evacuation/i.test(request.category)) return ["Flood rescue", "Water rescue"];
  if (/medical/i.test(request.category)) return ["Emergency medical assistance", "First aid"];
  if (/infrastructure|access/i.test(request.category)) return ["Search and rescue", "Logistics support"];
  return ["Flood rescue", "First aid"];
}

function normalizedSkills(responder: Responder) {
  return (responder.skills ?? [responder.specialization]).map((item) => item.toLowerCase());
}

function candidateForRequest(
  request: EmergencyRequest,
  responders: Responder[],
  teams: ResponderTeam[],
  used: Set<string>,
  preference: "capability" | "distance" | "balance",
): ResponderProposal | null {
  const required = requiredSkills(request);
  const available = responders.filter((item) => item.status === "Available" && !item.currentAssignmentId && !used.has(item.id));
  const teamOptions = teams.map((team) => ({
    team,
    members: team.responderIds.map((id) => available.find((item) => item.id === id)).filter(Boolean) as Responder[],
  })).filter((item) => item.members.length && item.members.length === item.team.responderIds.length);
  const evaluatedTeams = teamOptions.map(({ team, members }) => {
    const skills = [...new Set(members.flatMap(normalizedSkills))];
    const covered = required.filter((skill) => skills.some((entry) => entry.includes(skill.toLowerCase()) || skill.toLowerCase().includes(entry)));
    const distance = members.reduce((sum, item) => sum + Math.abs(item.latitude - 3.04) * 65 + Math.abs(item.longitude - 101.55) * 45, 0) / members.length;
    return { targetId: team.id, label: team.name, members, covered, distance };
  });
  const evaluatedIndividuals = available.map((item) => {
    const skills = normalizedSkills(item);
    const covered = required.filter((skill) => skills.some((entry) => entry.includes(skill.toLowerCase()) || skill.toLowerCase().includes(entry)));
    return { targetId: item.id, label: item.callSign, members: [item], covered, distance: Math.abs(item.latitude - 3.04) * 65 + Math.abs(item.longitude - 101.55) * 45 };
  });
  const all = [...evaluatedTeams, ...evaluatedIndividuals].sort((a, b) =>
    preference === "distance"
      ? a.distance - b.distance || b.covered.length - a.covered.length
      : b.covered.length - a.covered.length || (preference === "balance" ? a.members.length - b.members.length : a.distance - b.distance),
  );
  const selected = all[0];
  if (!selected) return null;
  selected.members.forEach((item) => used.add(item.id));
  return {
    requestId: request.id,
    targetId: selected.targetId,
    targetLabel: selected.label,
    responderIds: selected.members.map((item) => item.id),
    requiredSkills: required,
    coveredSkills: selected.covered,
    missingSkills: required.filter((skill) => !selected.covered.includes(skill)),
    distanceKm: Number(selected.distance.toFixed(1)),
  };
}

function buildResponderPlan(title: string, requests: EmergencyRequest[], responders: Responder[], teams: ResponderTeam[], preference: "capability" | "distance" | "balance"): CandidateSolution {
  const used = new Set<string>();
  const proposals = requests
    .sort((a, b) => priorityRank[b.coordinatorPriority ?? b.asiPriority ?? b.priority] - priorityRank[a.coordinatorPriority ?? a.asiPriority ?? a.priority])
    .map((request) => candidateForRequest(request, responders, teams, used, preference))
    .filter(Boolean) as ResponderProposal[];
  const missingMandatory = proposals.reduce((sum, item) => sum + item.missingSkills.length, 0);
  const unassigned = requests.length - proposals.length;
  return {
    id: `SOL-${preference.toUpperCase()}`,
    title,
    description: `${preference === "capability" ? "Maximizes mandatory capability coverage" : preference === "distance" ? "Prioritizes lower illustrative travel distance" : "Preserves more responders while distributing work"}.`,
    responderProposals: proposals,
    constraints: [
      { label: "Responder availability", type: "Hard", status: unassigned ? "Warning" : "Passed", detail: unassigned ? `${unassigned} incident(s) have no available candidate.` : "All proposed responders are recorded as available." },
      { label: "Assignment conflicts", type: "Hard", status: "Passed", detail: "No responder is proposed for more than one incident." },
      { label: "Mandatory capability coverage", type: "Hard", status: missingMandatory ? "Failed" : "Passed", detail: missingMandatory ? `${missingMandatory} mandatory capability requirement(s) are missing.` : "All mandatory capabilities are collectively covered." },
    ],
    explanation: [`${proposals.length} incident assignment(s) were generated.`, "Existing team membership is evaluated collectively; team members are not reused independently."],
    assumptions: ["Responder coordinates are illustrative last-reported positions.", "Skills listed in responder profiles are current."],
    limitations: ["Travel distance is schematic rather than road-network distance."],
    reviewStatus: "Awaiting Review",
  };
}

export function optimizeResponders(runId: string, requests: EmergencyRequest[], context: OptimizationContext, objectives: Record<string, number>, mode: string): OptimizationRun {
  const candidates = [
    buildResponderPlan("Capability-Focused Team", [...requests], context.responders, context.teams, "capability"),
    buildResponderPlan("Response-Efficiency Team", [...requests], context.responders, context.teams, "distance"),
    buildResponderPlan("Workload-Balanced Team", [...requests], context.responders, context.teams, "balance"),
  ];
  return {
    id: runId,
    category: "Responder Assignment",
    mode,
    incidentIds: requests.map((item) => item.id),
    generatedAt: new Date().toISOString(),
    inputSignature: inputSignature(context),
    objectives,
    constraints: ["Unavailable responders are excluded", "Active assignments cannot conflict", "Mandatory capabilities must be covered"],
    candidates,
    selectedSolutionId: objectives.skillCoverage >= objectives.responseEfficiency ? "SOL-CAPABILITY" : "SOL-DISTANCE",
    status: candidates.some((item) => item.constraints.every((constraint) => constraint.status !== "Failed")) ? "Awaiting Review" : "No Feasible Solution",
  };
}

export const routeSegments: RouteSegment[] = [
  { id: "SEG-A1", name: "Operations Base → Persiaran Kayangan", distanceKm: 3.1, minutes: 6, modes: ["Rescue vehicle", "Standard vehicle"], accessibility: "Open", hazard: "None", observedAt: "2026-11-18T10:10:00+08:00" },
  { id: "SEG-A2", name: "Persiaran Kayangan → Taman Sri Muda", distanceKm: 5.3, minutes: 12, modes: ["Rescue vehicle", "Standard vehicle"], accessibility: "Restricted", hazard: "Floodwater", observedAt: "2026-11-18T10:10:00+08:00" },
  { id: "SEG-B1", name: "Operations Base → KESAS interchange", distanceKm: 4.8, minutes: 8, modes: ["Rescue vehicle", "Standard vehicle"], accessibility: "Open", hazard: "None", observedAt: "2026-11-18T10:05:00+08:00" },
  { id: "SEG-B2", name: "KESAS interchange → Jalan Kebun", distanceKm: 4.2, minutes: 9, modes: ["Rescue vehicle", "Standard vehicle"], accessibility: "Open", hazard: "Debris", observedAt: "2026-11-18T10:05:00+08:00" },
  { id: "SEG-B3", name: "Jalan Kebun → Taman Sri Muda", distanceKm: 3.4, minutes: 8, modes: ["Rescue vehicle"], accessibility: "Open", hazard: "Floodwater", observedAt: "2026-11-18T10:05:00+08:00" },
  { id: "SEG-C1", name: "Boat launch → Sungai Klang channel", distanceKm: 3.0, minutes: 10, modes: ["Rescue boat"], accessibility: "Open", hazard: "Strong current", observedAt: "2026-11-18T10:12:00+08:00" },
  { id: "SEG-C2", name: "Sungai Klang channel → Sri Muda access", distanceKm: 4.2, minutes: 14, modes: ["Rescue boat"], accessibility: "Restricted", hazard: "Strong current", observedAt: "2026-11-18T10:12:00+08:00" },
  { id: "SEG-X1", name: "Direct Federal Highway access", distanceKm: 6.8, minutes: 9, modes: ["Rescue vehicle", "Standard vehicle"], accessibility: "Closed", hazard: "Floodwater", observedAt: "2026-11-18T10:15:00+08:00" },
  { id: "SEG-W1", name: "Community footpath", distanceKm: 4.6, minutes: 55, modes: ["On-foot evacuation"], accessibility: "Restricted", hazard: "Debris", observedAt: "2026-11-18T09:55:00+08:00" },
];

function routeFromSegments(id: string, name: string, segmentIds: string[], mode: TransportMode, rationale: string): RouteProposal {
  const segments = segmentIds.map((segmentId) => routeSegments.find((item) => item.id === segmentId)).filter(Boolean) as RouteSegment[];
  const violations = segments.flatMap((segment) => [
    ...(segment.accessibility === "Closed" ? [`${segment.name} is closed`] : []),
    ...(!segment.modes.includes(mode) ? [`${segment.name} is incompatible with ${mode}`] : []),
  ]);
  return {
    routeId: id,
    name,
    segmentIds,
    distanceKm: Number(segments.reduce((sum, item) => sum + item.distanceKm, 0).toFixed(1)),
    minutes: segments.reduce((sum, item) => sum + item.minutes, 0),
    mode,
    accessibility: violations.length ? "Excluded" : segments.some((item) => item.accessibility === "Restricted") ? "Restricted" : "Feasible",
    hazards: [...new Set(segments.filter((item) => item.hazard !== "None").map((item) => item.hazard))],
    rationale,
    violations,
  };
}

export function optimizeRoutes(runId: string, incident: EmergencyRequest, origin: string, destination: string, mode: TransportMode, objectives: Record<string, number>, context: OptimizationContext): OptimizationRun {
  const routeOptions = mode === "Rescue boat"
    ? [
        routeFromSegments("RTE-WATER", "Water Access Route", ["SEG-C1", "SEG-C2"], mode, "Uses the fictional navigable response channel while flagging strong-current exposure."),
        routeFromSegments("RTE-ROAD-INVALID", "Road Baseline", ["SEG-A1", "SEG-A2"], mode, "Excluded because ordinary road segments are incompatible with rescue boats."),
      ]
    : mode === "On-foot evacuation"
      ? [routeFromSegments("RTE-FOOT", "Community Evacuation Path", ["SEG-W1"], mode, "Only recorded on-foot connection in the schematic network.")]
      : [
          routeFromSegments("RTE-SAFE", "Constraint-Aware Southern Route", ["SEG-B1", "SEG-B2", "SEG-B3"], mode, "Avoids the confirmed closure and uses open or restricted compatible segments."),
          routeFromSegments("RTE-DIRECT", "Direct Restricted Route", ["SEG-A1", "SEG-A2"], mode, "Shorter path with reported floodwater exposure."),
          routeFromSegments("RTE-SHORTEST-EXCLUDED", "Shortest-Distance Baseline", ["SEG-X1"], mode, "Distance-focused baseline excluded due to a confirmed road closure."),
        ];
  const candidates = routeOptions.map<CandidateSolution>((route) => ({
    id: `SOL-${route.routeId}`,
    title: route.name,
    description: `${route.distanceKm} km · approximately ${route.minutes} minutes · ${route.accessibility}`,
    routeProposal: route,
    constraints: [
      { label: "Road or channel accessibility", type: "Hard", status: route.violations.some((item) => item.includes("closed")) ? "Failed" : route.accessibility === "Restricted" ? "Warning" : "Passed", detail: route.violations[0] ?? `${route.accessibility} under recorded conditions.` },
      { label: "Transport compatibility", type: "Hard", status: route.violations.some((item) => item.includes("incompatible")) ? "Failed" : "Passed", detail: route.violations.find((item) => item.includes("incompatible")) ?? `${mode} is compatible with all route segments.` },
    ],
    explanation: [route.rationale, route.hazards.length ? `Reported hazard exposure: ${route.hazards.join(", ")}.` : "No route hazards are recorded."],
    assumptions: ["Traversal times are illustrative estimates for the fictional network.", `Origin interpreted as ${origin}; destination interpreted as ${destination}.`],
    limitations: ["This schematic route is not verified field navigation guidance.", "Accessibility may change after the observation timestamp."],
    reviewStatus: "Awaiting Review",
  }));
  const feasible = candidates.filter((item) => item.constraints.every((constraint) => constraint.status !== "Failed"));
  const preferred = [...feasible].sort((a, b) => {
    const routeA = a.routeProposal!;
    const routeB = b.routeProposal!;
    return objectives.hazardAvoidance >= objectives.travelTime
      ? routeA.hazards.length - routeB.hazards.length || routeA.minutes - routeB.minutes
      : routeA.minutes - routeB.minutes;
  })[0];
  return {
    id: runId,
    category: "Route Planning",
    mode: "Operational Route",
    incidentIds: [incident.id],
    generatedAt: new Date().toISOString(),
    inputSignature: inputSignature(context),
    objectives,
    constraints: ["Closed segments are excluded", "Transport mode compatibility is mandatory", "Destination must remain operational"],
    candidates,
    selectedSolutionId: preferred?.id,
    status: preferred ? "Awaiting Review" : "No Feasible Solution",
    context: { origin, destination, mode },
  };
}
