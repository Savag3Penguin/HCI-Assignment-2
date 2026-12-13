import { useCallback, useEffect, useRef, useState } from "react";
import type { Responder } from "../data/mockData";
import { SafetyAudio, type SafetySound } from "../services/safetyAudio";
import type { ResponderSafetyEvent } from "../wearable/types";

type AudioStatus = "Not enabled" | "Enabled" | "Muted" | "Unavailable";

function soundFor(event: ResponderSafetyEvent): SafetySound {
  if (event.urgency === "Urgent Assistance" || event.category === "Manual SOS") return "urgent";
  if (event.category === "Device disconnected") return "disconnection";
  if (event.category === "Low battery") return "lowBattery";
  return "review";
}

export function useSafetyAudio(events: ResponderSafetyEvent[], responders: Responder[]) {
  const serviceRef = useRef<SafetyAudio | null>(null);
  const knownIdsRef = useRef(new Set(events.map((event) => event.id)));
  const urgentEventRef = useRef<string | null>(null);
  const [status, setStatus] = useState<AudioStatus>("Not enabled");
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(
    typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance !== "undefined",
  );
  const [message, setMessage] = useState("");

  const enable = useCallback(async () => {
    const service = serviceRef.current ?? new SafetyAudio();
    serviceRef.current = service;
    try {
      await service.enable();
      service.setVolume(volume);
      service.setMuted(muted);
      setStatus(muted ? "Muted" : "Enabled");
      setMessage("Audio alerts enabled.");
    } catch (error) {
      setStatus("Unavailable");
      setMessage(error instanceof Error ? error.message : "Audio could not be enabled.");
    }
  }, [muted, volume]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    serviceRef.current?.setMuted(next);
    setStatus(next ? "Muted" : serviceRef.current?.enabled ? "Enabled" : "Not enabled");
    setMessage(next ? "Tone alerts muted." : "Tone alerts unmuted.");
  }, [muted]);

  const changeVolume = useCallback((nextVolume: number) => {
    setVolume(nextVolume);
    serviceRef.current?.setVolume(nextVolume);
  }, []);

  const play = useCallback((sound: SafetySound) => serviceRef.current?.play(sound), []);

  useEffect(() => {
    const service = serviceRef.current;
    const activeUrgent = events.find(
      (event) =>
        event.urgency === "Urgent Assistance" &&
        event.reviewStatus !== "Resolved" &&
        event.reviewStatus !== "Acknowledged",
    );
    if (!activeUrgent || muted || !service?.enabled) {
      service?.stopUrgent();
      urgentEventRef.current = null;
    } else if (service && urgentEventRef.current !== activeUrgent.id) {
      service?.stopUrgent();
      service.play("urgent");
      urgentEventRef.current = activeUrgent.id;
    }

    for (const event of events) {
      if (knownIdsRef.current.has(event.id)) {
        if (
          (event.reviewStatus === "Acknowledged" || event.reviewStatus === "Resolved") &&
          urgentEventRef.current === event.id
        ) {
          service?.stopUrgent();
          urgentEventRef.current = null;
        }
        continue;
      }
      knownIdsRef.current.add(event.id);
      if (event.reviewStatus === "Resolved") continue;
      const sound = soundFor(event);
      if (!muted && service?.enabled) {
        if (sound !== "urgent" || urgentEventRef.current !== event.id) service?.play(sound);
        if (sound === "urgent") urgentEventRef.current = event.id;
      }
      if (voiceEnabled && voiceAvailable) {
        const responder = responders.find((item) => item.id === event.responderId);
        const urgency =
          sound === "urgent" ? "Urgent assistance requested" : "Safety review required";
        const announcement = new SpeechSynthesisUtterance(
          `${urgency} by responder ${responder?.callSign ?? event.responderId}. Coordinator attention required.`,
        );
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(announcement);
      }
    }
  }, [events, muted, responders, status, voiceAvailable, voiceEnabled]);

  useEffect(
    () => () => {
      serviceRef.current?.dispose();
      if (typeof window !== "undefined" && "speechSynthesis" in window)
        window.speechSynthesis.cancel();
    },
    [],
  );

  const toggleVoice = useCallback(() => {
    if (!voiceAvailable) {
      setMessage("Voice announcements are not supported in this browser.");
      return;
    }
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    if (!next) window.speechSynthesis.cancel();
    setMessage(next ? "Voice announcements enabled." : "Voice announcements disabled.");
  }, [voiceAvailable, voiceEnabled]);

  return {
    status,
    muted,
    volume,
    voiceEnabled,
    voiceAvailable,
    message,
    enable,
    toggleMute,
    changeVolume,
    toggleVoice,
    testSound: () => play("test"),
    playAcknowledgement: () => play("confirmation"),
  };
}
