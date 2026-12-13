import { useAuth } from "../auth/AuthContext";
import { useAppState } from "../state/AppState";

export function useResponderData() {
  const { user } = useAuth();
  const state = useAppState();
  const responder = state.responders.find((item) => item.id === user?.responderId && item.userId === user?.id);
  const assignments = responder
    ? state.assignments
        .filter((item) => item.responderIds?.includes(responder.id) || (item.teamId && item.teamId === responder.teamId))
        .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime())
    : [];
  const activeAssignments = assignments.filter((item) => !["Completed"].includes(item.status));
  const activeAssignment = activeAssignments[0];
  const relevantRequestIds = new Set(assignments.map((item) => item.requestId));
  const notifications = state.notifications.filter(
    (item) =>
      (item.targetUserId === user?.id ||
        (!item.targetUserId && (item.targetRole === "responder" || item.targetRole === "all"))) &&
      (!item.requestId || relevantRequestIds.has(item.requestId)),
  );
  const operationalState = responder
    ? state.responderOperationalStates.find((item) => item.responderId === responder.id)
    : undefined;

  return {
    user,
    state,
    responder,
    assignments,
    activeAssignments,
    activeAssignment,
    notifications,
    operationalState,
  };
}
