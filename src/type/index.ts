export interface UserData {
  name?: string,
  email: string,
  password: string,
  role?: "attendee" | "organizer"
}

export type Roles = "attendee" | "organizer"

export interface UserTokenData {
  id: number;
  name: string;
  email: string;
  role: Roles;
}

export const ROLES = {
   ATTENDEE : "attendee",
   ORGANIZER: "organizer",
} as const

export interface EventReqBody {
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  price: string;
}

export interface BookingReqBody {
  event_id: number;
  tickets_booked: number;
}