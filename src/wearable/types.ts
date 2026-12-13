export type WearableDeviceType = "Smartwatch" | "AR smart glasses" | "Environmental sensor" | "Mobile location device";
export type WearableConnectionStatus = "Connected" | "Limited Connection" | "Disconnected" | "Synchronizing" | "Unavailable";
export type WearableSensorType = "Heart rate" | "Blood oxygen" | "Skin temperature" | "Physical activity" | "Ambient temperature" | "Environmental humidity" | "Water level" | "Simulated location";
export type WearableScenario = "Routine Monitoring" | "Safety Review Required" | "Environmental Risk Review" | "Device Disconnection" | "Low Device Battery";
export type SafetyEventCategory = "Safety check suggested" | "Manual SOS" | "Environmental risk review" | "Device disconnected" | "Low battery" | "Missing or stale telemetry" | "Responder-reported safety concern";
export type SafetyEventStatus = "New" | "Acknowledged" | "Under Review" | "Assistance Requested" | "Resolved";

export interface WearableDevice {
  id: string;
  responderId: string;
  type: WearableDeviceType;
  name: string;
  connectionStatus: WearableConnectionStatus;
  batteryLevel: number;
  lastSyncAt: string;
  supportedSensors: WearableSensorType[];
  availability: "Available" | "In use" | "Unavailable";
  simulated: true;
}

export interface WearableReading {
  id: string;
  responderId: string;
  deviceId: string;
  sensorType: WearableSensorType;
  value: number | string;
  unit: string;
  recordedAt: string;
  receivedAt: string;
  quality: "Good" | "Estimated" | "Stale" | "Unavailable";
  source: "Wearable sensor" | "External environmental sensor" | "Mobile simulation";
  simulated: true;
}

export interface ResponderSafetyEvent {
  id: string;
  responderId: string;
  assignmentId?: string;
  incidentId?: string;
  category: SafetyEventCategory;
  urgency: "Monitoring" | "Review Required" | "Urgent Assistance";
  supportingReadingIds: string[];
  description: string;
  source: "Simulated ASI" | "Responder" | "Device monitoring" | "Environmental sensor";
  createdAt: string;
  acknowledgedAt?: string;
  reviewingCoordinatorId?: string;
  reviewStatus: SafetyEventStatus;
  relatedAssistanceRequestId?: string;
  coordinatorNotes?: string;
  resolutionReason?: string;
  resolvedAt?: string;
  delivered: boolean;
}

export interface DeviceConnectionEvent {
  id: string;
  deviceId: string;
  responderId: string;
  previousStatus: WearableConnectionStatus;
  nextStatus: WearableConnectionStatus;
  createdAt: string;
  simulated: true;
}

export interface ResponderStatusConfirmation {
  id: string;
  responderId: string;
  safetyEventId?: string;
  requestedBy: string;
  requestedAt: string;
  respondedAt?: string;
  response?: "I am okay" | "Need assistance";
  note?: string;
}

export interface WearableSimulationState {
  running: boolean;
  selectedResponderId: string;
  scenario: WearableScenario;
  step: number;
  lastAdvancedAt?: string;
}

export function responderMonitoringStatus(events: ResponderSafetyEvent[], devices: WearableDevice[], responderId: string) {
  const active = events.filter((event) => event.responderId === responderId && event.reviewStatus !== "Resolved");
  if (active.some((event) => event.urgency === "Urgent Assistance")) return "Urgent Assistance" as const;
  if (active.some((event) => event.urgency === "Review Required")) return "Review Required" as const;
  if (devices.some((device) => device.responderId === responderId && device.connectionStatus === "Disconnected")) return "Disconnected or Unknown" as const;
  return "Monitoring" as const;
}
