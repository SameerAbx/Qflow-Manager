
export enum AppointmentStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  RESCHEDULED = 'RESCHEDULED',
  NO_SHOW = 'NO_SHOW'
}

export interface Appointment {
  id: string;
  tokenNumber: string; // Anonymous ID for public display
  patientName: string;
  phone?: string;
  email?: string;
  insuranceDetails?: string;
  reason: string;
  scheduledTime: Date; 
  predictedStartTime: Date; 
  actualStartTime?: Date;
  actualEndTime?: Date;
  status: AppointmentStatus;
  durationMinutes?: number; 
  notified: boolean;
}

export interface QueueStats {
  averageDuration: number;
  totalCompleted: number;
  currentWaitTime: number;
  efficiencyScore: string;
}

export interface AIInsights {
  prediction: string;
  advice: string;
  trend: 'up' | 'down' | 'stable';
}
