import type { ResponderSafetyEvent, WearableDevice, WearableReading, WearableSensorType } from "./types";

export function latestReading(readings: WearableReading[], responderId: string, sensorType: WearableSensorType) {
  return readings
    .filter((item) => item.responderId === responderId && item.sensorType === sensorType)
    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
}

export function readingSeries(readings: WearableReading[], responderId: string, sensorType: WearableSensorType, count = 12) {
  return readings
    .filter((item) => item.responderId === responderId && item.sensorType === sensorType)
    .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
    .slice(-count);
}

export function latestSafetyEvent(events: ResponderSafetyEvent[], responderId: string) {
  return events
    .filter((item) => item.responderId === responderId && item.reviewStatus !== "Resolved")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
}

export function deviceFreshness(device: WearableDevice) {
  if (device.connectionStatus === "Disconnected" || device.connectionStatus === "Unavailable") return "Stale";
  const age = Date.now() - new Date(device.lastSyncAt).getTime();
  return age > 30 * 60_000 ? "Stale" : age > 10 * 60_000 ? "Delayed" : "Current";
}
