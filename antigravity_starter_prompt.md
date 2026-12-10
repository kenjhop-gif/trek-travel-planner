# Antigravity Starter Prompt: Trek

You are building **Trek**, a modern, responsive Personal Travel Planner PWA (desktop + mobile) built with Next.js (App Router, TypeScript), Tailwind CSS, `shadcn/ui`, Lucide icons, Supabase, and Google Maps (`@vis.gl/react-google-maps`).

First, read and follow the complete specification in `PRD.md`, and let's build this in 3 clean phases so every feature is polished and bug-free.

## Design & Aesthetic Direction
- **Editorial travel-magazine aesthetic** inspired by Polarsteps Stories: full-bleed photography headers with subtle dark gradient overlays, generous whitespace, bento-grid summary cards, and crisp typography.
- **Fonts (via `next/font/google`):** `Fraunces` (headings), `Plus Jakarta Sans` (UI/body), `JetBrains Mono` (flight codes, times, confirmation numbers, currency figures with `tabular-nums`).
- **Live 5-Theme Color Scheme Switcher** in the header using CSS variables (persisted in `localStorage`):
  1. **Polarsteps Classic** (Bg `#FAF9F6`, Surface `#FFFFFF`, Text `#1B2A4A`, Accent `#E63946`)
  2. **Alpine Pine** (Bg `#F4F7F5`, Surface `#FFFFFF`, Text `#162E23`, Accent `#2D6A4F`)
  3. **Amalfi Coast** (Bg `#FDFBF7`, Surface `#FFFFFF`, Text `#0D2B45`, Accent `#0077B6`)
  4. **Desert Terracotta** (Bg `#FAF6F0`, Surface `#FFFFFF`, Text `#3D2C2E`, Accent `#C85A32`)
  5. **Midnight Atlas Dark Mode** (Bg `#0F172A`, Surface `#1E293B`, Text `#F8FAFC`, Accent `#38BDF8`)
- **Responsive Layout:**
  - **Desktop:** Compact left sidebar + main content area + persistent right-side live Google Map panel when viewing Stays, Places, or Itinerary.
  - **Mobile:** One-handed bottom tab bar (`Overview`, `Itinerary`, `Map`, `Lists`, `Toolkit`) + slide-up bottom sheets for map pin details and voice input.

## Build Phases (Start with Phase 1 Now)

### Phase 1: Foundation, Theme System, Trips, Flights & Stays
1. Scaffold Next.js + Tailwind + `shadcn/ui` + fonts + the 5-theme switcher.
2. Set up Supabase client, SQL migration file (`trips`, `flights`, `stays`, `places`, `lists`, `list_items`, `custom_phrases` with cascade deletes and RLS), and a clean demo/seed mode if env vars aren't connected yet so I can preview immediately.
3. Build the Trip Dashboard (add, edit, archive, delete trips with countdown badges and cover images).
4. Build the Trip Detail shell with the **Flights** tab (1-tap copy confirmation codes & layover calculations) and **Stays** tab (address copy, access codes, and Google Maps directions deep link).

### Phase 2: Live Google Maps, Places Autocomplete & Itinerary
1. Integrate `@vis.gl/react-google-maps` with Google Places Autocomplete for adding Stays and Places to Visit (auto-filling address, `lat`/`lng`, opening hours, website).
2. Build the unified interactive Google Map with color-coded `AdvancedMarker` pins (Stays vs. Place categories), filter pills (`All`, `Stays`, `Places`, `By Day`), dark map styling when *Midnight Atlas* is active, and pin detail cards with "Get Directions" deep links (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`).
3. Build the chronological Day-by-Day Itinerary tab.

### Phase 3: Weather, Currency, Phrasebook, Voice Lists & PWA
1. Integrate Open-Meteo API for weather (historical climate averages when >10 days out, live forecast when <=10 days out).
2. Build the **Toolkit** tab: Two-way Currency Converter (Frankfurter API + `localStorage` offline cache + quick-glance `5/10/20/50/100` cheat sheet) and Destination Phrasebook (curated phrases by language + custom phrases + Tap-to-Speak via `window.speechSynthesis`).
3. Build the **Lists** tab: Unlimited checkable lists per trip, reusable templates, and a Voice-to-List mic button using the Web Speech Recognition API that smart-splits spoken phrases on commas and `"and"` into individual checklist items.
4. Configure PWA manifest, icons, and offline caching for itineraries, confirmation codes, lists, and cached currency rates.

---

**Start by generating the project plan, folder structure, Supabase SQL migration file, and implementing Phase 1 completely. Wait for my confirmation before moving to Phase 2.**