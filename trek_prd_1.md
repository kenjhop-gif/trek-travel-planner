# Product Requirements Document (PRD): Trek

## 1. Product Overview
- **App Name:** Trek
- **Type:** Responsive Progressive Web App (PWA) for Desktop (planning mode) and Mobile (on-the-ground mode).
- **Purpose:** A personal, modern travel companion for managing multiple trips—centralizing flights, stays, places to visit, live Google Maps with directions, weather, currency conversion, essential local phrases, and voice-enabled packing/reminder lists.

---

## 2. Tech Stack & External Services
- **Framework:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS + `shadcn/ui` + `lucide-react` icons
- **Database & Auth:** Supabase (PostgreSQL + Supabase Auth + Storage for cover photos/PDFs)
- **Hosting:** Vercel (HTTPS enabled for PWA installation & Web Speech API)
- **Maps & Places:** Google Maps JavaScript API + Google Places API via `@vis.gl/react-google-maps`
- **Weather:** Open-Meteo API (free, no API key required)
- **Currency:** Frankfurter API (`https://api.frankfurter.app`, free, no API key required) + `localStorage` caching for offline fallback
- **Voice & Audio:** Native Browser Web Speech API (`SpeechRecognition` for voice-to-list; `speechSynthesis` for phrasebook audio)
- **PWA / Offline:** `@ducanh2912/next-pwa` (or Serwist) to cache trip itinerary, confirmation codes, addresses, currency rates, and lists offline.

---

## 3. Visual Design System ("Editorial Travel Magazine")
Inspired by the clean, photography-forward editorial aesthetic of Polarsteps Stories:
- **Typography (via `next/font/google`):**
  - *Headings / Editorial Titles:* `Fraunces` (serif)
  - *UI & Body:* `Plus Jakarta Sans` (sans-serif)
  - *Data (Flight #s, Times, Confirmation Codes, Currency):* `JetBrains Mono` with `tabular-nums`
- **Layout:**
  - **Desktop:** Split-screen / 3-column layout — compact left sidebar (trip switcher + nav), scrollable central content, and a persistent live Google Map panel on the right for map-relevant views.
  - **Mobile:** One-handed bottom navigation bar (`Overview`, `Itinerary`, `Map`, `Lists`, `Toolkit`) with slide-up bottom sheets (`Drawer`/`Sheet`) for map pin details and voice dictation.
- **Signature UI Elements:**
  - Full-bleed destination hero banners with dark bottom gradient overlays and floating quick-glance vitals bars.
  - Bento-grid summary cards with generous whitespace and subtle borders.
  - One-tap copy buttons with toast confirmations (*"Confirmation code copied"*).

### 5 Switchable Color Palettes (CSS Variables, persisted in `localStorage` / user profile)
1. **Polarsteps Classic (Default Light):** Bg `#FAF9F6`, Surface `#FFFFFF`, Text `#1B2A4A`, Muted `#64748B`, Primary Accent `#E63946`, Secondary `#1D3557`
2. **Alpine Pine:** Bg `#F4F7F5`, Surface `#FFFFFF`, Text `#162E23`, Muted `#52796F`, Primary Accent `#2D6A4F`, Secondary `#40916C`
3. **Amalfi Coast:** Bg `#FDFBF7`, Surface `#FFFFFF`, Text `#0D2B45`, Muted `#5C7A99`, Primary Accent `#0077B6`, Secondary `#E07A5F`
4. **Desert Terracotta:** Bg `#FAF6F0`, Surface `#FFFFFF`, Text `#3D2C2E`, Muted `#7F6A68`, Primary Accent `#C85A32`, Secondary `#E09F3E`
5. **Midnight Atlas (Dark Mode):** Bg `#0F172A`, Surface `#1E293B`, Text `#F8FAFC`, Muted `#94A3B8`, Primary Accent `#38BDF8`, Secondary `#F59E0B`

---

## 4. Core Features & Screens

### A. Trip Dashboard (Home)
- Grid of active/upcoming trip cards with full-bleed cover image, destination, date range, and countdown badge (*"In 14 days"*, *"Active Now"*).
- **CRUD:** "+ New Trip" modal (title, destination with Places Autocomplete to capture center `lat`/`lng`, start/end dates, home currency default `CAD`, local currency, local language code, cover photo).
- Edit, Archive (moves to Past Trips tab), and Delete trip (with confirmation modal).

### B. Trip Overview & Day-by-Day Itinerary
- **Quick-Glance Bar:** Destination local clock, current/forecast weather icon + temp, and live exchange rate (e.g., `1 EUR = 1.50 CAD`).
- **Weather Module (Open-Meteo):**
  - If trip is `> 10 days` away: displays historical climate averages for those dates (avg high/low, typical precipitation).
  - If trip is `<= 10 days` away: automatically switches to a live daily forecast (high/low, rain %, wind, sunrise/sunset).
- **Day-by-Day Timeline:** Auto-generates tabs for each day of the trip (`Day 1`, `Day 2`...) combining flights, hotel check-in/out, and places assigned to that day in chronological order.

### C. Flights & Transit
- Add/edit/delete flight legs: Airline, flight number, departure/arrival airport codes, local departure/arrival times, auto-calculated duration & layover time, terminal, gate, seat, confirmation/PNR code (with **1-tap copy**), and notes.
- Support optional ground transit entries (trains, car rentals, airport transfers).

### D. Stays (Hotels & Rentals)
- Add stay using **Google Places Autocomplete** to auto-fill name, formatted address, `lat`/`lng`, and phone number.
- Fields: Check-in/out dates & times, auto-calculated nights, confirmation #, door/keypad access codes, Wi-Fi credentials, free cancellation deadline, and notes.
- Quick actions: **Copy Address**, **Call Hotel** (`tel:`), and **Get Directions** (Google Maps deep link).

### E. Places to Visit (POIs) & Live Google Map
- Add place using **Google Places Autocomplete** to auto-fill name, address, `lat`/`lng`, website, and opening hours.
- Fields: Category (`Food`, `Sights`, `Nature`, `Museum`, `Nightlife`, `Shopping`), Priority (`Must-Do` vs. `If Time Permits`), `Visited` toggle, optional `Day` assignment, and personal notes.
- **Live Google Map (`@vis.gl/react-google-maps`):**
  - Displays color-coded custom `AdvancedMarker` pins for **Stays** and **Places** (dimmed/badged when marked Visited).
  - Filter pills: `All`, `Stays`, `Places`, Category filters, and `By Day`.
  - Tapping a pin opens a sleek info card / mobile bottom sheet with place details, personal note, distance from primary stay, and a **"Get Directions"** button opening `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`.
  - Map automatically switches to a dark map style when the *Midnight Atlas* theme is active.

### F. Custom Lists + Voice Input
- Create unlimited lists per trip (e.g., *Packing*, *Don't Forget*, *Pre-Trip Tasks*).
- Checkable items with progress bar (`12 / 18 completed`) and strikethrough animation.
- **Templates:** Save any list as a reusable template and import it into future trips with one tap.
- **Voice-to-List Capture:**
  - Prominent mic button with a pulsing active ring and live transcript preview.
  - Uses browser `SpeechRecognition` API.
  - **Smart Splitting:** Automatically splits spoken phrases on commas, `"and"`, or pauses (e.g., *"rain jacket, trail shoes, and universal adapter"* → 3 separate list items) before adding them.

### G. Toolkit (Currency Converter & Phrasebook)
- **Currency Converter:**
  - Auto-paired to trip's `home_currency` ↔ `local_currency` with a 1-tap swap button.
  - Quick-reference cheat sheet strip (`5`, `10`, `20`, `50`, `100` local → home currency).
  - Fetches daily rate from Frankfurter API and caches in `localStorage` with a "Last updated" timestamp for offline use.
- **Destination Phrasebook:**
  - Auto-loads a built-in curated set of essential travel phrases based on the trip's `local_language` (categories: `Basics`, `Dining`, `Getting Around`, `Emergencies`), with English, local text, and phonetic pronunciation.
  - **Tap-to-Speak:** Speaker button on each card using `window.speechSynthesis` set to the trip's BCP-47 language tag (e.g., `pt-PT`, `fr-FR`, `es-ES`, `ja-JP`).
  - **Custom Phrases:** Ability to add and pin custom phrases per trip.

---

## 5. Supabase PostgreSQL Schema

```sql
-- Trips
create table trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  destination text not null,
  center_lat double precision,
  center_lng double precision,
  start_date date not null,
  end_date date not null,
  cover_image text,
  home_currency text default 'CAD',
  local_currency text default 'EUR',
  local_language text default 'en-US',
  timezone text default 'UTC',
  status text default 'upcoming' check (status in ('upcoming', 'archived')),
  notes text,
  created_at timestamptz default now()
);

-- Flights & Transit
create table flights (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips(id) on delete cascade not null,
  type text default 'flight' check (type in ('flight', 'train', 'car', 'transfer')),
  airline text,
  flight_number text,
  departure_airport text not null,
  arrival_airport text not null,
  departure_time timestamptz not null,
  arrival_time timestamptz not null,
  terminal text,
  gate text,
  seat text,
  confirmation_code text,
  notes text
);

-- Stays
create table stays (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips(id) on delete cascade not null,
  name text not null,
  address text not null,
  lat double precision,
  lng double precision,
  check_in timestamptz not null,
  check_out timestamptz not null,
  confirmation_code text,
  phone text,
  access_codes text,
  wifi_details text,
  cancellation_deadline date,
  notes text
);

-- Places to Visit (POIs)
create table places (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips(id) on delete cascade not null,
  name text not null,
  category text default 'Sights' check (category in ('Food', 'Sights', 'Nature', 'Museum', 'Nightlife', 'Shopping')),
  address text,
  lat double precision,
  lng double precision,
  priority text default 'must_do' check (priority in ('must_do', 'maybe')),
  visited boolean default false,
  assigned_day date,
  opening_hours text,
  url text,
  notes text
);

-- Lists & List Items
create table lists (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  is_template boolean default false,
  created_at timestamptz default now()
);

create table list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references lists(id) on delete cascade not null,
  label text not null,
  checked boolean default false,
  sort_order int default 0
);

-- Custom Phrases
create table custom_phrases (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips(id) on delete cascade not null,
  category text default 'Custom',
  english text not null,
  local_text text not null,
  phonetic text
);
```

*(Enable Row Level Security on all tables so users can only access their own `user_id` rows.)*

---

## 6. Environment Variables Needed

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key
NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=your_google_map_id
```

*Google Cloud Setup Tip:* Enable **Maps JavaScript API** and **Places API (New)**, restrict the key to your Vercel/localhost domains, and set a daily quota cap (e.g., 200 requests/day) to guarantee $0 billing.