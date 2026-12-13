import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  activityHistory as initialActivities,
  assignments as initialAssignments,
  emergencyRequests as initialRequests,
  notifications as initialNotifications,
  responderTeams as initialTeams,
  responders as initialResponders,
  resources as initialResources,
  shelters as initialShelters,
  type Activity,
  type AppNotification,
  type Assignment,
  type EmergencyRequest,
  type Priority,
  type RequestStatus,
  type Resource,
  type ResourceAllocation,
  type Responder,
  type ResponderTeam,
  type Shelter,
} from "../data/mockData";
import type {
  AsiConversation,
  DecisionRecord,
  ForecastHorizon,
  ForecastScenario,
  IncidentAnalysis,
} from "../services/asi";
import type {
  ApprovedRouteRecord,
  OptimizationRun,
  ResourceProposal,
  ResponderProposal,
} from "../services/optimization";
import type {
  AssistanceRequest,
  CompletionReport,
  ConnectivityState,
  FieldObservation,
  MobileConversation,
  ProgressStage,
  QueuedMobileAction,
  ResponderOperationalState,
  ResponderProgress,
} from "../mobile/types";
import type { TrainingMode, TrainingResult, TrainingSession } from "../xr/types";
import type {
  DeviceConnectionEvent,
  ResponderSafetyEvent,
  ResponderStatusConfirmation,
  SafetyEventStatus,
  WearableConnectionStatus,
  WearableDevice,
  WearableReading,
  WearableScenario,
  WearableSimulationState,
} from "../wearable/types";

export interface RequestDraft {
  id: string;
  data: Partial<EmergencyRequest>;
  savedAt: string;
}

interface PersistedState {
  requests: EmergencyRequest[];
  activities: Activity[];
  notifications: AppNotification[];
  drafts: RequestDraft[];
  lastSyncAt: string;
  resources: Resource[];
  responders: Responder[];
  teams: ResponderTeam[];
  shelters: Shelter[];
  assignments: Assignment[];
  resourceAllocations: ResourceAllocation[];
  asiAnalyses: IncidentAnalysis[];
  asiConversations: AsiConversation[];
  decisionRecords: DecisionRecord[];
  forecastScenario: ForecastScenario;
  forecastHorizon: ForecastHorizon;
  optimizationRuns: OptimizationRun[];
  approvedRoutes: ApprovedRouteRecord[];
  responderProgress: ResponderProgress[];
  fieldObservations: FieldObservation[];
  assistanceRequests: AssistanceRequest[];
  completionReports: CompletionReport[];
  mobileConversations: MobileConversation[];
  responderOperationalStates: ResponderOperationalState[];
  queuedMobileActions: QueuedMobileAction[];
  trainingSessions: TrainingSession[];
  trainingResults: TrainingResult[];
  wearableDevices: WearableDevice[];
  wearableReadings: WearableReading[];
  safetyEvents: ResponderSafetyEvent[];
  deviceConnectionEvents: DeviceConnectionEvent[];
  responderStatusConfirmations: ResponderStatusConfirmation[];
  wearableSimulation: WearableSimulationState;
}

export interface OperationResult {
  ok: boolean;
  message: string;
  id?: string;
}

interface AppStateValue extends PersistedState {
  addRequest: (request: EmergencyRequest) => void;
  updateRequest: (
    id: string,
    patch: Partial<EmergencyRequest>,
    activity?: Omit<Activity, "id" | "entityId" | "timestamp">,
  ) => void;
  addActivity: (activity: Omit<Activity, "id" | "timestamp">) => void;
  addNotification: (notification: Omit<AppNotification, "id" | "createdAt">) => void;
  markNotificationRead: (id: string) => void;
  acknowledgeNotification: (id: string) => void;
  markAllNotificationsRead: (role?: "helpline" | "coordinator" | "responder") => void;
  saveDraft: (data: Partial<EmergencyRequest>) => void;
  deleteDraft: (id: string) => void;
  simulateThirdPartySync: () => Promise<boolean>;
  generateRequestId: () => string;
  confirmPriority: (requestId: string, priority: Priority, reason?: string) => OperationResult;
  updateIncidentStatus: (requestId: string, status: RequestStatus, reason?: string) => OperationResult;
  allocateResource: (requestId: string, resourceId: string, quantity: number, notes?: string) => OperationResult;
  releaseResource: (allocationId: string) => OperationResult;
  addResource: (resource: Omit<Resource, "id">) => void;
  updateResource: (id: string, patch: Partial<Resource>) => OperationResult;
  assignResponder: (requestId: string, responderId: string, instructions?: string) => OperationResult;
  addResponder: (responder: Omit<Responder, "id">) => void;
  updateResponder: (id: string, patch: Partial<Responder>) => OperationResult;
  addTeam: (team: Omit<ResponderTeam, "id">) => void;
  addShelter: (shelter: Omit<Shelter, "id">) => void;
  updateShelter: (id: string, patch: Partial<Shelter>) => OperationResult;
  saveAsiAnalysis: (analysis: IncidentAnalysis) => void;
  saveConversation: (conversation: AsiConversation) => void;
  deleteConversation: (id: string) => void;
  recordDecision: (decision: DecisionRecord) => void;
  setForecastContext: (scenario: ForecastScenario, horizon: ForecastHorizon) => void;
  saveOptimizationRun: (run: OptimizationRun) => void;
  updateOptimizationRun: (id: string, patch: Partial<OptimizationRun>) => void;
  approveRoute: (route: ApprovedRouteRecord) => void;
  applyResourceOptimization: (runId: string, proposals: ResourceProposal[]) => OperationResult;
  applyResponderOptimization: (runId: string, proposals: ResponderProposal[], instructions?: string) => OperationResult;
  acknowledgeAssignment: (assignmentId: string, responderId: string) => OperationResult;
  acknowledgeEquipment: (assignmentId: string, responderId: string) => OperationResult;
  submitResponderProgress: (assignmentId: string, responderId: string, stage: ProgressStage, note?: string, exception?: ResponderProgress["exception"]) => OperationResult;
  addFieldObservation: (observation: Omit<FieldObservation, "id" | "observedAt" | "synchronized" | "verificationStatus">) => OperationResult;
  submitAssistanceRequest: (request: Omit<AssistanceRequest, "id" | "requestedAt" | "status" | "synchronized">) => OperationResult;
  submitCompletionReport: (report: Omit<CompletionReport, "id" | "submittedAt" | "reviewStatus" | "synchronized">) => OperationResult;
  reviewCompletionReport: (reportId: string, approve: boolean) => OperationResult;
  reviewAssistanceRequest: (requestId: string, status: AssistanceRequest["status"]) => OperationResult;
  verifyFieldObservation: (observationId: string, confirmed: boolean) => OperationResult;
  sendMobileMessage: (conversationId: string, senderId: string, content: string) => OperationResult;
  markConversationRead: (conversationId: string, userId: string) => void;
  setResponderConnectivity: (responderId: string, connectivity: ConnectivityState) => void;
  syncResponderQueue: (responderId: string) => OperationResult;
  updateResponderLocation: (responderId: string, latitude: number, longitude: number, routeSegment: number) => void;
  requestResponderStatus: (responderId: string, status: Responder["status"], reason?: string) => OperationResult;
  startTrainingSession: (scenarioId: string, traineeId: string, mode: TrainingMode) => string;
  updateTrainingSession: (sessionId: string, patch: Partial<TrainingSession>) => void;
  completeTrainingSession: (sessionId: string, result: Omit<TrainingResult, "id" | "sessionId" | "traineeId" | "scenarioId" | "completedAt">) => OperationResult;
  configureWearableSimulation: (patch: Partial<WearableSimulationState>) => void;
  advanceWearableSimulation: () => OperationResult;
  resetWearableSimulation: () => void;
  updateWearableDevice: (deviceId: string, patch: Partial<Pick<WearableDevice, "connectionStatus" | "batteryLevel">>) => OperationResult;
  acknowledgeSafetyEvent: (eventId: string) => OperationResult;
  reviewSafetyEvent: (eventId: string, status: SafetyEventStatus, notes?: string) => OperationResult;
  requestSafetyCheck: (responderId: string, safetyEventId?: string) => OperationResult;
  submitStatusConfirmation: (responderId: string, response: "I am okay" | "Need assistance", note?: string) => OperationResult;
  submitWearableSos: (responderId: string) => OperationResult;
  resetDemo: () => void;
}

const STORAGE_KEY = "resq-prototype-state-v2";
const LEGACY_STORAGE_KEY = "resq-prototype-state-v1";
const AppStateContext = createContext<AppStateValue | null>(null);

function enrichRequest(request: EmergencyRequest, index: number): EmergencyRequest {
  const seeded = initialRequests.find((item) => item.id === request.id);
  const merged = { ...seeded, ...request };
  const isHelpline = merged.sourceId === "SRC-001";
  return {
    ...merged,
    title: merged.title ?? merged.description.split(".")[0],
    requesterName: merged.requesterName ?? (isHelpline ? `Caller ${String(index + 1).padStart(2, "0")}` : "Imported reporter"),
    contactNumber: merged.contactNumber ?? (isHelpline ? `+60 12-7${String(100000 + index).slice(-6)}` : undefined),
    address: merged.address ?? merged.location,
    vulnerableCount: merged.vulnerableCount ?? (merged.peopleAffected > 3 ? 1 : 0),
    vulnerabilities: merged.vulnerabilities ?? (merged.peopleAffected > 3 ? ["Children"] : []),
    immediateHazards: merged.immediateHazards ?? (index % 2 === 0 ? ["Rising floodwater"] : ["Blocked access route"]),
    assistanceTypes: merged.assistanceTypes ?? merged.requiredResources,
    agentUrgency: merged.agentUrgency ?? merged.priority,
    asiPriority: merged.asiPriority ?? merged.priority,
    lastUpdatedAt: merged.lastUpdatedAt ?? merged.reportedAt,
    createdBy: merged.createdBy ?? (isHelpline ? "USR-001" : "SYSTEM-INTEGRATION"),
    informationConfidence: merged.informationConfidence ?? (isHelpline ? "Caller-reported" : "Confirmed"),
  };
}

function seedState(): PersistedState {
  const requests = initialRequests.map(enrichRequest);
  const requestActivities: Activity[] = requests.slice(0, 12).map((request, index) => ({
    id: `ACT-SEED-${request.id}`,
    actorId: request.createdBy ?? "SYSTEM-INTEGRATION",
    action: index % 4 === 0 ? "Emergency request received" : "Request information recorded",
    entityId: request.id,
    timestamp: request.reportedAt,
    detail: `${request.title} · ${request.area}`,
  }));
  const wearableNow = "2026-11-18T10:16:24+08:00";
  const wearableDevices: WearableDevice[] = [
    { id: "DEV-WATCH-001", responderId: "RSP-001", type: "Smartwatch", name: "ResQ Field Watch A1", connectionStatus: "Connected", batteryLevel: 76, lastSyncAt: wearableNow, supportedSensors: ["Heart rate", "Blood oxygen", "Skin temperature", "Physical activity"], availability: "In use", simulated: true },
    { id: "DEV-GLASS-001", responderId: "RSP-001", type: "AR smart glasses", name: "ResQ Vision A1", connectionStatus: "Connected", batteryLevel: 68, lastSyncAt: wearableNow, supportedSensors: [], availability: "In use", simulated: true },
    { id: "DEV-WATCH-002", responderId: "RSP-002", type: "Smartwatch", name: "ResQ Field Watch A2", connectionStatus: "Connected", batteryLevel: 54, lastSyncAt: wearableNow, supportedSensors: ["Heart rate", "Blood oxygen", "Physical activity"], availability: "In use", simulated: true },
    { id: "DEV-ENV-001", responderId: "RSP-001", type: "Environmental sensor", name: "Portable Flood Sensor E1", connectionStatus: "Connected", batteryLevel: 81, lastSyncAt: wearableNow, supportedSensors: ["Ambient temperature", "Environmental humidity", "Water level"], availability: "In use", simulated: true },
    { id: "DEV-LOC-003", responderId: "RSP-003", type: "Mobile location device", name: "ResQ Mobile Gateway L3", connectionStatus: "Limited Connection", batteryLevel: 42, lastSyncAt: wearableNow, supportedSensors: ["Simulated location"], availability: "In use", simulated: true },
  ];
  const series: Array<[string, string, WearableReading["sensorType"], number[], string, WearableReading["source"]]> = [
    ["RSP-001", "DEV-WATCH-001", "Heart rate", [82, 84, 86, 85, 88], "bpm", "Wearable sensor"],
    ["RSP-001", "DEV-WATCH-001", "Blood oxygen", [98, 98, 97, 98, 98], "%", "Wearable sensor"],
    ["RSP-001", "DEV-WATCH-001", "Skin temperature", [36.6, 36.7, 36.7, 36.8, 36.8], "°C", "Wearable sensor"],
    ["RSP-001", "DEV-WATCH-001", "Physical activity", [38, 42, 45, 41, 46], "movement index", "Wearable sensor"],
    ["RSP-001", "DEV-ENV-001", "Ambient temperature", [29.1, 29.2, 29.2, 29.4, 29.4], "°C", "External environmental sensor"],
    ["RSP-001", "DEV-ENV-001", "Environmental humidity", [86, 87, 87, 88, 88], "%", "External environmental sensor"],
    ["RSP-001", "DEV-ENV-001", "Water level", [0.8, 0.9, 1.0, 1.1, 1.1], "m reported", "External environmental sensor"],
    ["RSP-002", "DEV-WATCH-002", "Heart rate", [78, 80, 81, 80, 82], "bpm", "Wearable sensor"],
    ["RSP-002", "DEV-WATCH-002", "Blood oxygen", [98, 98, 98, 97, 98], "%", "Wearable sensor"],
  ];
  const wearableReadings: WearableReading[] = series.flatMap(([responderId, deviceId, sensorType, values, unit, source]) => values.map((value, index) => ({
    id: `WR-${deviceId}-${sensorType.replaceAll(" ", "-")}-${index}`,
    responderId,
    deviceId,
    sensorType,
    value,
    unit,
    recordedAt: new Date(new Date(wearableNow).getTime() - (values.length - index - 1) * 5 * 60_000).toISOString(),
    receivedAt: new Date(new Date(wearableNow).getTime() - (values.length - index - 1) * 5 * 60_000 + 4_000).toISOString(),
    quality: "Good",
    source,
    simulated: true,
  } as WearableReading)));
  return {
    requests,
    activities: [...initialActivities, ...requestActivities],
    notifications: initialNotifications,
    drafts: [],
    lastSyncAt: "2026-11-18T10:16:24+08:00",
    resources: initialResources.map((resource) => ({
      ...resource,
      category: resource.category ?? resource.type,
      allocated: resource.allocated ?? resource.quantity - resource.available,
      unavailable: resource.unavailable ?? 0,
      condition: resource.condition ?? "Operational",
      reusable: resource.reusable ?? !resource.name.toLowerCase().includes("medical"),
      lastUpdatedAt: resource.lastUpdatedAt ?? "2026-11-18T10:00:00+08:00",
    })),
    responders: initialResponders.map((responder, index) => ({
      ...responder,
      agency: responder.agency ?? (index % 2 === 0 ? "APM Selangor" : "Bomba Selangor"),
      skills: responder.skills ?? [responder.specialization, index % 3 === 0 ? "First aid" : "Flood rescue"],
      lastUpdatedAt: responder.lastUpdatedAt ?? "2026-11-18T10:10:00+08:00",
    })),
    teams: initialTeams,
    shelters: initialShelters.map((shelter) => ({
      ...shelter,
      facilities: shelter.facilities ?? ["Drinking water", "Food distribution", "Sanitation", "Sleeping areas"],
      contact: shelter.contact ?? "+60 3-5510 2200",
      lastUpdatedAt: shelter.lastUpdatedAt ?? "2026-11-18T10:05:00+08:00",
    })),
    assignments: initialAssignments.filter((assignment) => assignment.status !== "Proposed"),
    resourceAllocations: [],
    asiAnalyses: [],
    asiConversations: [],
    decisionRecords: [],
    forecastScenario: "Continued Heavy Rainfall",
    forecastHorizon: "6 Hours",
    optimizationRuns: [],
    approvedRoutes: [],
    responderProgress: [],
    fieldObservations: [],
    assistanceRequests: [],
    completionReports: [],
    mobileConversations: [
      {
        id: "COM-COMMAND",
        name: "Command Centre",
        participantIds: ["USR-002", "USR-003"],
        channelType: "Command Centre",
        messages: [
          { id: "MOB-MSG-001", conversationId: "COM-COMMAND", senderId: "USR-002", content: "Command Centre channel established for the Selangor flood operation.", timestamp: "2026-11-18T09:30:00+08:00", readBy: ["USR-002"], syncStatus: "Synchronized", fictionalSeed: true },
        ],
      },
      {
        id: "COM-ALPHA",
        name: "Alpha Water Rescue",
        participantIds: ["USR-003", "USR-004"],
        channelType: "Response Team",
        messages: [
          { id: "MOB-MSG-002", conversationId: "COM-ALPHA", senderId: "USR-004", content: "Fictional demonstration message: equipment checks completed.", timestamp: "2026-11-18T09:40:00+08:00", readBy: ["USR-004"], syncStatus: "Synchronized", fictionalSeed: true },
        ],
      },
    ],
    responderOperationalStates: initialResponders.slice(0, 2).map((responder) => ({
      responderId: responder.id,
      connectivity: "Connected",
      lastSyncAt: "2026-11-18T10:16:24+08:00",
      latitude: responder.latitude,
      longitude: responder.longitude,
      currentRouteSegment: 0,
      deviceConnections: { glasses: "Not connected", smartwatch: "Not connected" },
    })),
    queuedMobileActions: [],
    trainingSessions: [],
    trainingResults: [],
    wearableDevices,
    wearableReadings,
    safetyEvents: [],
    deviceConnectionEvents: [],
    responderStatusConfirmations: [],
    wearableSimulation: { running: false, selectedResponderId: "RSP-001", scenario: "Routine Monitoring", step: 0 },
  };
}

function reconcileAssignmentConsistency(state: PersistedState): PersistedState {
  const requests = state.requests.map((request) => {
    const assignment = state.assignments.find((item) => {
      if (item.requestId !== request.id || item.status === "Proposed") return false;
      const teamIsValid = Boolean(state.teams.find((team) => team.id === item.teamId));
      const respondersAreValid = Boolean(item.responderIds?.length) && item.responderIds!.every((id) => state.responders.some((responder) => responder.id === id));
      return teamIsValid || respondersAreValid;
    });
    const claimsAssignment = ["Assigned", "In progress", "In Progress"].includes(request.status) || Boolean(request.assignedTeam || request.assignedTeamId || request.assignedResponderId);
    if (!assignment && claimsAssignment) {
      return {
        ...request,
        status: "Pending Assignment" as const,
        assignedTeam: undefined,
        assignedTeamId: undefined,
        assignedResponderId: undefined,
        assignmentTimestamp: undefined,
      };
    }
    if (!assignment) return request;
    const team = state.teams.find((item) => item.id === assignment.teamId);
    const responder = state.responders.find((item) => assignment.responderIds?.includes(item.id));
    const inProgress = ["En route", "On scene", "Response in progress", "Awaiting completion review"].includes(assignment.status);
    return {
      ...request,
      status: inProgress ? "In Progress" as const : request.status.toLowerCase().includes("pending assignment") ? "Assigned" as const : request.status,
      assignedTeam: request.assignedTeam ?? team?.name ?? responder?.callSign,
      assignedTeamId: request.assignedTeamId ?? team?.id,
      assignedResponderId: request.assignedResponderId ?? (!team ? responder?.id : undefined),
      assignmentTimestamp: request.assignmentTimestamp ?? assignment.assignedAt,
    };
  });
  return { ...state, requests };
}

function loadState(): PersistedState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as PersistedState;
      return reconcileAssignmentConsistency({
        ...seedState(),
        ...parsed,
        requests: parsed.requests.map(enrichRequest),
      });
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const requests = (JSON.parse(legacy) as EmergencyRequest[]).map(enrichRequest);
      return reconcileAssignmentConsistency({ ...seedState(), requests });
    }
  } catch {
    // Fall back to the coherent demonstration scenario if storage is unavailable.
  }
  return reconcileAssignmentConsistency(seedState());
}

function nextId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const generateRequestId = () => {
    const highest = state.requests.reduce((max, request) => {
      const value = Number(request.id.replace(/\D/g, ""));
      return Number.isFinite(value) ? Math.max(max, value) : max;
    }, 0);
    return `REQ-${String(highest + 1).padStart(3, "0")}`;
  };

  const value = useMemo<AppStateValue>(
    () => ({
      ...state,
      addRequest: (request) =>
        setState((current) => ({
          ...current,
          requests: [enrichRequest(request, current.requests.length), ...current.requests],
        })),
      updateRequest: (id, patch, activity) =>
        setState((current) => {
          const now = new Date().toISOString();
          return {
            ...current,
            requests: current.requests.map((request) =>
              request.id === id
                ? { ...request, ...patch, lastUpdatedAt: patch.lastUpdatedAt ?? now }
                : request,
            ),
            activities: activity
              ? [
                  {
                    ...activity,
                    id: nextId("ACT"),
                    entityId: id,
                    timestamp: now,
                  },
                  ...current.activities,
                ]
              : current.activities,
            asiAnalyses: current.asiAnalyses.map((item) =>
              item.requestId === id ? { ...item, reviewStatus: "Potentially outdated" as const } : item,
            ),
          };
        }),
      addActivity: (activity) =>
        setState((current) => ({
          ...current,
          activities: [
            { ...activity, id: nextId("ACT"), timestamp: new Date().toISOString() },
            ...current.activities,
          ],
        })),
      addNotification: (notification) =>
        setState((current) => ({
          ...current,
          notifications: [
            { ...notification, id: nextId("NOT"), createdAt: new Date().toISOString() },
            ...current.notifications,
          ],
        })),
      markNotificationRead: (id) =>
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        })),
      acknowledgeNotification: (id) =>
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) => item.id === id ? { ...item, read: true, acknowledgedAt: new Date().toISOString() } : item),
        })),
      markAllNotificationsRead: (role) =>
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            !role || !item.targetRole || item.targetRole === "all" || item.targetRole === role
              ? { ...item, read: true }
              : item,
          ),
        })),
      saveDraft: (data) =>
        setState((current) => {
          const draftId = data.id?.startsWith("DRAFT-") ? data.id : nextId("DRAFT");
          const draft: RequestDraft = {
            id: draftId,
            data: { ...data, id: draftId },
            savedAt: new Date().toISOString(),
          };
          return {
            ...current,
            drafts: [draft, ...current.drafts.filter((item) => item.id !== draftId)],
          };
        }),
      deleteDraft: (id) =>
        setState((current) => ({
          ...current,
          drafts: current.drafts.filter((item) => item.id !== id),
        })),
      simulateThirdPartySync: async () => {
        await new Promise((resolve) => window.setTimeout(resolve, 900));
        let added = false;
        setState((current) => {
          const now = new Date().toISOString();
          if (current.requests.some((item) => item.externalReferenceId === "BC-SEL-1842")) {
            return { ...current, lastSyncAt: now };
          }
          added = true;
          const numeric = current.requests.reduce(
            (max, request) => Math.max(max, Number(request.id.replace(/\D/g, "")) || 0),
            0,
          );
          const requestId = `REQ-${String(numeric + 1).padStart(3, "0")}`;
          const request: EmergencyRequest = {
            id: requestId,
            title: "Residents isolated near Klang riverbank",
            location: "Kampung Delek, Klang, Selangor",
            area: "Klang",
            category: "Rescue and Evacuation",
            description: "Three residents report rapidly rising water around a single-storey property near the riverbank.",
            priority: "High",
            status: "Pending Review",
            sourceId: "SRC-002",
            externalReferenceId: "BC-SEL-1842",
            incidentId: "INC-002",
            reportedAt: now,
            lastUpdatedAt: now,
            peopleAffected: 3,
            vulnerableCount: 0,
            vulnerabilities: [],
            immediateHazards: ["Rising floodwater", "Strong water currents"],
            requiredResources: ["Rescue boat", "Life jackets"],
            assistanceTypes: ["Rescue boat", "Evacuation transport"],
            requesterName: "BanjirConnect user",
            address: "Kampung Delek, Klang",
            agentUrgency: "Unable to determine",
            asiPriority: "High",
            createdBy: "SYSTEM-INTEGRATION",
            informationConfidence: "Caller-reported",
          };
          return {
            ...current,
            requests: [request, ...current.requests],
            lastSyncAt: now,
            activities: [
              {
                id: nextId("ACT"),
                actorId: "SYSTEM-INTEGRATION",
                action: "Third-party emergency request imported",
                entityId: requestId,
                timestamp: now,
                detail: "Received from BanjirConnect Reporting Platform",
              },
              ...current.activities,
            ],
            notifications: [
              {
                id: nextId("NOT"),
                title: "New third-party request imported",
                message: `${requestId} from Klang requires helpline review.`,
                level: "Warning",
                read: false,
                createdAt: now,
                requestId,
                relatedEntityId: requestId,
                entityType: "incident",
                targetRole: "coordinator",
              },
              ...current.notifications,
            ],
          };
        });
        return added;
      },
      generateRequestId,
      confirmPriority: (requestId, priority, reason) => {
        const request = state.requests.find((item) => item.id === requestId);
        if (!request) return { ok: false, message: "Incident could not be found." };
        const now = new Date().toISOString();
        const nextStatus = request.status === "Pending Review" ? "Pending Assignment" : request.status;
        setState((current) => ({
          ...current,
          requests: current.requests.map((item) =>
            item.id === requestId
              ? {
                  ...item,
                  coordinatorPriority: priority,
                  priority,
                  status: nextStatus,
                  lastUpdatedAt: now,
                }
              : item,
          ),
          activities: [
            {
              id: nextId("ACT"),
              actorId: "USR-002",
              action: priority === request.asiPriority ? "Incident priority confirmed" : "Incident priority overridden",
              entityId: requestId,
              timestamp: now,
              detail: `${priority} priority confirmed${reason ? ` · ${reason}` : ""}`,
              previousValue: request.coordinatorPriority ?? "Awaiting confirmation",
              updatedValue: priority,
            },
            ...current.activities,
          ],
          notifications: [
            {
              id: nextId("NOT"),
              title: "Incident priority confirmed",
              message: `${requestId} confirmed as ${priority} priority by the coordinator.`,
              level: priority === "Critical" ? "Critical" : "Info",
              read: false,
              createdAt: now,
              requestId,
              relatedEntityId: requestId,
              entityType: "incident",
              targetRole: "helpline",
            },
            ...current.notifications,
          ],
        }));
        return { ok: true, message: `${priority} priority confirmed.` };
      },
      updateIncidentStatus: (requestId, status, reason) => {
        const request = state.requests.find((item) => item.id === requestId);
        if (!request) return { ok: false, message: "Incident could not be found." };
        if (status === "Cancelled" && !reason?.trim()) {
          return { ok: false, message: "A reason is required to cancel an incident." };
        }
        const normalize = (value: RequestStatus) =>
          value === "Pending assignment" ? "Pending Assignment" : value === "In progress" ? "In Progress" : value;
        const transitions: Record<string, string[]> = {
          "Pending Review": ["Pending Assignment", "Cancelled"],
          "Pending Assignment": ["Assigned", "Cancelled"],
          Assigned: ["In Progress", "Cancelled"],
          "In Progress": ["Resolved", "Cancelled"],
          Resolved: ["Closed"],
          Closed: [],
          Cancelled: [],
        };
        const currentStatus = normalize(request.status);
        if (status !== request.status && !transitions[currentStatus]?.includes(normalize(status))) {
          return { ok: false, message: `Cannot change ${request.status} directly to ${status}.` };
        }
        const now = new Date().toISOString();
        setState((current) => ({
          ...current,
          requests: current.requests.map((item) => item.id === requestId ? { ...item, status, lastUpdatedAt: now } : item),
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Incident status changed", entityId: requestId, timestamp: now, detail: `${request.status} → ${status}${reason ? ` · ${reason}` : ""}`, previousValue: request.status, updatedValue: status }, ...current.activities],
          notifications: [{ id: nextId("NOT"), title: "Operational status updated", message: `${requestId} changed from ${request.status} to ${status}.`, level: "Info", read: false, createdAt: now, requestId, relatedEntityId: requestId, entityType: "incident", targetRole: "helpline" }, ...current.notifications],
        }));
        return { ok: true, message: `Incident status updated to ${status}.` };
      },
      allocateResource: (requestId, resourceId, quantity, notes) => {
        const request = state.requests.find((item) => item.id === requestId);
        const resource = state.resources.find((item) => item.id === resourceId);
        if (!request || !resource) return { ok: false, message: "Incident or resource could not be found." };
        if (!Number.isInteger(quantity) || quantity <= 0) return { ok: false, message: "Enter a valid allocation quantity." };
        if (quantity > resource.available) return { ok: false, message: `Only ${resource.available} units are available.` };
        if (state.resourceAllocations.some((item) => item.requestId === requestId && item.resourceId === resourceId && item.status === "Active")) {
          return { ok: false, message: "This resource already has an active allocation for the incident." };
        }
        const now = new Date().toISOString();
        const allocationId = nextId("RAL");
        const allocation: ResourceAllocation = { id: allocationId, requestId, resourceId, quantity, notes, allocatedBy: "USR-002", allocatedAt: now, status: "Active" };
        setState((current) => ({
          ...current,
          resourceAllocations: [allocation, ...current.resourceAllocations],
          resources: current.resources.map((item) => item.id === resourceId ? { ...item, available: item.available - quantity, allocated: (item.allocated ?? 0) + quantity, lastUpdatedAt: now } : item),
          requests: current.requests.map((item) => item.id === requestId ? { ...item, allocatedResources: [...(item.allocatedResources ?? []), `${resource.name} × ${quantity}`], lastUpdatedAt: now } : item),
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Resources allocated", entityId: requestId, timestamp: now, detail: `${resource.name} × ${quantity} allocated`, updatedValue: allocationId }, ...current.activities],
          notifications: [{ id: nextId("NOT"), title: "Resources allocated", message: `${resource.name} × ${quantity} allocated to ${requestId}.`, level: "Info", read: false, createdAt: now, requestId, relatedEntityId: resourceId, entityType: "resource", targetRole: "helpline" }, ...current.notifications],
        }));
        return { ok: true, message: "Resource allocation recorded.", id: allocationId };
      },
      releaseResource: (allocationId) => {
        const allocation = state.resourceAllocations.find((item) => item.id === allocationId && item.status === "Active");
        if (!allocation) return { ok: false, message: "Active allocation could not be found." };
        const resource = state.resources.find((item) => item.id === allocation.resourceId);
        if (!resource) return { ok: false, message: "Resource could not be found." };
        const now = new Date().toISOString();
        setState((current) => ({
          ...current,
          resourceAllocations: current.resourceAllocations.map((item) => item.id === allocationId ? { ...item, status: "Released", releasedAt: now } : item),
          resources: current.resources.map((item) => item.id === resource.id ? { ...item, available: resource.reusable ? item.available + allocation.quantity : item.available, allocated: Math.max(0, (item.allocated ?? 0) - allocation.quantity), lastUpdatedAt: now } : item),
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Resource allocation released", entityId: allocation.requestId, timestamp: now, detail: `${resource.name} × ${allocation.quantity} released${resource.reusable ? " to inventory" : " (consumable)"}` }, ...current.activities],
        }));
        return { ok: true, message: resource.reusable ? "Allocation released to inventory." : "Consumable allocation closed." };
      },
      addResource: (resource) =>
        setState((current) => ({
          ...current,
          resources: [{ ...resource, id: `RES-${String(current.resources.length + 1).padStart(3, "0")}`, allocated: resource.allocated ?? 0, unavailable: resource.unavailable ?? 0, lastUpdatedAt: new Date().toISOString() }, ...current.resources],
        })),
      updateResource: (id, patch) => {
        const resource = state.resources.find((item) => item.id === id);
        if (!resource) return { ok: false, message: "Resource could not be found." };
        const quantity = patch.quantity ?? resource.quantity;
        const available = patch.available ?? resource.available;
        if (quantity < 0 || available < 0 || available > quantity) return { ok: false, message: "Inventory values are invalid." };
        setState((current) => ({ ...current, resources: current.resources.map((item) => item.id === id ? { ...item, ...patch, lastUpdatedAt: new Date().toISOString() } : item) }));
        return { ok: true, message: "Resource updated." };
      },
      assignResponder: (requestId, targetId, instructions) => {
        const request = state.requests.find((item) => item.id === requestId);
        if (!request) return { ok: false, message: "Incident could not be found." };
        if (state.assignments.some((item) => item.requestId === requestId && ["Approved", "En route", "On scene"].includes(item.status))) {
          return { ok: false, message: "This incident already has an active assignment." };
        }
        const team = state.teams.find((item) => item.id === targetId);
        const responderIds = team?.responderIds ?? [targetId];
        const selected = responderIds.map((id) => state.responders.find((item) => item.id === id));
        if (selected.some((item) => !item || item.status !== "Available" || item.currentAssignmentId)) {
          return { ok: false, message: "One or more selected responders are not available." };
        }
        const now = new Date().toISOString();
        const assignmentId = nextId("ASN");
        const assignment: Assignment = { id: assignmentId, requestId, teamId: team?.id ?? "", responderIds, status: "Approved", assignedAt: now, assignedBy: "USR-002", instructions, destination: request.location };
        setState((current) => ({
          ...current,
          assignments: [assignment, ...current.assignments],
          mobileConversations: [{
            id: `COM-${assignmentId}`,
            name: `${requestId} Incident Channel`,
            participantIds: ["USR-002", ...responderIds.map((id) => current.responders.find((item) => item.id === id)?.userId).filter((id): id is string => Boolean(id))],
            relatedRequestId: requestId,
            relatedAssignmentId: assignmentId,
            channelType: "Incident",
            messages: [{ id: nextId("MOB-MSG"), conversationId: `COM-${assignmentId}`, senderId: "USR-002", content: instructions || `Assignment ${assignmentId} approved. Review incident details and acknowledge receipt.`, timestamp: now, readBy: ["USR-002"], syncStatus: "Synchronized", fictionalSeed: false }],
          }, ...current.mobileConversations.filter((item) => item.id !== `COM-${assignmentId}`)],
          responders: current.responders.map((item) => responderIds.includes(item.id) ? { ...item, status: "Assigned", currentAssignmentId: assignmentId, lastUpdatedAt: now } : item),
          requests: current.requests.map((item) => item.id === requestId ? { ...item, status: "Assigned", assignedTeam: team?.name ?? selected[0]?.callSign, assignedTeamId: team?.id, assignedResponderId: team ? undefined : targetId, assignmentTimestamp: now, lastUpdatedAt: now } : item),
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Responder assignment confirmed", entityId: requestId, timestamp: now, detail: `${team?.name ?? selected[0]?.callSign} assigned · ${instructions ?? "No additional instructions"}`, updatedValue: assignmentId }, ...current.activities],
          notifications: [{ id: nextId("NOT"), title: "New emergency assignment", message: `${requestId} assigned to ${team?.name ?? selected[0]?.callSign}.`, level: request.priority === "Critical" ? "Critical" : "Info", read: false, createdAt: now, requestId, relatedEntityId: targetId, entityType: "responder", targetRole: "responder" }, ...current.notifications],
        }));
        return { ok: true, message: "Responder assignment confirmed.", id: assignmentId };
      },
      addResponder: (responder) =>
        setState((current) => ({
          ...current,
          responders: [{ ...responder, id: `RSP-${String(current.responders.length + 1).padStart(3, "0")}`, lastUpdatedAt: new Date().toISOString() }, ...current.responders],
        })),
      updateResponder: (id, patch) => {
        const responder = state.responders.find((item) => item.id === id);
        if (!responder) return { ok: false, message: "Responder could not be found." };
        if (responder.currentAssignmentId && patch.status === "Available") return { ok: false, message: "An actively assigned responder cannot be marked available." };
        setState((current) => ({ ...current, responders: current.responders.map((item) => item.id === id ? { ...item, ...patch, lastUpdatedAt: new Date().toISOString() } : item) }));
        return { ok: true, message: "Responder status updated." };
      },
      addTeam: (team) =>
        setState((current) => ({
          ...current,
          teams: [{ ...team, id: `TEAM-${String(current.teams.length + 1).padStart(3, "0")}` }, ...current.teams.map((item) => ({ ...item, responderIds: item.responderIds.filter((id) => !team.responderIds.includes(id)) }))],
          responders: current.responders.map((item) => team.responderIds.includes(item.id) ? { ...item, teamId: `TEAM-${String(current.teams.length + 1).padStart(3, "0")}` } : item),
        })),
      addShelter: (shelter) =>
        setState((current) => ({
          ...current,
          shelters: [{ ...shelter, id: `SHL-${String(current.shelters.length + 1).padStart(3, "0")}`, lastUpdatedAt: new Date().toISOString() }, ...current.shelters],
        })),
      updateShelter: (id, patch) => {
        const shelter = state.shelters.find((item) => item.id === id);
        if (!shelter) return { ok: false, message: "Shelter could not be found." };
        const capacity = patch.capacity ?? shelter.capacity;
        const occupancy = patch.occupancy ?? shelter.occupancy;
        if (capacity < 0 || occupancy < 0) return { ok: false, message: "Capacity and occupancy cannot be negative." };
        const now = new Date().toISOString();
        const ratio = capacity ? occupancy / capacity : 0;
        setState((current) => ({
          ...current,
          shelters: current.shelters.map((item) => item.id === id ? { ...item, ...patch, lastUpdatedAt: now } : item),
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Shelter occupancy updated", entityId: id, timestamp: now, detail: `${shelter.name}: ${shelter.occupancy} → ${occupancy} occupants`, previousValue: String(shelter.occupancy), updatedValue: String(occupancy) }, ...current.activities],
          notifications: ratio >= 0.9 ? [{ id: nextId("NOT"), title: ratio >= 1 ? "Shelter at or over capacity" : "Shelter nearing capacity", message: `${shelter.name} is at ${Math.round(ratio * 100)}% occupancy.`, level: ratio >= 1 ? "Critical" : "Warning", read: false, createdAt: now, relatedEntityId: id, entityType: "shelter", targetRole: "coordinator" }, ...current.notifications] : current.notifications,
        }));
        return { ok: true, message: occupancy > capacity ? "Occupancy saved with over-capacity warning." : "Shelter information updated." };
      },
      saveAsiAnalysis: (analysis) =>
        setState((current) => ({
          ...current,
          asiAnalyses: [
            analysis,
            ...current.asiAnalyses.map((item) =>
              item.requestId === analysis.requestId
                ? { ...item, reviewStatus: "Potentially outdated" as const }
                : item,
            ),
          ],
        })),
      saveConversation: (conversation) =>
        setState((current) => ({
          ...current,
          asiConversations: [
            conversation,
            ...current.asiConversations.filter((item) => item.id !== conversation.id),
          ],
        })),
      deleteConversation: (id) =>
        setState((current) => ({
          ...current,
          asiConversations: current.asiConversations.filter((item) => item.id !== id),
        })),
      recordDecision: (decision) =>
        setState((current) => ({
          ...current,
          decisionRecords: [
            decision,
            ...current.decisionRecords.filter((item) => item.id !== decision.id),
          ],
          activities: [
            {
              id: nextId("ACT"),
              actorId: decision.decidedBy,
              action: decision.status === "Deferred" ? "Response strategy decision deferred" : "Response strategy confirmed",
              entityId: decision.requestId,
              timestamp: decision.decidedAt,
              detail: `${decision.selectedStrategyTitle} · ${decision.rationale || "No additional rationale recorded"}`,
            },
            ...current.activities,
          ],
        })),
      setForecastContext: (scenario, horizon) =>
        setState((current) => {
          const severe = scenario === "Severe Rainfall and Rising Water Levels";
          const duplicate = current.notifications.some(
            (item) => item.relatedEntityId === "FORECAST-SEVERE" && !item.read,
          );
          return {
            ...current,
            forecastScenario: scenario,
            forecastHorizon: horizon,
            notifications:
              severe && !duplicate
                ? [
                    {
                      id: nextId("NOT"),
                      title: "Predicted flood risk increased",
                      message: "Simulated severe rainfall scenario indicates elevated future risk in Taman Sri Muda and Klang.",
                      level: "Warning",
                      read: false,
                      createdAt: new Date().toISOString(),
                      relatedEntityId: "FORECAST-SEVERE",
                      entityType: "incident",
                      targetRole: "coordinator",
                    },
                    ...current.notifications,
                  ]
                : current.notifications,
          };
        }),
      saveOptimizationRun: (run) =>
        setState((current) => ({
          ...current,
          optimizationRuns: [run, ...current.optimizationRuns.filter((item) => item.id !== run.id)],
          activities: [
            {
              id: nextId("ACT"),
              actorId: "USR-002",
              action: "Optimization result generated",
              entityId: run.incidentIds[0] ?? run.id,
              timestamp: run.generatedAt,
              detail: `${run.category} · ${run.id} · ${run.candidates.length} candidate solution(s)`,
            },
            ...current.activities,
          ],
          notifications: current.notifications.some((item) => item.relatedEntityId === run.id && !item.read)
            ? current.notifications
            : [
                {
                  id: nextId("NOT"),
                  title: "Optimization plan awaiting review",
                  message: `${run.category} run ${run.id} has candidate results available.`,
                  level: "Info",
                  read: false,
                  createdAt: run.generatedAt,
                  requestId: run.incidentIds[0],
                  relatedEntityId: run.id,
                  targetRole: "coordinator",
                },
                ...current.notifications,
              ],
        })),
      updateOptimizationRun: (id, patch) =>
        setState((current) => ({
          ...current,
          optimizationRuns: current.optimizationRuns.map((item) =>
            item.id === id ? { ...item, ...patch } : item,
          ),
        })),
      approveRoute: (route) =>
        setState((current) => ({
          ...current,
          approvedRoutes: [route, ...current.approvedRoutes.filter((item) => item.id !== route.id)],
          requests: current.requests.map((item) =>
            item.id === route.incidentId
              ? { ...item, approvedRouteId: route.id, lastUpdatedAt: route.approvedAt }
              : item,
          ),
          assignments: current.assignments.map((item) =>
            item.requestId === route.incidentId ? { ...item, routeId: route.id } : item,
          ),
          activities: [
            {
              id: nextId("ACT"),
              actorId: route.approvedBy,
              action: "Operational route approved",
              entityId: route.incidentId,
              timestamp: route.approvedAt,
              detail: `${route.id} · ${route.origin} → ${route.destination} · ${route.distanceKm} km`,
              updatedValue: route.runId,
            },
            ...current.activities,
          ],
          notifications: [
            {
              id: nextId("NOT"),
              title: "Operational route approved",
              message: `${route.id} approved for ${route.incidentId}.`,
              level: "Info",
              read: false,
              createdAt: route.approvedAt,
              requestId: route.incidentId,
              relatedEntityId: route.id,
              targetRole: "responder",
            },
            ...current.notifications,
          ],
        })),
      applyResourceOptimization: (runId, proposals) => {
        const positive = proposals.filter((item) => item.proposed > 0);
        const totals = positive.reduce<Record<string, number>>((acc, item) => ({ ...acc, [item.resourceId]: (acc[item.resourceId] ?? 0) + item.proposed }), {});
        if (!positive.length) return { ok: false, message: "The selected plan contains no allocatable quantities." };
        for (const [resourceId, quantity] of Object.entries(totals)) {
          const resource = state.resources.find((item) => item.id === resourceId);
          if (!resource || quantity > resource.available) return { ok: false, message: `${resource?.name ?? resourceId} no longer has sufficient inventory.` };
        }
        if (positive.some((proposal) => state.resourceAllocations.some((item) => item.requestId === proposal.requestId && item.resourceId === proposal.resourceId && item.status === "Active"))) {
          return { ok: false, message: "An active allocation now conflicts with this plan. Refresh inputs and regenerate." };
        }
        const now = new Date().toISOString();
        const allocations = positive.map((proposal, index): ResourceAllocation => ({
          id: `${runId}-RAL-${index + 1}`,
          requestId: proposal.requestId,
          resourceId: proposal.resourceId,
          quantity: proposal.proposed,
          notes: `Approved from optimization run ${runId}`,
          allocatedBy: "USR-002",
          allocatedAt: now,
          status: "Active",
        }));
        setState((current) => ({
          ...current,
          resourceAllocations: [...allocations, ...current.resourceAllocations],
          resources: current.resources.map((resource) => {
            const quantity = totals[resource.id] ?? 0;
            return quantity ? { ...resource, available: resource.available - quantity, allocated: (resource.allocated ?? 0) + quantity, lastUpdatedAt: now } : resource;
          }),
          requests: current.requests.map((request) => {
            const entries = positive.filter((item) => item.requestId === request.id);
            return entries.length ? { ...request, allocatedResources: [...(request.allocatedResources ?? []), ...entries.map((item) => `${item.resourceName} × ${item.proposed}`)], lastUpdatedAt: now } : request;
          }),
          optimizationRuns: current.optimizationRuns.map((run) => run.id === runId ? { ...run, status: "Approved", responsibleCoordinator: "USR-002", approvedAt: now } : run),
          activities: [
            ...positive.map((item, index): Activity => ({ id: `${runId}-ACT-${index}`, actorId: "USR-002", action: "Quantum-assisted resource plan approved", entityId: item.requestId, timestamp: now, detail: `${item.resourceName} × ${item.proposed} committed · ${runId}` })),
            ...current.activities,
          ],
          notifications: [
            ...[...new Set(positive.map((item) => item.requestId))].map((requestId, index): AppNotification => ({ id: `${runId}-NOT-${index}`, title: "Resource allocation plan approved", message: `Optimization plan ${runId} committed resources to ${requestId}.`, level: "Info", read: false, createdAt: now, requestId, relatedEntityId: runId, targetRole: "helpline" })),
            ...current.notifications,
          ],
        }));
        return { ok: true, message: `${allocations.length} resource allocation(s) approved and committed.` };
      },
      applyResponderOptimization: (runId, proposals, instructions) => {
        const responderIds = proposals.flatMap((item) => item.responderIds);
        if (!proposals.length) return { ok: false, message: "The selected plan contains no responder assignments." };
        if (new Set(responderIds).size !== responderIds.length) return { ok: false, message: "A responder appears in more than one proposed assignment." };
        if (proposals.some((item) => item.missingSkills.length)) return { ok: false, message: "Mandatory capability coverage is incomplete." };
        if (responderIds.some((id) => {
          const responder = state.responders.find((item) => item.id === id);
          return !responder || responder.status !== "Available" || responder.currentAssignmentId;
        })) return { ok: false, message: "One or more proposed responders are no longer available." };
        if (proposals.some((proposal) => state.assignments.some((item) => item.requestId === proposal.requestId && ["Approved", "En route", "On scene"].includes(item.status)))) {
          return { ok: false, message: "An incident now has a conflicting active assignment." };
        }
        const now = new Date().toISOString();
        const created = proposals.map((proposal, index): Assignment => ({
          id: `${runId}-ASN-${index + 1}`,
          requestId: proposal.requestId,
          teamId: state.teams.some((item) => item.id === proposal.targetId) ? proposal.targetId : "",
          responderIds: proposal.responderIds,
          status: "Approved",
          assignedAt: now,
          assignedBy: "USR-002",
          instructions: instructions || `Approved from optimization run ${runId}`,
          destination: state.requests.find((item) => item.id === proposal.requestId)?.location,
        }));
        const assignmentByResponder = Object.fromEntries(created.flatMap((assignment) => (assignment.responderIds ?? []).map((id) => [id, assignment.id])));
        setState((current) => ({
          ...current,
          assignments: [...created, ...current.assignments],
          mobileConversations: [
            ...created.map((assignment) => ({
              id: `COM-${assignment.id}`,
              name: `${assignment.requestId} Incident Channel`,
              participantIds: ["USR-002", ...(assignment.responderIds ?? []).map((id) => current.responders.find((item) => item.id === id)?.userId).filter((id): id is string => Boolean(id))],
              relatedRequestId: assignment.requestId,
              relatedAssignmentId: assignment.id,
              channelType: "Incident" as const,
              messages: [{ id: nextId("MOB-MSG"), conversationId: `COM-${assignment.id}`, senderId: "USR-002", content: instructions || `Quantum-assisted assignment ${assignment.id} approved. Review and acknowledge before deployment.`, timestamp: now, readBy: ["USR-002"], syncStatus: "Synchronized" as const }],
            })),
            ...current.mobileConversations.filter((conversation) => !created.some((assignment) => conversation.id === `COM-${assignment.id}`)),
          ],
          responders: current.responders.map((item) => assignmentByResponder[item.id] ? { ...item, status: "Assigned", currentAssignmentId: assignmentByResponder[item.id], lastUpdatedAt: now } : item),
          requests: current.requests.map((request) => {
            const proposal = proposals.find((item) => item.requestId === request.id);
            if (!proposal) return request;
            const team = current.teams.find((item) => item.id === proposal.targetId);
            return { ...request, status: "Assigned", assignedTeam: proposal.targetLabel, assignedTeamId: team?.id, assignedResponderId: team ? undefined : proposal.targetId, assignmentTimestamp: now, lastUpdatedAt: now };
          }),
          optimizationRuns: current.optimizationRuns.map((run) => run.id === runId ? { ...run, status: "Approved", responsibleCoordinator: "USR-002", approvedAt: now } : run),
          activities: [...proposals.map((item, index): Activity => ({ id: `${runId}-ACT-${index}`, actorId: "USR-002", action: "Quantum-assisted responder plan approved", entityId: item.requestId, timestamp: now, detail: `${item.targetLabel} assigned · ${runId}` })), ...current.activities],
          notifications: [...proposals.map((item, index): AppNotification => ({ id: `${runId}-NOT-${index}`, title: "Responder assignment approved", message: `${item.targetLabel} assigned to ${item.requestId} through reviewed plan ${runId}.`, level: "Info", read: false, createdAt: now, requestId: item.requestId, relatedEntityId: item.targetId, entityType: "responder", targetRole: "responder" })), ...current.notifications],
        }));
        return { ok: true, message: `${created.length} responder assignment(s) approved and committed.` };
      },
      acknowledgeAssignment: (assignmentId, responderId) => {
        const assignment = state.assignments.find((item) => item.id === assignmentId);
        if (!assignment || !assignment.responderIds?.includes(responderId)) return { ok: false, message: "This assignment is not authorized for the responder." };
        if (assignment.acknowledgements?.some((item) => item.responderId === responderId)) return { ok: false, message: "Assignment already acknowledged." };
        const connectivity = state.responderOperationalStates.find((item) => item.responderId === responderId)?.connectivity ?? "Connected";
        const now = new Date().toISOString();
        if (connectivity === "Offline") {
          setState((current) => ({ ...current, queuedMobileActions: [{ id: nextId("QUE"), responderId, type: "acknowledgement", payload: { assignmentId }, queuedAt: now, status: "Queued" }, ...current.queuedMobileActions] }));
          return { ok: true, message: "Acknowledgement queued. It has not been delivered to Command Centre." };
        }
        setState((current) => ({
          ...current,
          assignments: current.assignments.map((item) => item.id === assignmentId ? { ...item, acknowledgements: [...(item.acknowledgements ?? []), { responderId, acknowledgedAt: now }], status: (item.responderIds ?? []).every((id) => id === responderId || item.acknowledgements?.some((ack) => ack.responderId === id)) ? "Acknowledged" : item.status } : item),
          responderProgress: [{ id: nextId("PRG"), assignmentId, requestId: assignment.requestId, responderId, stage: "Acknowledged", timestamp: now, synchronized: true }, ...current.responderProgress],
          activities: [{ id: nextId("ACT"), actorId: responderId, action: "Assignment acknowledged", entityId: assignment.requestId, timestamp: now, detail: `${assignmentId} acknowledged by ${responderId}` }, ...current.activities],
          notifications: [{ id: nextId("NOT"), title: "Assignment acknowledged", message: `${responderId} acknowledged ${assignmentId}.`, level: "Info", read: false, createdAt: now, requestId: assignment.requestId, relatedEntityId: assignmentId, targetRole: "coordinator" }, ...current.notifications],
        }));
        return { ok: true, message: "Assignment acknowledged and Command Centre notified." };
      },
      acknowledgeEquipment: (assignmentId, responderId) => {
        const assignment = state.assignments.find((item) => item.id === assignmentId);
        if (!assignment?.responderIds?.includes(responderId)) return { ok: false, message: "Assignment could not be found." };
        if (assignment.equipmentAcknowledgedBy?.includes(responderId)) return { ok: false, message: "Equipment receipt already acknowledged." };
        const now = new Date().toISOString();
        setState((current) => ({
          ...current,
          assignments: current.assignments.map((item) => item.id === assignmentId ? { ...item, equipmentAcknowledgedBy: [...(item.equipmentAcknowledgedBy ?? []), responderId] } : item),
          activities: [{ id: nextId("ACT"), actorId: responderId, action: "Assigned equipment acknowledged", entityId: assignment.requestId, timestamp: now, detail: `${responderId} confirmed receipt for ${assignmentId}` }, ...current.activities],
        }));
        return { ok: true, message: "Equipment receipt recorded." };
      },
      submitResponderProgress: (assignmentId, responderId, stage, note, exception) => {
        const assignment = state.assignments.find((item) => item.id === assignmentId);
        if (!assignment?.responderIds?.includes(responderId)) return { ok: false, message: "Assignment is not authorized for this responder." };
        const order: ProgressStage[] = ["Assigned", "Acknowledged", "En Route", "Arrived on Scene", "Response in Progress", "Task Completed"];
        const latest = state.responderProgress.find((item) => item.assignmentId === assignmentId && item.responderId === responderId);
        const currentStage = latest?.stage ?? (assignment.acknowledgements?.some((item) => item.responderId === responderId) ? "Acknowledged" : "Assigned");
        if (!exception && order.indexOf(stage) !== order.indexOf(currentStage) + 1) return { ok: false, message: `The valid next stage is ${order[order.indexOf(currentStage) + 1] ?? "coordinator review"}.` };
        if (stage === "Task Completed") return { ok: false, message: "Use the completion report before marking the task completed." };
        const connectivity = state.responderOperationalStates.find((item) => item.responderId === responderId)?.connectivity ?? "Connected";
        const now = new Date().toISOString();
        const progress: ResponderProgress = { id: nextId("PRG"), assignmentId, requestId: assignment.requestId, responderId, stage: exception ? currentStage : stage, exception, note, timestamp: now, synchronized: connectivity !== "Offline" };
        if (connectivity === "Offline") {
          setState((current) => ({ ...current, responderProgress: [progress, ...current.responderProgress], queuedMobileActions: [{ id: nextId("QUE"), responderId, type: "progress", payload: { progressId: progress.id }, queuedAt: now, status: "Queued" }, ...current.queuedMobileActions] }));
          return { ok: true, message: "Status update queued offline and not yet delivered." };
        }
        const assignmentStatus = stage === "En Route" ? "En route" : stage === "Arrived on Scene" ? "On scene" : stage === "Response in Progress" ? "Response in progress" : assignment.status;
        setState((current) => ({
          ...current,
          responderProgress: [progress, ...current.responderProgress],
          assignments: current.assignments.map((item) => item.id === assignmentId ? { ...item, status: assignmentStatus } : item),
          responders: current.responders.map((item) => item.id === responderId ? { ...item, status: ["En Route", "Arrived on Scene", "Response in Progress"].includes(stage) ? "Deployed" : item.status, lastUpdatedAt: now } : item),
          requests: current.requests.map((item) => item.id === assignment.requestId && stage === "Response in Progress" ? { ...item, status: "In Progress", lastUpdatedAt: now } : item),
          activities: [{ id: nextId("ACT"), actorId: responderId, action: exception ? `Responder reported: ${exception}` : `Responder progress: ${stage}`, entityId: assignment.requestId, timestamp: now, detail: note ?? `${assignmentId} updated` }, ...current.activities],
          notifications: [{ id: nextId("NOT"), title: exception ?? `Responder ${stage}`, message: `${responderId} updated ${assignmentId}${note ? `: ${note}` : "."}`, level: exception === "Assistance Required" ? "Warning" : "Info", read: false, createdAt: now, requestId: assignment.requestId, relatedEntityId: assignmentId, targetRole: "coordinator" }, ...current.notifications],
        }));
        return { ok: true, message: exception ? `${exception} flag submitted.` : `Progress updated to ${stage}.` };
      },
      addFieldObservation: (input) => {
        const assignment = state.assignments.find((item) => item.id === input.assignmentId);
        if (!assignment?.responderIds?.includes(input.responderId)) return { ok: false, message: "Observation assignment is not authorized." };
        const connectivity = state.responderOperationalStates.find((item) => item.responderId === input.responderId)?.connectivity ?? "Connected";
        const now = new Date().toISOString();
        const observation: FieldObservation = { ...input, id: nextId("OBS"), observedAt: now, verificationStatus: "Responder Reported", synchronized: connectivity !== "Offline" };
        const routeIssue = Boolean(input.routeId) && ["Flooded road", "Road closure", "Debris", "Damaged infrastructure", "Inaccessible destination"].includes(input.category);
        setState((current) => ({
          ...current,
          fieldObservations: [observation, ...current.fieldObservations],
          queuedMobileActions: connectivity === "Offline" ? [{ id: nextId("QUE"), responderId: input.responderId, type: "observation", payload: { observationId: observation.id }, queuedAt: now, status: "Queued" }, ...current.queuedMobileActions] : current.queuedMobileActions,
          approvedRoutes: routeIssue && connectivity !== "Offline" ? current.approvedRoutes.map((item) => item.id === input.routeId ? { ...item, status: "Requires Review" } : item) : current.approvedRoutes,
          activities: connectivity === "Offline" ? current.activities : [{ id: nextId("ACT"), actorId: input.responderId, action: routeIssue ? "Route obstruction reported" : "Field observation submitted", entityId: input.requestId, timestamp: now, detail: `${input.category} · ${input.description}` }, ...current.activities],
          notifications: connectivity === "Offline" ? current.notifications : [{ id: nextId("NOT"), title: routeIssue ? "Route requires review" : "New responder field observation", message: `${input.responderId}: ${input.category} reported for ${input.requestId}.`, level: input.severity === "Critical" ? "Critical" : "Warning", read: false, createdAt: now, requestId: input.requestId, relatedEntityId: observation.id, targetRole: "coordinator" }, ...current.notifications],
        }));
        return { ok: true, message: connectivity === "Offline" ? "Observation saved offline and queued." : "Observation submitted for coordinator review.", id: observation.id };
      },
      submitAssistanceRequest: (input) => {
        const assignment = state.assignments.find((item) => item.id === input.assignmentId);
        if (!assignment?.responderIds?.includes(input.responderId)) return { ok: false, message: "Assignment is not authorized." };
        const connectivity = state.responderOperationalStates.find((item) => item.responderId === input.responderId)?.connectivity ?? "Connected";
        const now = new Date().toISOString();
        const assistance: AssistanceRequest = { ...input, id: nextId("AST"), requestedAt: now, status: "Submitted", synchronized: connectivity !== "Offline" };
        setState((current) => ({
          ...current,
          assistanceRequests: [assistance, ...current.assistanceRequests],
          queuedMobileActions: connectivity === "Offline" ? [{ id: nextId("QUE"), responderId: input.responderId, type: "assistance", payload: { assistanceId: assistance.id }, queuedAt: now, status: "Queued" }, ...current.queuedMobileActions] : current.queuedMobileActions,
          activities: connectivity === "Offline" ? current.activities : [{ id: nextId("ACT"), actorId: input.responderId, action: "Additional assistance requested", entityId: input.requestId, timestamp: now, detail: `${input.urgency} · ${input.category} · ${input.description}` }, ...current.activities],
          notifications: connectivity === "Offline" ? current.notifications : [{ id: nextId("NOT"), title: "Responder assistance request", message: `${input.responderId} requested ${input.category} for ${input.requestId}.`, level: input.urgency === "Immediate" ? "Critical" : "Warning", read: false, createdAt: now, requestId: input.requestId, relatedEntityId: assistance.id, targetRole: "coordinator" }, ...current.notifications],
        }));
        return { ok: true, message: connectivity === "Offline" ? "Assistance request queued offline." : "Assistance request submitted for coordinator review.", id: assistance.id };
      },
      submitCompletionReport: (input) => {
        const assignment = state.assignments.find((item) => item.id === input.assignmentId);
        if (!assignment?.responderIds?.includes(input.responderId)) return { ok: false, message: "Assignment is not authorized." };
        if (!assignment.acknowledgements?.some((item) => item.responderId === input.responderId)) return { ok: false, message: "Acknowledge the assignment before submitting completion." };
        if (!input.summary.trim()) return { ok: false, message: "A completion summary is required." };
        const connectivity = state.responderOperationalStates.find((item) => item.responderId === input.responderId)?.connectivity ?? "Connected";
        const now = new Date().toISOString();
        const report: CompletionReport = { ...input, id: nextId("CMP"), submittedAt: now, reviewStatus: "Awaiting Coordinator Review", synchronized: connectivity !== "Offline" };
        const otherResponders = (assignment.responderIds ?? []).filter((id) => id !== input.responderId);
        const allOthersComplete = otherResponders.every((id) => state.completionReports.some((item) => item.assignmentId === input.assignmentId && item.responderId === id));
        setState((current) => ({
          ...current,
          completionReports: [report, ...current.completionReports],
          responderProgress: [{ id: nextId("PRG"), assignmentId: input.assignmentId, requestId: input.requestId, responderId: input.responderId, stage: "Task Completed", timestamp: now, synchronized: connectivity !== "Offline" }, ...current.responderProgress],
          assignments: current.assignments.map((item) => item.id === input.assignmentId ? { ...item, completionReportIds: [...(item.completionReportIds ?? []), report.id], status: allOthersComplete ? "Awaiting completion review" : item.status } : item),
          queuedMobileActions: connectivity === "Offline" ? [{ id: nextId("QUE"), responderId: input.responderId, type: "progress", payload: { completionId: report.id }, queuedAt: now, status: "Queued" }, ...current.queuedMobileActions] : current.queuedMobileActions,
          activities: connectivity === "Offline" ? current.activities : [{ id: nextId("ACT"), actorId: input.responderId, action: "Responder task completion submitted", entityId: input.requestId, timestamp: now, detail: `${input.assignmentId} awaiting coordinator review · ${input.summary}` }, ...current.activities],
          notifications: connectivity === "Offline" ? current.notifications : [{ id: nextId("NOT"), title: "Completion report awaiting review", message: `${input.responderId} submitted task completion for ${input.requestId}.`, level: "Info", read: false, createdAt: now, requestId: input.requestId, relatedEntityId: report.id, targetRole: "coordinator" }, ...current.notifications],
        }));
        return { ok: true, message: connectivity === "Offline" ? "Completion report saved offline and queued." : "Completion report submitted for coordinator review.", id: report.id };
      },
      reviewCompletionReport: (reportId, approve) => {
        const report = state.completionReports.find((item) => item.id === reportId);
        if (!report) return { ok: false, message: "Completion report not found." };
        const now = new Date().toISOString();
        setState((current) => {
          const reports = current.completionReports.map((item) => item.id === reportId ? { ...item, reviewStatus: approve ? "Accepted" as const : "Changes Requested" as const } : item);
          const assignment = current.assignments.find((item) => item.id === report.assignmentId);
          const allConfirmed = assignment?.responderIds?.every((id) => reports.some((item) => item.assignmentId === assignment.id && item.responderId === id && item.reviewStatus === "Accepted"));
          return {
            ...current,
            completionReports: reports,
            assignments: current.assignments.map((item) => item.id === report.assignmentId && allConfirmed ? { ...item, status: "Completed", completionReviewStatus: "Confirmed" } : item),
            activities: [{ id: nextId("ACT"), actorId: "USR-002", action: approve ? "Responder completion confirmed" : "Completion changes requested", entityId: report.assignmentId, timestamp: now, detail: `Completion report ${reportId} was ${approve ? "confirmed" : "returned for clarification"}. Incident resolution remains a separate coordinator decision.` }, ...current.activities],
            notifications: [{ id: nextId("NOT"), title: approve ? "Completion report confirmed" : "Completion report requires clarification", message: `Command Centre reviewed your report for ${report.assignmentId}.`, level: approve ? "Info" : "Warning", read: false, createdAt: now, requestId: assignment?.requestId, relatedEntityId: report.assignmentId, entityType: "responder", targetRole: "responder", targetUserId: current.responders.find((item) => item.id === report.responderId)?.userId }, ...current.notifications],
          };
        });
        return { ok: true, message: approve ? "Completion confirmed. The incident was not automatically resolved." : "Clarification requested from responder." };
      },
      reviewAssistanceRequest: (requestId, status) => {
        const assistance = state.assistanceRequests.find((item) => item.id === requestId);
        if (!assistance) return { ok: false, message: "Assistance request not found." };
        const now = new Date().toISOString();
        setState((current) => ({
          ...current,
          assistanceRequests: current.assistanceRequests.map((item) => item.id === requestId ? { ...item, status } : item),
          notifications: [{ id: nextId("NOT"), title: `Assistance request ${status.toLowerCase()}`, message: `${assistance.category} request ${assistance.id} is now ${status}.`, level: status === "Declined" ? "Warning" : "Info", read: false, createdAt: now, requestId: assistance.requestId, relatedEntityId: assistance.assignmentId, entityType: "responder", targetRole: "responder", targetUserId: current.responders.find((item) => item.id === assistance.responderId)?.userId }, ...current.notifications],
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Assistance request reviewed", entityId: assistance.requestId, timestamp: now, detail: `${assistance.id} updated to ${status}. No resources or responders were automatically deployed.` }, ...current.activities],
        }));
        return { ok: true, message: `Assistance request updated to ${status}.` };
      },
      verifyFieldObservation: (observationId, confirmed) => {
        const observation = state.fieldObservations.find((item) => item.id === observationId);
        if (!observation) return { ok: false, message: "Field observation not found." };
        setState((current) => ({
          ...current,
          fieldObservations: current.fieldObservations.map((item) => item.id === observationId ? { ...item, verificationStatus: confirmed ? "Coordinator Confirmed" : "Rejected", verifiedByCoordinator: confirmed } : item),
          approvedRoutes: current.approvedRoutes.map((route) => route.id === observation.routeId ? { ...route, status: confirmed ? "Requires Review" : "Approved" } : route),
          activities: [{ id: nextId("ACT"), actorId: "USR-002", action: confirmed ? "Field restriction confirmed" : "Field report retained as unverified", entityId: observation.requestId, timestamp: new Date().toISOString(), detail: `${observation.category}: ${observation.description}` }, ...current.activities],
        }));
        return { ok: true, message: confirmed ? "Restriction confirmed; route remains under review." : "Report marked unverified." };
      },
      sendMobileMessage: (conversationId, senderId, content) => {
        const conversation = state.mobileConversations.find((item) => item.id === conversationId);
        if (!conversation?.participantIds.includes(senderId) || !content.trim()) return { ok: false, message: "Message could not be sent to this channel." };
        const responder = state.responders.find((item) => item.userId === senderId);
        const connectivity = state.responderOperationalStates.find((item) => item.responderId === responder?.id)?.connectivity ?? "Connected";
        const now = new Date().toISOString();
        const message = { id: nextId("MOB-MSG"), conversationId, senderId, content: content.trim(), timestamp: now, readBy: [senderId], syncStatus: connectivity === "Offline" ? "Queued" as const : "Synchronized" as const };
        setState((current) => ({
          ...current,
          mobileConversations: current.mobileConversations.map((item) => item.id === conversationId ? { ...item, messages: [...item.messages, message] } : item),
          queuedMobileActions: connectivity === "Offline" && responder ? [{ id: nextId("QUE"), responderId: responder.id, type: "message", payload: { messageId: message.id }, queuedAt: now, status: "Queued" }, ...current.queuedMobileActions] : current.queuedMobileActions,
          activities: connectivity === "Offline" ? current.activities : [{ id: nextId("ACT"), actorId: senderId, action: "Operational message sent", entityId: conversation.relatedRequestId ?? conversationId, timestamp: now, detail: `Message sent to ${conversation.name}` }, ...current.activities],
        }));
        return { ok: true, message: connectivity === "Offline" ? "Message queued and not yet delivered." : "Message sent.", id: message.id };
      },
      markConversationRead: (conversationId, userId) =>
        setState((current) => ({
          ...current,
          mobileConversations: current.mobileConversations.map((conversation) => conversation.id === conversationId ? { ...conversation, messages: conversation.messages.map((message) => message.readBy.includes(userId) ? message : { ...message, readBy: [...message.readBy, userId] }) } : conversation),
        })),
      setResponderConnectivity: (responderId, connectivity) =>
        setState((current) => ({
          ...current,
          responderOperationalStates: current.responderOperationalStates.some((item) => item.responderId === responderId)
            ? current.responderOperationalStates.map((item) => item.responderId === responderId ? { ...item, connectivity } : item)
            : [{ responderId, connectivity, lastSyncAt: new Date().toISOString(), latitude: current.responders.find((item) => item.id === responderId)?.latitude ?? 3.02, longitude: current.responders.find((item) => item.id === responderId)?.longitude ?? 101.52, currentRouteSegment: 0, deviceConnections: { glasses: "Not connected", smartwatch: "Not connected" } }, ...current.responderOperationalStates],
        })),
      syncResponderQueue: (responderId) => {
        const queued = state.queuedMobileActions.filter((item) => item.responderId === responderId && item.status === "Queued");
        const acknowledgedAssignments = queued.filter((item) => item.type === "acknowledgement").map((item) => String(item.payload.assignmentId));
        const now = new Date().toISOString();
        setState((current) => ({
          ...current,
          assignments: current.assignments.map((assignment) => {
            const acknowledged = acknowledgedAssignments.includes(assignment.id) && !assignment.acknowledgements?.some((item) => item.responderId === responderId);
            const progress = current.responderProgress.find((item) => item.assignmentId === assignment.id && item.responderId === responderId);
            const status = progress?.stage === "En Route" ? "En route" : progress?.stage === "Arrived on Scene" ? "On scene" : progress?.stage === "Response in Progress" ? "Response in progress" : assignment.status;
            return acknowledged ? { ...assignment, acknowledgements: [...(assignment.acknowledgements ?? []), { responderId, acknowledgedAt: now }], status } : progress ? { ...assignment, status } : assignment;
          }),
          queuedMobileActions: current.queuedMobileActions.map((item) => item.responderId === responderId && item.status === "Queued" ? { ...item, status: "Synchronized" } : item),
          responderProgress: current.responderProgress.map((item) => item.responderId === responderId ? { ...item, synchronized: true } : item),
          fieldObservations: current.fieldObservations.map((item) => item.responderId === responderId ? { ...item, synchronized: true } : item),
          assistanceRequests: current.assistanceRequests.map((item) => item.responderId === responderId ? { ...item, synchronized: true } : item),
          completionReports: current.completionReports.map((item) => item.responderId === responderId ? { ...item, synchronized: true } : item),
          mobileConversations: current.mobileConversations.map((conversation) => ({ ...conversation, messages: conversation.messages.map((message) => message.senderId === current.responders.find((item) => item.id === responderId)?.userId && message.syncStatus === "Queued" ? { ...message, syncStatus: "Synchronized" } : message) })),
          responderOperationalStates: current.responderOperationalStates.map((item) => item.responderId === responderId ? { ...item, connectivity: "Connected", lastSyncAt: now } : item),
          activities: queued.length ? [{ id: nextId("ACT"), actorId: responderId, action: "Queued mobile updates synchronized", entityId: responderId, timestamp: now, detail: `${queued.length} queued update(s) synchronized with Command Centre.` }, ...current.activities] : current.activities,
          notifications: queued.length ? [{ id: nextId("NOT"), title: "Responder updates synchronized", message: `${responderId} synchronized ${queued.length} offline update(s).`, level: "Info", read: false, createdAt: now, relatedEntityId: responderId, entityType: "responder", targetRole: "coordinator" }, ...current.notifications] : current.notifications,
          approvedRoutes: current.approvedRoutes.map((route) => current.fieldObservations.some((observation) => observation.responderId === responderId && observation.routeId === route.id && ["Flooded road", "Road closure", "Debris", "Damaged infrastructure", "Inaccessible destination"].includes(observation.category)) ? { ...route, status: "Requires Review" } : route),
        }));
        return { ok: true, message: queued.length ? `${queued.length} queued update(s) synchronized.` : "No queued updates require synchronization." };
      },
      updateResponderLocation: (responderId, latitude, longitude, routeSegment) =>
        setState((current) => ({
          ...current,
          responders: current.responders.map((item) => item.id === responderId ? { ...item, latitude, longitude, lastUpdatedAt: new Date().toISOString() } : item),
          responderOperationalStates: current.responderOperationalStates.map((item) => item.responderId === responderId ? { ...item, latitude, longitude, currentRouteSegment: routeSegment } : item),
        })),
      requestResponderStatus: (responderId, status, reason) => {
        const responder = state.responders.find((item) => item.id === responderId);
        if (!responder) return { ok: false, message: "Responder profile could not be found." };
        if (responder.currentAssignmentId && ["Available", "Off Duty", "Unavailable"].includes(status)) {
          if (!reason?.trim()) return { ok: false, message: "Provide a reason for the coordinator." };
          const now = new Date().toISOString();
          setState((current) => ({ ...current, notifications: [{ id: nextId("NOT"), title: "Responder availability change requested", message: `${responderId} requested ${status}: ${reason}`, level: "Warning", read: false, createdAt: now, relatedEntityId: responderId, entityType: "responder", targetRole: "coordinator" }, ...current.notifications], activities: [{ id: nextId("ACT"), actorId: responderId, action: "Duty status change requested", entityId: responderId, timestamp: now, detail: `${status} · ${reason}` }, ...current.activities] }));
          return { ok: true, message: "Status change request sent to the coordinator." };
        }
        setState((current) => ({ ...current, responders: current.responders.map((item) => item.id === responderId ? { ...item, status, lastUpdatedAt: new Date().toISOString() } : item) }));
        return { ok: true, message: `Duty status updated to ${status}.` };
      },
      startTrainingSession: (scenarioId, traineeId, mode) => {
        const id = nextId("TRN");
        setState((current) => ({
          ...current,
          trainingSessions: [{ id, scenarioId, traineeId, mode, startedAt: new Date().toISOString(), completedObjectiveIds: [], mistakes: 0, status: "Active" }, ...current.trainingSessions],
        }));
        return id;
      },
      updateTrainingSession: (sessionId, patch) =>
        setState((current) => ({
          ...current,
          trainingSessions: current.trainingSessions.map((session) => session.id === sessionId ? { ...session, ...patch } : session),
        })),
      completeTrainingSession: (sessionId, result) => {
        const session = state.trainingSessions.find((item) => item.id === sessionId);
        if (!session || session.status === "Completed") return { ok: false, message: "Training session is unavailable or already completed." };
        const record: TrainingResult = { ...result, id: nextId("TRR"), sessionId, traineeId: session.traineeId, scenarioId: session.scenarioId, completedAt: new Date().toISOString() };
        setState((current) => ({
          ...current,
          trainingSessions: current.trainingSessions.map((item) => item.id === sessionId ? { ...item, status: "Completed", completedObjectiveIds: result.completedObjectiveIds, mistakes: result.mistakes } : item),
          trainingResults: [record, ...current.trainingResults],
        }));
        return { ok: true, message: "Training result saved separately from operational records.", id: record.id };
      },
      configureWearableSimulation: (patch) =>
        setState((current) => ({
          ...current,
          wearableSimulation: { ...current.wearableSimulation, ...patch },
        })),
      advanceWearableSimulation: () => {
        const selectedResponderId = state.wearableSimulation.selectedResponderId;
        if (!state.responders.some((item) => item.id === selectedResponderId)) return { ok: false, message: "Select a monitored responder." };
        const scenario = state.wearableSimulation.scenario;
        const requiredDeviceType = scenario === "Environmental Risk Review" ? "Environmental sensor" : "Smartwatch";
        if (scenario !== "Routine Monitoring" && !state.wearableDevices.some((item) => item.responderId === selectedResponderId && item.type === requiredDeviceType)) {
          return { ok: false, message: `${selectedResponderId} has no compatible simulated ${requiredDeviceType.toLowerCase()}.` };
        }
        const now = new Date().toISOString();
        let createdEventId: string | undefined;
        setState((current) => {
          const step = current.wearableSimulation.step + 1;
          const watch = current.wearableDevices.find((item) => item.responderId === selectedResponderId && item.type === "Smartwatch");
          const environmental = current.wearableDevices.find((item) => item.responderId === selectedResponderId && item.type === "Environmental sensor");
          const assignment = current.assignments.find((item) => item.responderIds?.includes(selectedResponderId) && item.status !== "Completed");
          const eventConfig =
            scenario === "Safety Review Required"
              ? { category: "Safety check suggested" as const, urgency: "Review Required" as const, description: "A simulated change in recent activity and wearable trends suggests that a status confirmation may be appropriate." }
              : scenario === "Environmental Risk Review"
                ? { category: "Environmental risk review" as const, urgency: "Review Required" as const, description: "A simulated environmental sensor observation indicates changing surrounding conditions requiring coordinator review." }
                : scenario === "Device Disconnection"
                  ? { category: "Device disconnected" as const, urgency: "Review Required" as const, description: "The simulated wearable connection was lost. Last readings are retained and must be treated as stale." }
                  : scenario === "Low Device Battery"
                    ? { category: "Low battery" as const, urgency: "Review Required" as const, description: "The simulated wearable battery is low. Check device availability without changing responder status." }
                    : undefined;
          const readingInputs: Array<{ device: WearableDevice | undefined; sensorType: WearableReading["sensorType"]; value: number; unit: string; source: WearableReading["source"] }> =
            scenario === "Environmental Risk Review"
              ? [
                  { device: environmental, sensorType: "Ambient temperature", value: 29.4 + step * 0.1, unit: "°C", source: "External environmental sensor" },
                  { device: environmental, sensorType: "Environmental humidity", value: Math.min(96, 88 + step), unit: "%", source: "External environmental sensor" },
                  { device: environmental, sensorType: "Water level", value: 1.1 + step * 0.1, unit: "m reported", source: "External environmental sensor" },
                ]
              : [
                  { device: watch, sensorType: "Heart rate", value: scenario === "Safety Review Required" ? 92 + step * 3 : 84 + step % 4, unit: "bpm", source: "Wearable sensor" },
                  { device: watch, sensorType: "Blood oxygen", value: scenario === "Safety Review Required" ? Math.max(94, 98 - step) : 98, unit: "%", source: "Wearable sensor" },
                  { device: watch, sensorType: "Skin temperature", value: scenario === "Safety Review Required" ? 36.8 + step * 0.1 : 36.7 + (step % 3) * 0.1, unit: "°C", source: "Wearable sensor" },
                  { device: watch, sensorType: "Physical activity", value: scenario === "Safety Review Required" ? 55 + step * 4 : 42 + step % 5, unit: "movement index", source: "Wearable sensor" },
                ];
          const newReadings: WearableReading[] = scenario === "Device Disconnection"
            ? []
            : readingInputs.filter((item) => item.device?.supportedSensors.includes(item.sensorType)).map((item) => ({ id: nextId("WR"), responderId: selectedResponderId, deviceId: item.device!.id, sensorType: item.sensorType, value: Number(item.value.toFixed(1)), unit: item.unit, recordedAt: now, receivedAt: now, quality: "Good", source: item.source, simulated: true }));
          const existingEvent = eventConfig && current.safetyEvents.find((item) => item.responderId === selectedResponderId && item.category === eventConfig.category && item.reviewStatus !== "Resolved");
          const event: ResponderSafetyEvent | undefined = eventConfig && !existingEvent ? {
            id: nextId("SAFE"),
            responderId: selectedResponderId,
            assignmentId: assignment?.id,
            incidentId: assignment?.requestId,
            category: eventConfig.category,
            urgency: eventConfig.urgency,
            supportingReadingIds: newReadings.map((item) => item.id),
            description: eventConfig.description,
            source: scenario === "Environmental Risk Review" ? "Environmental sensor" : scenario === "Safety Review Required" ? "Simulated ASI" : "Device monitoring",
            createdAt: now,
            reviewStatus: "New",
            delivered: true,
          } : undefined;
          createdEventId = event?.id;
          const disconnected = scenario === "Device Disconnection" && watch && watch.connectionStatus !== "Disconnected";
          const connectionEvent: DeviceConnectionEvent | undefined = disconnected ? { id: nextId("DCE"), deviceId: watch.id, responderId: selectedResponderId, previousStatus: watch.connectionStatus, nextStatus: "Disconnected", createdAt: now, simulated: true } : undefined;
          return {
            ...current,
            wearableSimulation: { ...current.wearableSimulation, step, lastAdvancedAt: now },
            wearableDevices: current.wearableDevices.map((device) => device.id === watch?.id
              ? { ...device, connectionStatus: scenario === "Device Disconnection" ? "Disconnected" : device.connectionStatus, batteryLevel: scenario === "Low Device Battery" ? Math.max(5, 16 - step * 3) : Math.max(1, device.batteryLevel - 1), lastSyncAt: scenario === "Device Disconnection" ? device.lastSyncAt : now }
              : device.id === environmental?.id && scenario === "Environmental Risk Review" ? { ...device, lastSyncAt: now, batteryLevel: Math.max(1, device.batteryLevel - 1) } : device),
            wearableReadings: [...newReadings, ...current.wearableReadings.map((reading) => disconnected && reading.deviceId === watch.id ? { ...reading, quality: "Stale" as const } : reading)].slice(0, 240),
            safetyEvents: event ? [event, ...current.safetyEvents] : current.safetyEvents,
            deviceConnectionEvents: connectionEvent ? [connectionEvent, ...current.deviceConnectionEvents] : current.deviceConnectionEvents,
            notifications: event ? [
              { id: nextId("NOT"), title: event.category, message: `${selectedResponderId}: ${event.description}`, level: "Warning", read: false, createdAt: now, requestId: assignment?.requestId, relatedEntityId: event.id, entityType: "responder", targetRole: "coordinator" },
              ...current.notifications,
            ] : current.notifications,
            activities: event ? [{ id: nextId("ACT"), actorId: "SYSTEM-WEARABLE", action: "Simulated responder safety event recorded", entityId: selectedResponderId, timestamp: now, detail: `${event.category} · Coordinator review required.` }, ...current.activities] : current.activities,
          };
        });
        return { ok: true, message: createdEventId ? `Simulation advanced and safety event ${createdEventId} created.` : "Simulation advanced with deterministic fictional readings." };
      },
      resetWearableSimulation: () => {
        const baseline = seedState();
        const now = new Date().toISOString();
        const latestBaselineReadings = new Map<string, WearableReading>();
        for (const reading of baseline.wearableReadings) {
          latestBaselineReadings.set(`${reading.deviceId}:${reading.sensorType}`, reading);
        }
        const resetReadings = [...latestBaselineReadings.values()].map((reading) => ({
          ...reading,
          id: nextId("WR"),
          recordedAt: now,
          receivedAt: now,
          quality: "Good" as const,
        }));
        setState((current) => {
          const restoredDevices = current.wearableDevices.map((device) => {
            const original = baseline.wearableDevices.find((item) => item.id === device.id);
            return original
              ? { ...device, connectionStatus: original.connectionStatus, batteryLevel: original.batteryLevel, lastSyncAt: now }
              : device;
          });
          const restoredConnections: DeviceConnectionEvent[] = current.wearableDevices.flatMap((device) => {
            const restored = restoredDevices.find((item) => item.id === device.id);
            return restored && restored.connectionStatus !== device.connectionStatus
              ? [{ id: nextId("DCE"), deviceId: device.id, responderId: device.responderId, previousStatus: device.connectionStatus, nextStatus: restored.connectionStatus, createdAt: now, simulated: true }]
              : [];
          });
          const supportedReadings = current.wearableReadings.filter((reading) => {
            const device = current.wearableDevices.find((item) => item.id === reading.deviceId);
            return !device || device.supportedSensors.includes(reading.sensorType);
          });
          return {
            ...current,
            wearableSimulation: {
              ...current.wearableSimulation,
              running: false,
              selectedResponderId: baseline.wearableSimulation.selectedResponderId,
              scenario: "Routine Monitoring",
              step: 0,
              lastAdvancedAt: undefined,
            },
            wearableDevices: restoredDevices,
            wearableReadings: [...resetReadings, ...supportedReadings].slice(0, 240),
            deviceConnectionEvents: [...restoredConnections, ...current.deviceConnectionEvents],
          };
        });
      },
      updateWearableDevice: (deviceId, patch) => {
        const device = state.wearableDevices.find((item) => item.id === deviceId);
        if (!device) return { ok: false, message: "Simulated device not found." };
        const now = new Date().toISOString();
        const nextStatus = patch.connectionStatus ?? device.connectionStatus;
        setState((current) => ({
          ...current,
          wearableDevices: current.wearableDevices.map((item) => item.id === deviceId ? { ...item, ...patch, lastSyncAt: nextStatus === "Disconnected" ? item.lastSyncAt : now } : item),
          wearableReadings: nextStatus === "Disconnected" ? current.wearableReadings.map((item) => item.deviceId === deviceId ? { ...item, quality: "Stale" as const } : item) : current.wearableReadings,
          deviceConnectionEvents: nextStatus !== device.connectionStatus ? [{ id: nextId("DCE"), deviceId, responderId: device.responderId, previousStatus: device.connectionStatus, nextStatus, createdAt: now, simulated: true }, ...current.deviceConnectionEvents] : current.deviceConnectionEvents,
          responderOperationalStates: current.responderOperationalStates.map((item) => item.responderId === device.responderId ? { ...item, deviceConnections: { ...item.deviceConnections, ...(device.type === "Smartwatch" ? { smartwatch: nextStatus === "Connected" ? "Connected" as const : "Not connected" as const } : {}), ...(device.type === "AR smart glasses" ? { glasses: nextStatus === "Connected" ? "Connected" as const : "Not connected" as const } : {}) } } : item),
        }));
        return { ok: true, message: `${device.name} updated in the prototype simulation.` };
      },
      acknowledgeSafetyEvent: (eventId) => {
        const event = state.safetyEvents.find((item) => item.id === eventId);
        if (!event || event.reviewStatus === "Resolved") return { ok: false, message: "Active safety event not found." };
        const now = new Date().toISOString();
        setState((current) => ({ ...current, safetyEvents: current.safetyEvents.map((item) => item.id === eventId ? { ...item, reviewStatus: "Acknowledged", acknowledgedAt: now, reviewingCoordinatorId: "USR-002" } : item), activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Responder safety event acknowledged", entityId: event.responderId, timestamp: now, detail: `${event.id} acknowledged; operational status unchanged.` }, ...current.activities] }));
        return { ok: true, message: "Event acknowledged. It remains open for review." };
      },
      reviewSafetyEvent: (eventId, status, notes) => {
        const event = state.safetyEvents.find((item) => item.id === eventId);
        if (!event) return { ok: false, message: "Safety event not found." };
        if (status === "Resolved" && !notes?.trim()) return { ok: false, message: "A resolution reason is required." };
        const now = new Date().toISOString();
        setState((current) => ({ ...current, safetyEvents: current.safetyEvents.map((item) => item.id === eventId ? { ...item, reviewStatus: status, reviewingCoordinatorId: "USR-002", coordinatorNotes: notes?.trim() || item.coordinatorNotes, resolutionReason: status === "Resolved" ? notes?.trim() : item.resolutionReason, resolvedAt: status === "Resolved" ? now : item.resolvedAt } : item), activities: [{ id: nextId("ACT"), actorId: "USR-002", action: status === "Resolved" ? "Responder safety event resolved" : "Responder safety event reviewed", entityId: event.responderId, timestamp: now, detail: `${event.id} → ${status}. Incident and responder availability were not automatically changed.` }, ...current.activities] }));
        return { ok: true, message: status === "Resolved" ? "Safety event resolved; related incident remains unchanged." : `Safety event updated to ${status}.` };
      },
      requestSafetyCheck: (responderId, safetyEventId) => {
        const responder = state.responders.find((item) => item.id === responderId);
        if (!responder) return { ok: false, message: "Responder not found." };
        const existing = state.responderStatusConfirmations.find((item) => item.responderId === responderId && !item.respondedAt);
        if (existing) return { ok: false, message: "A status confirmation is already awaiting response." };
        const now = new Date().toISOString();
        const confirmation: ResponderStatusConfirmation = { id: nextId("CHK"), responderId, safetyEventId, requestedBy: "USR-002", requestedAt: now };
        setState((current) => ({ ...current, responderStatusConfirmations: [confirmation, ...current.responderStatusConfirmations], safetyEvents: current.safetyEvents.map((item) => item.id === safetyEventId ? { ...item, reviewStatus: "Under Review", reviewingCoordinatorId: "USR-002" } : item), notifications: [{ id: nextId("NOT"), title: "Safety status confirmation requested", message: "Command Centre requests a self-reported status confirmation. This is not a medical assessment.", level: "Warning", read: false, createdAt: now, relatedEntityId: confirmation.id, entityType: "responder", targetRole: "responder", targetUserId: responder.userId, acknowledgementRequired: true }, ...current.notifications], activities: [{ id: nextId("ACT"), actorId: "USR-002", action: "Responder status confirmation requested", entityId: responderId, timestamp: now, detail: `Request ${confirmation.id} sent through shared responder interfaces.` }, ...current.activities] }));
        return { ok: true, message: "Safety check sent to the responder’s mobile, watch, and AR views." };
      },
      submitStatusConfirmation: (responderId, response, note) => {
        const confirmation = state.responderStatusConfirmations.find((item) => item.responderId === responderId && !item.respondedAt);
        if (!confirmation) return { ok: false, message: "No status confirmation is awaiting response." };
        const now = new Date().toISOString();
        const responder = state.responders.find((item) => item.id === responderId);
        setState((current) => ({ ...current, responderStatusConfirmations: current.responderStatusConfirmations.map((item) => item.id === confirmation.id ? { ...item, respondedAt: now, response, note } : item), notifications: [{ id: nextId("NOT"), title: `Responder status: ${response}`, message: `${responder?.callSign ?? responderId} submitted a self-reported status confirmation${note ? `: ${note}` : "."}`, level: response === "Need assistance" ? "Critical" : "Info", read: false, createdAt: now, relatedEntityId: confirmation.safetyEventId ?? confirmation.id, entityType: "responder", targetRole: "coordinator" }, ...current.notifications], safetyEvents: current.safetyEvents.map((item) => item.id === confirmation.safetyEventId && response === "Need assistance" ? { ...item, reviewStatus: "Assistance Requested", urgency: "Urgent Assistance" } : item), activities: [{ id: nextId("ACT"), actorId: responderId, action: "Responder self-reported status confirmation", entityId: responderId, timestamp: now, detail: `${response}${note ? ` · ${note}` : ""}. Not a medical clearance.` }, ...current.activities] }));
        return { ok: true, message: response === "I am okay" ? "Self-reported status sent. It is not medical clearance." : "Assistance need sent to Command Centre." };
      },
      submitWearableSos: (responderId) => {
        const existing = state.safetyEvents.find((item) => item.responderId === responderId && item.category === "Manual SOS" && item.reviewStatus !== "Resolved");
        if (existing) return { ok: false, message: `SOS ${existing.id} is already active. A duplicate was not created.` };
        const responder = state.responders.find((item) => item.id === responderId);
        if (!responder) return { ok: false, message: "Responder profile not found." };
        const assignment = state.assignments.find((item) => (item.responderIds?.includes(responderId) || item.teamId === responder.teamId) && item.status !== "Completed");
        const operational = state.responderOperationalStates.find((item) => item.responderId === responderId);
        const delivered = operational?.connectivity !== "Offline";
        const now = new Date().toISOString();
        const eventId = nextId("SOS");
        const assistanceId = assignment && delivered ? nextId("AST") : undefined;
        const event: ResponderSafetyEvent = { id: eventId, responderId, assignmentId: assignment?.id, incidentId: assignment?.requestId, category: "Manual SOS", urgency: "Urgent Assistance", supportingReadingIds: [], description: `Manual SOS submitted from smartwatch simulation at last known simulated location ${operational?.latitude ?? responder.latitude}, ${operational?.longitude ?? responder.longitude}.`, source: "Responder", createdAt: now, reviewStatus: delivered ? "New" : "New", relatedAssistanceRequestId: assistanceId, delivered };
        setState((current) => ({ ...current, safetyEvents: [event, ...current.safetyEvents], assistanceRequests: assistanceId && assignment ? [{ id: assistanceId, assignmentId: assignment.id, requestId: assignment.requestId, responderId, category: "Manual wearable SOS", urgency: "Immediate", description: event.description, requiredSupport: "Immediate coordinator contact and assistance review", location: `${operational?.latitude ?? responder.latitude}, ${operational?.longitude ?? responder.longitude}`, requestedAt: now, status: "Submitted", synchronized: true }, ...current.assistanceRequests] : current.assistanceRequests, notifications: delivered ? [{ id: nextId("NOT"), title: "Manual responder SOS", message: `${responder.callSign} submitted a simulated SOS request. Immediate coordinator review is required.`, level: "Critical", read: false, createdAt: now, requestId: assignment?.requestId, relatedEntityId: eventId, entityType: "responder", targetRole: "coordinator" }, ...current.notifications] : current.notifications, activities: [{ id: nextId("ACT"), actorId: responderId, action: delivered ? "Manual wearable SOS delivered" : "Manual wearable SOS saved offline", entityId: assignment?.requestId ?? responderId, timestamp: now, detail: delivered ? `${eventId} delivered to simulated Command Centre.` : `${eventId} has not been delivered.` }, ...current.activities] }));
        return { ok: true, message: delivered ? "SOS request submitted to the simulated command centre." : "SOS saved locally but not delivered. Mobile connectivity is offline.", id: eventId };
      },
      resetDemo: () => setState(seedState()),
    }),
    [state],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error("useAppState must be used within AppStateProvider");
  return context;
}
