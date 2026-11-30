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