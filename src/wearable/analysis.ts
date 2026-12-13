import type { Responder } from "../data/mockData";
import type { ResponderSafetyEvent, WearableDevice, WearableReading } from "./types";
import { latestReading } from "./utils";

export function answerWearableQuery(query: string, responders: Responder[], devices: WearableDevice[], readings: WearableReading[], events: ResponderSafetyEvent[]) {
  const normalized = query.toLowerCase();
  const active = events.filter((item) => item.reviewStatus !== "Resolved");
  if (!["wearable", "safety check", "sos", "stale", "connectivity", "telemetry", "amir", "environmental observation"].some((term) => normalized.includes(term))) return null;
  if (normalized.includes("sos")) {
    const sos = active.filter((item) => item.category === "Manual SOS");
    return sos.length ? `${sos.length} active simulated SOS request(s): ${sos.map((item) => `${item.responderId} (${item.reviewStatus}, ${item.delivered ? "delivered" : "not delivered"})`).join("; ")}. A coordinator must review each request.` : "No active simulated SOS requests are recorded.";
  }
  if (normalized.includes("connectivity") || normalized.includes("stale") || normalized.includes("telemetry")) {
    const disconnected = devices.filter((item) => item.connectionStatus === "Disconnected" || item.connectionStatus === "Unavailable");
    return `${devices.filter((item) => item.connectionStatus === "Connected").length} of ${devices.length} simulated devices are connected. ${disconnected.length} device(s) are disconnected or unavailable: ${disconnected.map((item) => `${item.name} (${item.responderId})`).join(", ") || "none"}. Retained readings from disconnected devices are historical and must not be treated as current.`;
  }
  if (normalized.includes("environmental")) {
    const latest = readings.filter((item) => item.source === "External environmental sensor").sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()).slice(0, 3);
    return latest.length ? `Latest fictional environmental observations: ${latest.map((item) => `${item.sensorType} ${item.value} ${item.unit} near ${item.responderId} (${item.quality})`).join("; ")}. These sensor observations are not coordinator-confirmed hazards.` : "No environmental sensor observations are available.";
  }
  const target = normalized.includes("amir") ? responders.find((item) => item.id === "RSP-001") : undefined;
  if (target) {
    const event = active.find((item) => item.responderId === target.id);
    const heart = latestReading(readings, target.id, "Heart rate");
    return `Amir (${target.id}) has ${event ? `${event.category}, ${event.reviewStatus}` : "no active safety event"}. Latest fictional heart-rate reading: ${heart ? `${heart.value} ${heart.unit}, ${heart.quality}` : "unavailable"}. Contact the responder for status confirmation before any operational change. This is not medical interpretation.`;
  }
  const review = active.filter((item) => item.urgency === "Review Required" || item.urgency === "Urgent Assistance");
  return review.length ? `${review.length} responder safety event(s) require attention: ${review.map((item) => `${item.responderId} — ${item.category} (${item.reviewStatus})`).join("; ")}. Suggested action: review data freshness and contact the responder. Simulated readings are incomplete and cannot diagnose injury or authorize reassignment.` : "No unresolved wearable safety events currently require review. Continue routine simulated monitoring.";
}
