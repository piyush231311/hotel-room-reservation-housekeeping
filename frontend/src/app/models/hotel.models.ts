export type RoomStatus = 'READY' | 'OCCUPIED' | 'CLEANING' | 'OUT_OF_SERVICE';
export type BookingStatus = 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
export type TaskType = 'CHECKOUT_CLEANING' | 'ROUTINE_CLEANING' | 'DEEP_CLEANING' | 'MAINTENANCE';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface RoomType {
  roomTypeId?: number;
  typeName: string;
  description?: string | null;
  baseRate: number;
  maxOccupancy: number;
}

export interface Room {
  roomId?: number;
  roomNumber: string;
  floor: number;
  roomTypeId: number;
  roomTypeName?: string;
  baseRate?: number;
  maxOccupancy?: number;
  roomStatus: RoomStatus;
  active: boolean;
}

export interface Guest {
  guestId?: number;
  guestCode?: string | null;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  identityType: string;
  identityReference: string;
}

export interface Reservation {
  reservationId?: number;
  reservationNumber?: string | null;
  guestId: number;
  guestName?: string;
  guestCode?: string;
  roomId: number;
  roomNumber?: string;
  roomTypeName?: string;
  roomStatus?: RoomStatus;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  bookingStatus?: BookingStatus;
  totalAmount?: number;
}

export interface HousekeepingTask {
  taskId?: number;
  roomId: number;
  roomNumber?: string;
  roomStatus?: RoomStatus;
  reservationId?: number | null;
  reservationNumber?: string | null;
  taskDate: string;
  taskType: TaskType;
  assignedTo: string;
  taskStatus?: TaskStatus;
  remarks?: string | null;
}

export interface DashboardSummary {
  totalRooms: number;
  activeRooms: number;
  readyRooms: number;
  occupiedRooms: number;
  cleaningRooms: number;
  outOfServiceRooms: number;
  occupancyRate: number;
  totalGuests: number;
  confirmedReservations: number;
  checkedInReservations: number;
  pendingTasks: number;
  inProgressTasks: number;
  todayArrivals: number;
  todayDepartures: number;
  roomsRequiringCleaning: Room[];
  recentReservations: Reservation[];
}

export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string> | null;
}

export function extractErrorMessage(err: unknown): string {
  if (!err || typeof err !== 'object') {
    return 'An unexpected error occurred.';
  }
  const httpErr = err as { status?: number; error?: ApiErrorResponse | string; message?: string };
  if (httpErr.status === 0) {
    return 'Unable to reach the backend API at http://localhost:8080. Please confirm the Spring Boot server is running.';
  }
  if (httpErr.error && typeof httpErr.error === 'object') {
    const body = httpErr.error as ApiErrorResponse;
    if (body.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
      const details = Object.values(body.fieldErrors).join(' ');
      return body.message ? `${body.message} ${details}` : details;
    }
    if (body.message) {
      return body.message;
    }
  }
  if (typeof httpErr.error === 'string' && httpErr.error.trim().length > 0) {
    return httpErr.error;
  }
  return httpErr.message || 'Request failed. Please try again.';
}
