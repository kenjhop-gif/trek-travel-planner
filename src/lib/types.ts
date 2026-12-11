export type ThemeId =
  | "polarsteps-classic"
  | "alpine-pine"
  | "amalfi-coast"
  | "desert-terracotta"
  | "midnight-atlas";

export type TripStatus = "upcoming" | "archived";

export type TransitType = "flight" | "train" | "car" | "transfer";

export type PlaceCategory =
  | "Food"
  | "Sights"
  | "Nature"
  | "Museum"
  | "Nightlife"
  | "Shopping";

export type PlacePriority = "must_do" | "maybe";

export type TripTab =
  | "overview"
  | "itinerary"
  | "flights"
  | "stays"
  | "places"
  | "lists"
  | "toolkit";

export interface Trip {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  center_lat: number | null;
  center_lng: number | null;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  cover_image: string | null;
  home_currency: string;
  local_currency: string;
  local_language: string;
  timezone: string;
  status: TripStatus;
  notes: string | null;
  created_at: string;
}

export interface Flight {
  id: string;
  trip_id: string;
  type: TransitType;
  airline: string | null;
  flight_number: string | null;
  departure_airport: string;
  arrival_airport: string;
  departure_time: string; // ISO string
  arrival_time: string; // ISO string
  departure_timezone?: string | null;
  arrival_timezone?: string | null;
  terminal: string | null;
  gate: string | null;
  seat: string | null;
  confirmation_code: string | null;
  notes: string | null;
}

export interface Stay {
  id: string;
  trip_id: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  check_in: string; // ISO string
  check_out: string; // ISO string
  confirmation_code: string | null;
  phone: string | null;
  access_codes: string | null;
  wifi_details: string | null;
  cancellation_deadline: string | null; // YYYY-MM-DD
  notes: string | null;
}

export interface Place {
  id: string;
  trip_id: string;
  name: string;
  category: PlaceCategory;
  address: string | null;
  lat: number | null;
  lng: number | null;
  priority: PlacePriority;
  visited: boolean;
  assigned_day: string | null;
  opening_hours: string | null;
  url: string | null;
  notes: string | null;
}

export interface TripList {
  id: string;
  trip_id: string | null;
  user_id: string;
  title: string;
  is_template: boolean;
  created_at: string;
}

export interface ListItem {
  id: string;
  list_id: string;
  label: string;
  checked: boolean;
  sort_order: number;
}

export interface CustomPhrase {
  id: string;
  trip_id: string;
  category: string;
  english: string;
  local_text: string;
  phonetic: string | null;
}

export interface TripInput {
  title: string;
  destination: string;
  center_lat?: number | null;
  center_lng?: number | null;
  start_date: string;
  end_date: string;
  cover_image?: string | null;
  home_currency: string;
  local_currency: string;
  local_language: string;
  timezone: string;
  status?: TripStatus;
  notes?: string | null;
}

export interface FlightInput {
  trip_id: string;
  type: TransitType;
  airline?: string | null;
  flight_number?: string | null;
  departure_airport: string;
  arrival_airport: string;
  departure_time: string;
  arrival_time: string;
  departure_timezone?: string | null;
  arrival_timezone?: string | null;
  terminal?: string | null;
  gate?: string | null;
  seat?: string | null;
  confirmation_code?: string | null;
  notes?: string | null;
}

export interface StayInput {
  trip_id: string;
  name: string;
  address: string;
  lat?: number | null;
  lng?: number | null;
  check_in: string;
  check_out: string;
  confirmation_code?: string | null;
  phone?: string | null;
  access_codes?: string | null;
  wifi_details?: string | null;
  cancellation_deadline?: string | null;
  notes?: string | null;
}

export interface PlaceInput {
  trip_id: string;
  name: string;
  category: PlaceCategory;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  priority?: PlacePriority;
  visited?: boolean;
  assigned_day?: string | null;
  opening_hours?: string | null;
  url?: string | null;
  notes?: string | null;
}

export type MapPinItem =
  | { kind: "stay"; data: Stay }
  | { kind: "place"; data: Place };

export interface CustomPhraseInput {
  trip_id: string;
  category?: string;
  english: string;
  local_text: string;
  phonetic?: string | null;
}

export type PhraseCategory = "Basics" | "Dining" | "Getting Around" | "Emergencies";

export interface CuratedPhrase {
  id: string;
  category: PhraseCategory;
  english: string;
  local_text: string;
  phonetic: string;
}
