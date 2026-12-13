export type Role = "helpline" | "coordinator" | "responder" | "admin";
export type Priority = "Critical" | "High" | "Medium" | "Low";
export type RequestStatus =
  | "Pending Review"
  | "Pending assignment"
  | "Pending Assignment"
  | "Assigned"
  | "In progress"
  | "In Progress"
  | "Resolved"
  | "Closed"
  | "Cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  title: string;
  department: string;
  accountStatus: "Active" | "Inactive";
  avatar: string;
  responderId?: string;
}

export interface EmergencyRequest {
  id: string;
  location: string;
  area: string;
  category: string;
  description: string;
  priority: Priority;
  status: RequestStatus;
  sourceId: string;
  incidentId: string;
  reportedAt: string;
  peopleAffected: number;
  requiredResources: string[];
  title?: string;
  externalReferenceId?: string;
  requesterName?: string;
  contactNumber?: string;
  alternativeContactNumber?: string;
  relationship?: string;
  address?: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
  vulnerableCount?: number;
  vulnerabilities?: string[];
  immediateHazards?: string[];
  assistanceTypes?: string[];
  agentUrgency?: Priority | "Unable to determine";
  asiPriority?: Priority;
  coordinatorPriority?: Priority;
  asiExplanation?: string;
  asiRiskFactors?: string[];
  asiAssessedAt?: string;
  assignedTeam?: string;
  assignedResponderId?: string;
  assignedTeamId?: string;
  allocatedResources?: string[];
  assignmentTimestamp?: string;
  approvedRouteId?: string;
  lastUpdatedAt?: string;
  createdBy?: string;
  additionalNotes?: string;
  informationConfidence?: "Confirmed" | "Caller-reported" | "Unknown";
  waterDepthM?: number;
}

export interface EmergencyIncident {
  id: string;
  name: string;
  area: string;
  severity: Priority;
  status: "Active" | "Monitoring" | "Contained";
  requestIds: string[];
  waterLevelM: number;
}

export interface RequestSource {
  id: string;
  name: string;
  channel: "Phone" | "Platform" | "Radio";
}

export interface Responder {
  id: string;
  userId: string;
  teamId: string;
  callSign: string;
  specialization: string;
  status: "Available" | "Assigned" | "Deployed" | "Off Duty" | "Unavailable";
  latitude: number;
  longitude: number;
  skills?: string[];
  agency?: string;
  currentAssignmentId?: string;
  lastUpdatedAt?: string;
}

export interface ResponderTeam {
  id: string;
  name: string;
  agency: string;
  responderIds: string[];
}

export interface Resource {
  id: string;
  name: string;
  type: string;
  quantity: number;
  available: number;
  location: string;
  category?: string;
  allocated?: number;
  unavailable?: number;
  condition?: "Operational" | "Maintenance" | "Unavailable";
  reusable?: boolean;
  notes?: string;
  lastUpdatedAt?: string;
}

export interface Shelter {
  id: string;
  name: string;
  area: string;
  capacity: number;
  occupancy: number;
  status: "Open" | "Near capacity" | "Active" | "Full" | "Temporarily Unavailable" | "Closed";
  facilities?: string[];
  contact?: string;
  notes?: string;
  lastUpdatedAt?: string;
}

export interface Assignment {
  id: string;
  requestId: string;
  teamId: string;
  routeId?: string;
  status: "Proposed" | "Approved" | "Acknowledged" | "En route" | "On scene" | "Response in progress" | "Awaiting completion review" | "Completed";
  assignedAt: string;
  responderIds?: string[];
  assignedBy?: string;
  instructions?: string;
  destination?: string;
  operationalRoles?: Record<string, string>;
  acknowledgements?: Array<{ responderId: string; acknowledgedAt: string }>;
  equipmentAcknowledgedBy?: string[];
  optimizationRunId?: string;
  completionReportIds?: string[];
}

export interface ResourceAllocation {
  id: string;
  requestId: string;
  resourceId: string;
  quantity: number;
  notes?: string;
  allocatedBy: string;
  allocatedAt: string;
  status: "Active" | "Released";
  releasedAt?: string;
}

export interface Route {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  etaMinutes: number;
  risk: "Low" | "Moderate" | "High";
}

export interface FloodObservation {
  id: string;
  area: string;
  observedAt: string;
  rainfallMm: number;
  waterLevelM: number;
  trend: "Rising" | "Stable" | "Falling";
}

export interface PredictiveScenario {
  id: string;
  area: string;
  horizonHours: number;
  probability: number;
  predictedLevelM: number;
  impact: string;
}

export interface AsiRecommendation {
  id: string;
  requestId: string;
  title: string;
  rationale: string;
  confidence: number;
  status: "New" | "Reviewed" | "Accepted";
}

export interface QuantumResult {
  id: string;
  type: "Resource allocation" | "Responder assignment" | "Evacuation route";
  generatedAt: string;
  improvementPercent: number;
  status: "Ready" | "Applied";
}

export interface WearableReading {
  id: string;
  responderId: string;
  recordedAt: string;
  heartRate: number;
  bodyTemperatureC: number;
  oxygenPercent: number;
  environmentalRisk: "Normal" | "Caution" | "Danger";
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  level: "Info" | "Warning" | "Critical";
  read: boolean;
  createdAt: string;
  requestId?: string;
  relatedEntityId?: string;
  entityType?: "incident" | "resource" | "responder" | "shelter";
  targetRole?: "helpline" | "coordinator" | "responder" | "all";
  targetUserId?: string;
  acknowledgementRequired?: boolean;
  acknowledgedAt?: string;
}

export interface Message {
  id: string;
  assignmentId: string;
  senderId: string;
  body: string;
  sentAt: string;
}

export interface Activity {
  id: string;
  actorId: string;
  action: string;
  entityId: string;
  timestamp: string;
  detail?: string;
  category?: string;
}

export const operation = {
  id: "OP-2026-001",
  name: "Selangor Flood Response Operation",
  timezone: "MYT",
  affectedAreas: ["Taman Sri Muda", "Shah Alam", "Klang", "Meru", "Kapar"],
};

export const users: User[] = [
  {
    id: "USR-001",
    name: "Nur Aisyah Rahman",
    email: "agent@resq.demo",
    password: "ResQ2026!",
    role: "helpline",
    title: "Helpline Agent",
    department: "Emergency Helpline Operations",
    accountStatus: "Active",
    avatar: "NA",
  },
  {
    id: "USR-002",
    name: "Ahmad Hakim Ismail",
    email: "coordinator@resq.demo",
    password: "ResQ2026!",
    role: "coordinator",
    title: "Emergency Coordinator",
    department: "Emergency Coordination Centre",
    accountStatus: "Active",
    avatar: "AH",
  },
  {
    id: "USR-003",
    name: "Muhammad Amir Hassan",
    email: "responder@resq.demo",
    password: "ResQ2026!",
    role: "responder",
    title: "Frontline Responder",
    department: "Flood Rescue Operations",
    accountStatus: "Active",
    avatar: "MA",
    responderId: "RSP-001",
  },
  {
    id: "USR-004",
    name: "Daniel Lee",
    email: "daniel.lee@resq.demo",
    password: "ResQ2026!",
    role: "responder",
    title: "Boat Operator",
    department: "Flood Rescue Operations",
    accountStatus: "Active",
    avatar: "DL",
    responderId: "RSP-002",
  },
];

export const requestSources: RequestSource[] = [
  { id: "SRC-001", name: "Helpline Call", channel: "Phone" },
  { id: "SRC-002", name: "BanjirConnect Reporting Platform", channel: "Platform" },
  { id: "SRC-003", name: "Authorized Agency Referral", channel: "Radio" },
];

const requestBlueprints: Array<Pick<EmergencyRequest, "location" | "area" | "category" | "description">> = [
  { location: "Jalan Kebun, Shah Alam", area: "Shah Alam", category: "Medical Assistance", description: "Resident requires urgent medication delivery." },
  { location: "Kampung Bukit Kapar", area: "Kapar", category: "Rescue and Evacuation", description: "Two residents isolated by rising water." },
  { location: "Persiaran Hamzah Alang", area: "Meru", category: "Infrastructure and Access Issues", description: "Floodwater blocking the main access road." },
  { location: "Taman Sentosa", area: "Klang", category: "Rescue and Evacuation", description: "Ground-floor residents require evacuation." },
];

const priorities: Priority[] = [
  ...Array(7).fill("Critical"),
  ...Array(16).fill("High"),
  ...Array(18).fill("Medium"),
  ...Array(6).fill("Low"),
];

export const emergencyRequests: EmergencyRequest[] = [
  {
    id: "REQ-001",
    location: "Taman Sri Muda, Shah Alam, Selangor",
    area: "Taman Sri Muda",
    category: "Rescue and Evacuation",
    description: "A family of five, including an elderly individual, is stranded on the upper floor of a residential property due to rising floodwater.",
    priority: "Critical",
    status: "Pending assignment",
    sourceId: "SRC-001",
    incidentId: "INC-001",
    reportedAt: "2026-11-18T09:42:00+08:00",
    peopleAffected: 5,
    requiredResources: ["Rescue boat", "Life jackets", "Medical assistance equipment"],
    title: "Family stranded by rising floodwater",
    requesterName: "Faridah Binti Osman",
    contactNumber: "+60 12-784 2201",
    relationship: "Family member",
    address: "Jalan Tokoh 25/28, Taman Sri Muda",
    landmark: "Near Masjid Al-Falah",
    latitude: 3.0231,
    longitude: 101.5412,
    vulnerableCount: 1,
    vulnerabilities: ["Elderly individuals"],
    immediateHazards: ["Rising floodwater", "Blocked access route"],
    assistanceTypes: ["Rescue boat", "Medical assistance", "Rescue equipment"],
    agentUrgency: "Critical",
    asiPriority: "Critical",
    asiExplanation: "Five people are stranded above rising floodwater, including an elderly individual. Access may become increasingly difficult and rescue evacuation is required.",
    asiRiskFactors: ["Rising floodwater", "Five stranded individuals", "Elderly individual present", "Difficult property access"],
    asiAssessedAt: "2026-11-18T09:45:00+08:00",
    lastUpdatedAt: "2026-11-18T09:45:00+08:00",
    createdBy: "USR-001",
    informationConfidence: "Caller-reported",
  },
  ...priorities.map((priority, index) => {
    const item = requestBlueprints[index % requestBlueprints.length];
    const id = String(index + 2).padStart(3, "0");
    return {
      id: `REQ-${id}`,
      ...item,
      priority,
      status: "Pending assignment",
      sourceId: index % 4 === 0 ? "SRC-001" : "SRC-002",
      incidentId: `INC-00${(index % 5) + 1}`,
      reportedAt: `2026-11-18T${String(9 + (index % 8)).padStart(2, "0")}:${String((index * 7) % 60).padStart(2, "0")}:00+08:00`,
      peopleAffected: (index % 6) + 1,
      requiredResources: index % 2 === 0 ? ["Rescue boat", "Life jackets"] : ["4WD vehicle", "First aid kit"],
    } as EmergencyRequest;
  }),
];

export const incidents: EmergencyIncident[] = [
  { id: "INC-001", name: "Taman Sri Muda flash flood", area: "Taman Sri Muda", severity: "Critical", status: "Active", requestIds: ["REQ-001", "REQ-006"], waterLevelM: 1.8 },
  { id: "INC-002", name: "Klang river overflow", area: "Klang", severity: "High", status: "Active", requestIds: ["REQ-005"], waterLevelM: 1.4 },
  { id: "INC-003", name: "Meru access disruption", area: "Meru", severity: "Medium", status: "Monitoring", requestIds: ["REQ-004"], waterLevelM: 0.8 },
  { id: "INC-004", name: "Kapar residential flooding", area: "Kapar", severity: "High", status: "Active", requestIds: ["REQ-003"], waterLevelM: 1.2 },
  { id: "INC-005", name: "Shah Alam drainage surge", area: "Shah Alam", severity: "Medium", status: "Monitoring", requestIds: ["REQ-002"], waterLevelM: 0.7 },
];

export const responderTeams: ResponderTeam[] = [
  { id: "TEAM-001", name: "Alpha Water Rescue", agency: "APM Selangor", responderIds: ["RSP-001", "RSP-002"] },
  { id: "TEAM-002", name: "Bravo Medical", agency: "KKM", responderIds: ["RSP-003"] },
];

export const responders: Responder[] = Array.from({ length: 120 }, (_, index) => ({
  id: `RSP-${String(index + 1).padStart(3, "0")}`,
  userId: index < 2 ? `USR-00${index + 3}` : `USR-R${String(index + 1).padStart(3, "0")}`,
  teamId: index % 2 === 0 ? "TEAM-001" : "TEAM-002",
  callSign: `RESQ-${String(index + 1).padStart(2, "0")}`,
  specialization: index % 3 === 0 ? "Water rescue" : index % 3 === 1 ? "Emergency medical" : "Logistics",
  status: index < 36 ? "Available" : index < 108 ? "Deployed" : "Unavailable",
  latitude: 3.02 + (index % 10) * 0.006,
  longitude: 101.52 + (index % 8) * 0.008,
}));

export const resources: Resource[] = [
  { id: "RES-001", name: "Rescue boats", type: "Watercraft", quantity: 24, available: 8, location: "Shah Alam Depot" },
  { id: "RES-002", name: "Life jackets", type: "Safety", quantity: 280, available: 126, location: "Shah Alam Depot" },
  { id: "RES-003", name: "4WD vehicles", type: "Transport", quantity: 42, available: 14, location: "Klang District HQ" },
  { id: "RES-004", name: "Medical assistance kits", type: "Medical", quantity: 80, available: 31, location: "Mobile Medical Base" },
];

export const shelters: Shelter[] = [
  ["PPS SK Taman Sri Muda", "Shah Alam", 600, 412],
  ["PPS Dewan Meru", "Meru", 450, 281],
  ["PPS SK Kapar", "Kapar", 500, 463],
  ["PPS Dewan Klang Utama", "Klang", 700, 390],
  ["PPS Stadium Shah Alam", "Shah Alam", 1200, 518],
  ["PPS SJKC Pandamaran", "Klang", 400, 211],
].map(([name, area, capacity, occupancy], index) => ({
  id: `SHL-00${index + 1}`,
  name,
  area,
  capacity,
  occupancy,
  status: Number(occupancy) / Number(capacity) > 0.85 ? "Near capacity" : "Open",
})) as Shelter[];

export const routes: Route[] = [
  { id: "RTE-001", from: "Shah Alam Depot", to: "Taman Sri Muda", distanceKm: 8.4, etaMinutes: 18, risk: "Moderate" },
];

export const assignments: Assignment[] = [
  { id: "ASN-001", requestId: "REQ-001", teamId: "TEAM-001", routeId: "RTE-001", status: "Proposed", assignedAt: "2026-11-18T09:48:00+08:00" },
];

export const floodObservations: FloodObservation[] = [
  { id: "OBS-001", area: "Taman Sri Muda", observedAt: "2026-11-18T10:15:00+08:00", rainfallMm: 86, waterLevelM: 1.8, trend: "Rising" },
  { id: "OBS-002", area: "Klang", observedAt: "2026-11-18T10:15:00+08:00", rainfallMm: 71, waterLevelM: 1.4, trend: "Stable" },
];

export const predictiveScenarios: PredictiveScenario[] = [
  { id: "PRD-001", area: "Taman Sri Muda", horizonHours: 3, probability: 0.82, predictedLevelM: 2.1, impact: "Additional residential roads may become impassable." },
];

export const asiRecommendations: AsiRecommendation[] = [
  { id: "ASI-001", requestId: "REQ-001", title: "Prioritize immediate water rescue", rationale: "Vulnerable elderly resident, five occupants and rapidly rising water increase life-safety risk.", confidence: 94, status: "New" },
];

export const quantumResults: QuantumResult[] = [
  { id: "QNT-001", type: "Responder assignment", generatedAt: "2026-11-18T09:50:00+08:00", improvementPercent: 18, status: "Ready" },
];

export const wearableReadings: WearableReading[] = [
  { id: "WRB-001", responderId: "RSP-001", recordedAt: "2026-11-18T10:16:00+08:00", heartRate: 88, bodyTemperatureC: 36.8, oxygenPercent: 98, environmentalRisk: "Normal" },
];

export const notifications: AppNotification[] = [
  { id: "NOT-001", title: "Critical request requires review", message: "REQ-001 in Taman Sri Muda is pending assignment.", level: "Critical", read: false, createdAt: "10:14 MYT", requestId: "REQ-001" },
  { id: "NOT-002", title: "Water level rising", message: "Taman Sri Muda station reports 1.8 m and rising.", level: "Warning", read: false, createdAt: "10:10 MYT", requestId: "REQ-001" },
  { id: "NOT-003", title: "Optimization ready", message: "Responder assignment result QNT-001 is ready for review.", level: "Info", read: true, createdAt: "09:55 MYT" },
];

export const messages: Message[] = [
  { id: "MSG-001", assignmentId: "ASN-001", senderId: "USR-002", body: "Stand by for assignment approval.", sentAt: "2026-11-18T09:52:00+08:00" },
];

export const activityHistory: Activity[] = [
  { id: "ACT-001", actorId: "USR-001", action: "Created emergency request", entityId: "REQ-001", timestamp: "2026-11-18T09:42:00+08:00" },
];

export const dashboardStats = {
  activeRequests: emergencyRequests.length,
  critical: emergencyRequests.filter((item) => item.priority === "Critical").length,
  high: emergencyRequests.filter((item) => item.priority === "High").length,
  medium: emergencyRequests.filter((item) => item.priority === "Medium").length,
  low: emergencyRequests.filter((item) => item.priority === "Low").length,
  registeredResponders: responders.length,
  availableResponders: responders.filter((item) => item.status === "Available").length,
  deployedResponders: responders.filter((item) => item.status === "Deployed").length,
  unavailableResponders: responders.filter((item) => item.status === "Unavailable").length,
  activeShelters: shelters.filter((item) => item.status === "Open" || item.status === "Near capacity").length,
};
