
import { Appointment, AppointmentStatus } from "../types";

export const calculateAverageDuration = (history: Appointment[]): number => {
  const completed = history.filter(a => a.status === AppointmentStatus.COMPLETED && a.durationMinutes);
  if (completed.length === 0) return 15; // Default 15 minutes
  const total = completed.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
  return Math.round(total / completed.length);
};

export const formatTime = (date: Date): string => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const getPredictedWaitTimeForIndex = (
  index: number,
  currentAppointments: Appointment[],
  avgDuration: number
): number => {
  // Simple linear prediction: Avg * count before you
  // Improved: check if someone is currently in-progress
  const inProgress = currentAppointments.find(a => a.status === AppointmentStatus.IN_PROGRESS);
  let baseWait = 0;
  
  if (inProgress && inProgress.actualStartTime) {
    const elapsed = (new Date().getTime() - new Date(inProgress.actualStartTime).getTime()) / 60000;
    baseWait = Math.max(0, avgDuration - elapsed);
  }

  return baseWait + (index * avgDuration);
};
