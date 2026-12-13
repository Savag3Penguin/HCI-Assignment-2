export type ConnectivityState = "Connected" | "Limited Connection" | "Offline" | "Synchronizing";

export type ProgressStage =
  | "Assigned"
  | "Acknowledged"
  | "En Route"
  | "Arrived on Scene"
  | "Response in Progress"
  | "Task Completed";

export type ExceptionalProgress = "Delayed" | "Assistance Required" | "Unable to Proceed";

export interface ResponderProgress {
  id: string;
  assignmentId: string;
  requestId: string;
  responderId: string;
  stage: ProgressStage;
  exception?: ExceptionalProgress;
  note?: string;
  timestamp: string;
  synchronized: boolean;
}

export interface FieldObservation {
  id: string;
  assignmentId: string;
  requestId: string;
  responderId: string;
  routeId?: string;
  routeSegmentId?: string;
  category: string;
  description: string;
  severity: "Low" | "Moderate" | "High" | "Critical";
  latitude: number;
  longitude: number;
  imageName?: string;
  observedAt: string;
  verificationStatus: "Responder Reported" | "Coordinator Confirmed" | "Rejected";
  verifiedByCoordinator?: boolean;
  synchronized: boolean;
}

export interface AssistanceRequest {
  id: string;
  assignmentId: string;
  requestId: string;
  responderId: string;
  category: string;
  urgency: "Routine" | "Urgent" | "Immediate";
  description: string;
  requiredSupport?: string;
  location: string;
  requestedAt: string;
  status: "Submitted" | "Under Review" | "Approved" | "Declined" | "Fulfilled";
  synchronized: boolean;
}

export interface CompletionReport {
  id: string;
  assignmentId: string;
  requestId: string;
  responderId: string;
  summary: string;
  peopleAssisted?: number;
  remainingRequirements?: string;
  unresolvedHazards?: string;
  equipmentCondition?: string;
  notes?: string;
  submittedAt: string;
  reviewStatus: "Awaiting Coordinator Review" | "Accepted" | "Changes Requested";
  synchronized: boolean;
}

export interface MobileMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: string;
  readBy: string[];
  syncStatus: "Synchronized" | "Queued";
  fictionalSeed?: boolean;
}

export interface MobileConversation {
  id: string;
  name: string;
  participantIds: string[];
  relatedRequestId?: string;
  relatedAssignmentId?: string;
  channelType: "Command Centre" | "Response Team" | "Incident";
  messages: MobileMessage[];
}

export interface ResponderOperationalState {
  responderId: string;
  connectivity: ConnectivityState;
  lastSyncAt: string;
  latitude: number;
  longitude: number;
  currentRouteSegment: number;
  deviceConnections: {
    glasses: "Not connected" | "Connected";
    smartwatch: "Not connected" | "Connected";
  };
}

export interface QueuedMobileAction {
  id: string;
  responderId: string;
  type: "acknowledgement" | "progress" | "observation" | "assistance" | "message";
  payload: Record<string, unknown>;
  queuedAt: string;
  status: "Queued" | "Conflict" | "Synchronized";
}
