export type TrainingMode = "Guided" | "Assessment";
export type TrainingDifficulty = "Beginner" | "Intermediate" | "Advanced";

export interface TrainingScenario {
  id: string;
  title: string;
  difficulty: TrainingDifficulty;
  duration: string;
  focus: string;
  environment: string;
  background: string;
  role: string;
  equipment: string[];
  criteria: string[];
}

export interface TrainingSession {
  id: string;
  scenarioId: string;
  traineeId: string;
  mode: TrainingMode;
  startedAt: string;
  completedObjectiveIds: string[];
  mistakes: number;
  status: "Active" | "Paused" | "Completed";
}

export interface TrainingResult {
  id: string;
  sessionId: string;
  scenarioId: string;
  traineeId: string;
  completedAt: string;
  score: number;
  objectiveScore: number;
  safetyScore: number;
  communicationScore: number;
  completedObjectiveIds: string[];
  missedObjectives: string[];
  mistakes: number;
  elapsedSeconds: number;
  improvementAreas: string[];
}

export interface TrainingObjective {
  id: "briefing" | "hazards" | "equipment" | "people" | "command" | "evacuation";
  label: string;
}

export const trainingObjectives: TrainingObjective[] = [
  { id: "briefing", label: "Review incident briefing" },
  { id: "hazards", label: "Assess environment and hazards" },
  { id: "equipment", label: "Inspect and select equipment" },
  { id: "people", label: "Assess affected individuals" },
  { id: "command", label: "Communicate with command" },
  { id: "evacuation", label: "Complete simulated evacuation" },
];

export const scenarioObjectives: Record<string, TrainingObjective[]> = {
  "residential-flood": trainingObjectives,
  "urban-flood": [
    { id: "briefing", label: "Review urban rescue deployment brief" },
    { id: "hazards", label: "Identify blocked access and vehicle hazards" },
    { id: "equipment", label: "Check urban extraction equipment" },
    { id: "people", label: "Triage stranded road users" },
    { id: "command", label: "Coordinate a safe approach with command" },
    { id: "evacuation", label: "Complete the simulated extraction" },
  ],
  "shelter-coordination": [
    { id: "briefing", label: "Review shelter intake and capacity brief" },
    { id: "hazards", label: "Inspect access, crowding and facility risks" },
    { id: "equipment", label: "Prepare registration and accessibility support" },
    { id: "people", label: "Assess evacuee and vulnerability needs" },
    { id: "command", label: "Coordinate overflow capacity with command" },
    { id: "evacuation", label: "Complete the simulated intake plan" },
  ],
  "multi-incident": [
    { id: "briefing", label: "Review the regional multi-incident brief" },
    { id: "hazards", label: "Compare flood and access constraints" },
    { id: "equipment", label: "Inspect available response resources" },
    { id: "people", label: "Prioritize affected populations" },
    { id: "command", label: "Brief command on the proposed sequence" },
    { id: "evacuation", label: "Finalize the simulated response allocation" },
  ],
  "responder-safety": [
    { id: "briefing", label: "Review the responder emergency brief" },
    { id: "hazards", label: "Identify stop-work safety hazards" },
    { id: "equipment", label: "Inspect PPE and rescue equipment" },
    { id: "people", label: "Assess the affected team member" },
    { id: "command", label: "Declare the safety emergency to command" },
    { id: "evacuation", label: "Complete a controlled team withdrawal" },
  ],
};

export const trainingScenarios: TrainingScenario[] = [
  {
    id: "residential-flood",
    title: "Residential Flood Evacuation",
    difficulty: "Beginner",
    duration: "10–15 min",
    focus: "Responder-focused",
    environment: "Flooded residential street at dusk",
    background: "A family of five, including an elderly resident, is isolated as water rises around a single-storey home.",
    role: "Frontline flood response specialist",
    equipment: ["Rescue boat", "Life jackets", "Medical kit", "Radio"],
    criteria: ["Hazard recognition", "Equipment selection", "Welfare assessment", "Clear command communication", "Safe evacuation"],
  },
  {
    id: "urban-flood",
    title: "Urban Flood Rescue",
    difficulty: "Intermediate",
    duration: "15–20 min",
    focus: "Joint response",
    environment: "Dense urban road network with restricted access",
    background: "Multiple callers are stranded across a flooded commercial district with changing access conditions.",
    role: "Urban rescue team leader",
    equipment: ["High-clearance vehicle", "Throw lines", "Radio", "Medical kit"],
    criteria: ["Route awareness", "Triage", "Team coordination", "Safe extraction"],
  },
  {
    id: "shelter-coordination",
    title: "Emergency Shelter Coordination",
    difficulty: "Intermediate",
    duration: "10–15 min",
    focus: "Coordination",
    environment: "Busy reception and shelter operations zone",
    background: "A shelter is approaching capacity while new evacuees arrive with accessibility and medical needs.",
    role: "Shelter coordination officer",
    equipment: ["Registration tablet", "Capacity board", "Radio", "Accessibility kit"],
    criteria: ["Capacity decisions", "Vulnerability support", "Information accuracy", "Escalation"],
  },
  {
    id: "multi-incident",
    title: "Multi-Incident Flood Response",
    difficulty: "Advanced",
    duration: "20–25 min",
    focus: "Coordinator-focused",
    environment: "Regional digital command environment",
    background: "Concurrent incidents compete for limited responders, boats, shelter space and safe routes.",
    role: "Emergency response coordinator",
    equipment: ["Operational map", "ASI advisory", "Resource board", "Command radio"],
    criteria: ["Prioritization", "Resource stewardship", "Uncertainty handling", "Decision recording"],
  },
  {
    id: "responder-safety",
    title: "Responder Safety Emergency",
    difficulty: "Advanced",
    duration: "10–15 min",
    focus: "Safety response",
    environment: "Compromised route with responder emergency",
    background: "A team encounters dangerous current, damaged infrastructure and a responder welfare concern.",
    role: "Safety lead",
    equipment: ["PPE", "Throw line", "Medical kit", "Emergency radio"],
    criteria: ["Stop-work judgment", "Emergency communication", "Team accountability", "Safe withdrawal"],
  },
];
