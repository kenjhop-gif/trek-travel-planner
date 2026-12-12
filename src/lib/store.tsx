"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createSeedData, DEMO_USER_ID } from "./seed-data";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase/client";
import {
  CustomPhrase,
  CustomPhraseInput,
  Flight,
  FlightInput,
  ListItem,
  Place,
  PlaceInput,
  Stay,
  StayInput,
  Trip,
  TripInput,
  TripList,
} from "./types";
import { generateId } from "./utils";

const DEMO_STORAGE_KEY = "trek-demo-store-v1";
const SYNC_CODE_KEY = "trek-sync-code-v1";
const SYNC_UPDATED_AT_KEY = "trek-sync-updated-at-v1";
const PRE_PULL_BACKUP_KEY = "trek-sync-pre-pull-backup-v1";

export type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";
export type SyncMode = "auto" | "push" | "pull";

export interface SyncResult {
  ok: boolean;
  direction?: "pulled" | "pushed" | "up-to-date";
  error?: string;
}

export interface CloudSyncPreview {
  configured: boolean;
  found: boolean;
  updatedAt: number | null;
  tripsCount: number;
  flightsCount: number;
  staysCount: number;
  placesCount: number;
  error?: string;
}

interface StorePayload {
  trips: Trip[];
  flights: Flight[];
  stays: Stay[];
  places: Place[];
  lists: TripList[];
  listItems: ListItem[];
  customPhrases: CustomPhrase[];
}

interface TrekContextValue {
  trips: Trip[];
  flights: Flight[];
  stays: Stay[];
  places: Place[];
  lists: TripList[];
  listItems: ListItem[];
  customPhrases: CustomPhrase[];
  isLoading: boolean;
  isDemoMode: boolean;
  getTripById: (id: string) => Trip | undefined;
  getFlightsForTrip: (tripId: string) => Flight[];
  getStaysForTrip: (tripId: string) => Stay[];
  getPlacesForTrip: (tripId: string) => Place[];
  getListsForTrip: (tripId: string) => TripList[];
  getTemplateLists: () => TripList[];
  getItemsForList: (listId: string) => ListItem[];
  getCustomPhrasesForTrip: (tripId: string) => CustomPhrase[];
  createTrip: (input: TripInput) => Promise<Trip>;
  updateTrip: (id: string, input: Partial<TripInput>) => Promise<void>;
  archiveTrip: (id: string, archived: boolean) => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  createFlight: (input: FlightInput) => Promise<Flight>;
  updateFlight: (id: string, input: Partial<FlightInput>) => Promise<void>;
  deleteFlight: (id: string) => Promise<void>;
  createStay: (input: StayInput) => Promise<Stay>;
  updateStay: (id: string, input: Partial<StayInput>) => Promise<void>;
  deleteStay: (id: string) => Promise<void>;
  createPlace: (input: PlaceInput) => Promise<Place>;
  updatePlace: (id: string, input: Partial<PlaceInput>) => Promise<void>;
  togglePlaceVisited: (id: string) => Promise<void>;
  deletePlace: (id: string) => Promise<void>;
  createList: (title: string, tripId: string) => Promise<TripList>;
  renameList: (listId: string, title: string) => Promise<void>;
  deleteList: (listId: string) => Promise<void>;
  saveListAsTemplate: (listId: string) => Promise<TripList | null>;
  importTemplateToTrip: (templateId: string, tripId: string) => Promise<TripList | null>;
  addListItem: (listId: string, label: string) => Promise<ListItem>;
  addListItemsBatch: (listId: string, labels: string[]) => Promise<ListItem[]>;
  toggleListItem: (itemId: string) => Promise<void>;
  deleteListItem: (itemId: string) => Promise<void>;
  createCustomPhrase: (input: CustomPhraseInput) => Promise<CustomPhrase>;
  deleteCustomPhrase: (id: string) => Promise<void>;
  exportDataJson: () => string;
  importDataJson: (jsonText: string) => {
    tripsCount: number;
    flightsCount: number;
    staysCount: number;
    placesCount: number;
  };
  resetDemoData: () => void;
  syncConfigured: boolean;
  syncCode: string | null;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  hasPrePullBackup: boolean;
  peekCloudSync: (code: string) => Promise<CloudSyncPreview>;
  restorePrePullBackup: () => { ok: boolean; tripsCount?: number };
  enableCloudSync: (code: string, mode?: SyncMode) => Promise<SyncResult>;
  disableCloudSync: () => void;
  syncNow: (mode?: SyncMode) => Promise<SyncResult>;
}

const TrekContext = createContext<TrekContextValue | null>(null);

function loadDemoStore(): StorePayload {
  if (typeof window === "undefined") {
    return createSeedData();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StorePayload>;
      if (Array.isArray(parsed.trips) && Array.isArray(parsed.flights) && Array.isArray(parsed.stays)) {
        const seeded = createSeedData();
        const needsUpgrade =
          !Array.isArray(parsed.places) ||
          !Array.isArray(parsed.lists) ||
          !Array.isArray(parsed.listItems) ||
          !Array.isArray(parsed.customPhrases);

        const baseLists = Array.isArray(parsed.lists) ? parsed.lists : seeded.lists;
        const baseItems = Array.isArray(parsed.listItems) ? parsed.listItems : seeded.listItems;

        // Merge any new built-in reusable templates (tpl-*) without overwriting user data
        const existingListIds = new Set(baseLists.map((l) => l.id));
        const missingTemplates = seeded.lists.filter(
          (l) => l.is_template && !existingListIds.has(l.id)
        );
        const missingTemplateIds = new Set(missingTemplates.map((t) => t.id));
        const missingTemplateItems = seeded.listItems.filter((it) =>
          missingTemplateIds.has(it.list_id)
        );

        const normalized: StorePayload = {
          trips: parsed.trips,
          flights: parsed.flights,
          stays: parsed.stays,
          places: Array.isArray(parsed.places) ? parsed.places : seeded.places,
          lists: [...baseLists, ...missingTemplates],
          listItems: [...baseItems, ...missingTemplateItems],
          customPhrases: Array.isArray(parsed.customPhrases)
            ? parsed.customPhrases
            : seeded.customPhrases,
        };
        if (needsUpgrade || missingTemplates.length > 0) {
          window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(normalized));
        }
        return normalized;
      }
    }
  } catch {
    // ignore malformed localStorage
  }
  const seeded = createSeedData();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore storage quota errors
  }
  return seeded;
}

function saveDemoStore(payload: StorePayload) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeStorePayload(raw: unknown): StorePayload | null {
  if (!raw || typeof raw !== "object") return null;
  const parsed = raw as Partial<StorePayload>;
  if (
    !Array.isArray(parsed.trips) ||
    !Array.isArray(parsed.flights) ||
    !Array.isArray(parsed.stays)
  ) {
    return null;
  }
  return {
    trips: parsed.trips,
    flights: parsed.flights,
    stays: parsed.stays,
    places: Array.isArray(parsed.places) ? parsed.places : [],
    lists: Array.isArray(parsed.lists) ? parsed.lists : [],
    listItems: Array.isArray(parsed.listItems) ? parsed.listItems : [],
    customPhrases: Array.isArray(parsed.customPhrases) ? parsed.customPhrases : [],
  };
}

function readLocalUpdatedAt(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(SYNC_UPDATED_AT_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLocalUpdatedAt(ts: number) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SYNC_UPDATED_AT_KEY, String(ts));
  } catch {
    // ignore storage quota errors
  }
}

export function TrekProvider({ children }: { children: React.ReactNode }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [lists, setLists] = useState<TripList[]>([]);
  const [listItems, setListItems] = useState<ListItem[]>([]);
  const [customPhrases, setCustomPhrases] = useState<CustomPhrase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);
  const [syncConfigured, setSyncConfigured] = useState(false);
  const [syncCode, setSyncCode] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [hasPrePullBackup, setHasPrePullBackup] = useState(false);

  const syncCodeRef = useRef<string | null>(null);
  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCheckRef = useRef<number>(0);
  const localUpdatedAtRef = useRef<number>(0);

  const snapshotRef = useRef<StorePayload>({
    trips: [],
    flights: [],
    stays: [],
    places: [],
    lists: [],
    listItems: [],
    customPhrases: [],
  });

  snapshotRef.current = {
    trips,
    flights,
    stays,
    places,
    lists,
    listItems,
    customPhrases,
  };

  const applyStorePayload = useCallback(
    (
      payload: StorePayload,
      updatedAt: number,
      options?: { saveBackup?: boolean }
    ) => {
      if (
        options?.saveBackup &&
        typeof window !== "undefined" &&
        snapshotRef.current.trips.length > 0
      ) {
        try {
          window.localStorage.setItem(
            PRE_PULL_BACKUP_KEY,
            JSON.stringify(snapshotRef.current)
          );
          setHasPrePullBackup(true);
        } catch {
          // ignore storage quota errors
        }
      }
      setTrips(payload.trips);
      setFlights(payload.flights);
      setStays(payload.stays);
      setPlaces(payload.places);
      setLists(payload.lists);
      setListItems(payload.listItems);
      setCustomPhrases(payload.customPhrases);
      snapshotRef.current = payload;
      saveDemoStore(payload);
      localUpdatedAtRef.current = updatedAt;
      writeLocalUpdatedAt(updatedAt);
    },
    []
  );

  const pushPayloadToCloud = useCallback(
    async (
      code: string,
      payload: StorePayload,
      updatedAt: number
    ): Promise<SyncResult> => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return { ok: false, error: "Device is offline." };
      }

      setSyncStatus("syncing");
      try {
        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ code, updatedAt, data: payload }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          updatedAt?: number;
          error?: string;
        };

        if (res.status === 503) {
          setSyncConfigured(false);
          setSyncStatus("error");
          return {
            ok: false,
            error: json.error || "Cloud storage is not connected on Vercel yet.",
          };
        }

        if (!res.ok || !json.ok) {
          setSyncStatus("error");
          return { ok: false, error: json.error || "Failed to push to cloud." };
        }

        const syncedAt = Date.now();
        localUpdatedAtRef.current = json.updatedAt ?? updatedAt;
        writeLocalUpdatedAt(localUpdatedAtRef.current);
        setSyncConfigured(true);
        setSyncStatus("synced");
        setLastSyncedAt(syncedAt);
        return { ok: true, direction: "pushed" };
      } catch (err) {
        const offline = typeof navigator !== "undefined" && !navigator.onLine;
        setSyncStatus(offline ? "offline" : "error");
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Network error while syncing.",
        };
      }
    },
    []
  );

  const scheduleCloudPush = useCallback(
    (payload: StorePayload, updatedAt: number) => {
      const activeCode = syncCodeRef.current;
      if (!activeCode) return;

      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
      }

      pushTimerRef.current = setTimeout(() => {
        pushTimerRef.current = null;
        if (syncCodeRef.current) {
          void pushPayloadToCloud(syncCodeRef.current, payload, updatedAt);
        }
      }, 800);
    },
    [pushPayloadToCloud]
  );

  const runSync = useCallback(
    async (code: string, mode: SyncMode = "auto"): Promise<SyncResult> => {
      const trimmed = code.trim();
      if (trimmed.length < 4) {
        return { ok: false, error: "Sync code must be at least 4 characters." };
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return { ok: false, error: "Device is offline." };
      }

      setSyncStatus("syncing");
      try {
        const res = await fetch("/api/sync", {
          method: "GET",
          headers: { "x-trek-sync-code": trimmed },
          cache: "no-store",
        });

        const json = (await res.json()) as {
          configured?: boolean;
          found?: boolean;
          updatedAt?: number | null;
          data?: unknown;
          error?: string;
        };

        const configured = Boolean(json.configured);
        setSyncConfigured(configured);

        if (!configured) {
          setSyncStatus("idle");
          return {
            ok: false,
            error: "Cloud storage is not connected on Vercel yet.",
          };
        }

        if (!res.ok) {
          setSyncStatus("error");
          return { ok: false, error: json.error || "Sync check failed." };
        }

        if (mode === "push") {
          const now = Date.now();
          return await pushPayloadToCloud(trimmed, snapshotRef.current, now);
        }

        const remoteUpdatedAt =
          typeof json.updatedAt === "number" ? json.updatedAt : 0;
        const remotePayload = json.found ? normalizeStorePayload(json.data) : null;

        if (mode === "pull") {
          if (remotePayload) {
            const ts = remoteUpdatedAt || Date.now();
            applyStorePayload(remotePayload, ts, { saveBackup: true });
            setSyncStatus("synced");
            setLastSyncedAt(Date.now());
            return { ok: true, direction: "pulled" };
          }
          setSyncStatus("idle");
          return {
            ok: false,
            error: "No cloud backup found for that sync code yet.",
          };
        }

        // mode === "auto"
        if (remotePayload && remoteUpdatedAt > localUpdatedAtRef.current) {
          applyStorePayload(remotePayload, remoteUpdatedAt, { saveBackup: true });
          setSyncStatus("synced");
          setLastSyncedAt(Date.now());
          return { ok: true, direction: "pulled" };
        }

        if (!remotePayload || localUpdatedAtRef.current > remoteUpdatedAt) {
          const ts = localUpdatedAtRef.current || Date.now();
          return await pushPayloadToCloud(trimmed, snapshotRef.current, ts);
        }

        setSyncStatus("synced");
        setLastSyncedAt(Date.now());
        return { ok: true, direction: "up-to-date" };
      } catch (err) {
        const offline = typeof navigator !== "undefined" && !navigator.onLine;
        setSyncStatus(offline ? "offline" : "error");
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Network error while syncing.",
        };
      }
    },
    [applyStorePayload, pushPayloadToCloud]
  );

  const peekCloudSync = useCallback(
    async (code: string): Promise<CloudSyncPreview> => {
      const trimmed = code.trim();
      if (trimmed.length < 4) {
        return {
          configured: syncConfigured,
          found: false,
          updatedAt: null,
          tripsCount: 0,
          flightsCount: 0,
          staysCount: 0,
          placesCount: 0,
          error: "Sync code must be at least 4 characters.",
        };
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return {
          configured: syncConfigured,
          found: false,
          updatedAt: null,
          tripsCount: 0,
          flightsCount: 0,
          staysCount: 0,
          placesCount: 0,
          error: "Device is offline.",
        };
      }

      try {
        const res = await fetch("/api/sync", {
          method: "GET",
          headers: { "x-trek-sync-code": trimmed },
          cache: "no-store",
        });
        const json = (await res.json()) as {
          configured?: boolean;
          found?: boolean;
          updatedAt?: number | null;
          data?: unknown;
          error?: string;
        };

        const configured = Boolean(json.configured);
        setSyncConfigured(configured);

        if (!configured) {
          return {
            configured: false,
            found: false,
            updatedAt: null,
            tripsCount: 0,
            flightsCount: 0,
            staysCount: 0,
            placesCount: 0,
            error: "Cloud storage is not connected on Vercel yet.",
          };
        }

        if (!res.ok) {
          return {
            configured: true,
            found: false,
            updatedAt: null,
            tripsCount: 0,
            flightsCount: 0,
            staysCount: 0,
            placesCount: 0,
            error: json.error || "Unable to inspect cloud backup.",
          };
        }

        const remotePayload = json.found ? normalizeStorePayload(json.data) : null;
        if (!remotePayload) {
          return {
            configured: true,
            found: false,
            updatedAt: null,
            tripsCount: 0,
            flightsCount: 0,
            staysCount: 0,
            placesCount: 0,
          };
        }

        return {
          configured: true,
          found: true,
          updatedAt: typeof json.updatedAt === "number" ? json.updatedAt : null,
          tripsCount: remotePayload.trips.length,
          flightsCount: remotePayload.flights.length,
          staysCount: remotePayload.stays.length,
          placesCount: remotePayload.places.length,
        };
      } catch (err) {
        return {
          configured: syncConfigured,
          found: false,
          updatedAt: null,
          tripsCount: 0,
          flightsCount: 0,
          staysCount: 0,
          placesCount: 0,
          error: err instanceof Error ? err.message : "Network error while checking cloud.",
        };
      }
    },
    [syncConfigured]
  );

  const restorePrePullBackup = useCallback((): {
    ok: boolean;
    tripsCount?: number;
  } => {
    if (typeof window === "undefined") return { ok: false };
    try {
      const raw = window.localStorage.getItem(PRE_PULL_BACKUP_KEY);
      if (!raw) {
        setHasPrePullBackup(false);
        return { ok: false };
      }
      const parsed = normalizeStorePayload(JSON.parse(raw));
      if (!parsed) {
        return { ok: false };
      }
      const now = Date.now();
      applyStorePayload(parsed, now, { saveBackup: false });
      window.localStorage.removeItem(PRE_PULL_BACKUP_KEY);
      setHasPrePullBackup(false);
      scheduleCloudPush(parsed, now);
      return { ok: true, tripsCount: parsed.trips.length };
    } catch {
      return { ok: false };
    }
  }, [applyStorePayload, scheduleCloudPush]);

  const enableCloudSync = useCallback(
    async (code: string, mode: SyncMode = "auto"): Promise<SyncResult> => {
      const normalized = code.trim();
      if (normalized.length < 4) {
        return { ok: false, error: "Sync code must be at least 4 characters." };
      }

      syncCodeRef.current = normalized;
      setSyncCode(normalized);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(SYNC_CODE_KEY, normalized);
        } catch {
          // ignore storage quota errors
        }
      }

      return await runSync(normalized, mode);
    },
    [runSync]
  );

  const disableCloudSync = useCallback(() => {
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
    syncCodeRef.current = null;
    setSyncCode(null);
    setSyncStatus("idle");
    setLastSyncedAt(null);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(SYNC_CODE_KEY);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const syncNow = useCallback(
    async (mode: SyncMode = "auto"): Promise<SyncResult> => {
      if (!syncCodeRef.current) {
        try {
          const res = await fetch("/api/sync", { cache: "no-store" });
          const json = (await res.json()) as { configured?: boolean };
          setSyncConfigured(Boolean(json.configured));
          return {
            ok: false,
            error: json.configured
              ? "Enter a Sync Code first."
              : "Cloud storage is not connected on Vercel yet.",
          };
        } catch {
          return { ok: false, error: "Unable to check cloud sync status." };
        }
      }
      return await runSync(syncCodeRef.current, mode);
    },
    [runSync]
  );

  useEffect(() => {
    let active = true;

    async function hydrate() {
      localUpdatedAtRef.current = readLocalUpdatedAt();
      if (typeof window !== "undefined") {
        try {
          setHasPrePullBackup(Boolean(window.localStorage.getItem(PRE_PULL_BACKUP_KEY)));
        } catch {
          setHasPrePullBackup(false);
        }
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (session?.user) {
            const [tripsRes, flightsRes, staysRes, placesRes, listsRes, itemsRes, phrasesRes] =
              await Promise.all([
                supabase.from("trips").select("*").order("start_date", { ascending: true }),
                supabase.from("flights").select("*").order("departure_time", { ascending: true }),
                supabase.from("stays").select("*").order("check_in", { ascending: true }),
                supabase.from("places").select("*").order("name", { ascending: true }),
                supabase.from("lists").select("*").order("created_at", { ascending: true }),
                supabase.from("list_items").select("*").order("sort_order", { ascending: true }),
                supabase.from("custom_phrases").select("*"),
              ]);

            if (
              !tripsRes.error &&
              !flightsRes.error &&
              !staysRes.error &&
              !placesRes.error &&
              !listsRes.error &&
              !itemsRes.error &&
              !phrasesRes.error &&
              active
            ) {
              setTrips((tripsRes.data ?? []) as Trip[]);
              setFlights((flightsRes.data ?? []) as Flight[]);
              setStays((staysRes.data ?? []) as Stay[]);
              setPlaces((placesRes.data ?? []) as Place[]);
              setLists((listsRes.data ?? []) as TripList[]);
              setListItems((itemsRes.data ?? []) as ListItem[]);
              setCustomPhrases((phrasesRes.data ?? []) as CustomPhrase[]);
              setIsDemoMode(false);
              setIsLoading(false);
              return;
            }
          }
        } catch {
          // Fall back cleanly to Demo Mode
        }
      }

      if (active) {
        const demo = loadDemoStore();
        setTrips(demo.trips);
        setFlights(demo.flights);
        setStays(demo.stays);
        setPlaces(demo.places);
        setLists(demo.lists);
        setListItems(demo.listItems);
        setCustomPhrases(demo.customPhrases);
        snapshotRef.current = demo;
        setIsDemoMode(true);
        setIsLoading(false);

        let savedCode: string | null = null;
        try {
          savedCode = window.localStorage.getItem(SYNC_CODE_KEY);
        } catch {
          savedCode = null;
        }

        if (savedCode && savedCode.trim().length >= 4) {
          const cleanCode = savedCode.trim();
          syncCodeRef.current = cleanCode;
          setSyncCode(cleanCode);
          lastCheckRef.current = Date.now();
          void runSync(cleanCode, "auto");
        } else {
          fetch("/api/sync", { cache: "no-store" })
            .then((r) => r.json())
            .then((j: { configured?: boolean }) => {
              if (active) setSyncConfigured(Boolean(j.configured));
            })
            .catch(() => {
              // ignore when offline
            });
        }
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [runSync]);

  useEffect(() => {
    const maybeSync = () => {
      if (!syncCodeRef.current) return;
      const now = Date.now();
      if (now - lastCheckRef.current <= 4000) return;
      lastCheckRef.current = now;
      void runSync(syncCodeRef.current, "auto");
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        maybeSync();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_STORAGE_KEY && e.newValue) {
        try {
          const parsed = normalizeStorePayload(JSON.parse(e.newValue));
          if (parsed) {
            setTrips(parsed.trips);
            setFlights(parsed.flights);
            setStays(parsed.stays);
            setPlaces(parsed.places);
            setLists(parsed.lists);
            setListItems(parsed.listItems);
            setCustomPhrases(parsed.customPhrases);
            snapshotRef.current = parsed;
            localUpdatedAtRef.current = readLocalUpdatedAt();
          }
        } catch {
          // ignore malformed storage event
        }
      }
    };

    window.addEventListener("focus", maybeSync);
    window.addEventListener("online", maybeSync);
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", maybeSync);
      window.removeEventListener("online", maybeSync);
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
      }
    };
  }, [runSync]);

  const persistPatch = useCallback(
    (patch: Partial<StorePayload>) => {
      const next: StorePayload = {
        ...snapshotRef.current,
        ...patch,
      };
      const now = Date.now();
      snapshotRef.current = next;
      saveDemoStore(next);
      localUpdatedAtRef.current = now;
      writeLocalUpdatedAt(now);
      scheduleCloudPush(next, now);
    },
    [scheduleCloudPush]
  );

  const getTripById = useCallback(
    (id: string) => trips.find((t) => t.id === id),
    [trips]
  );

  const getFlightsForTrip = useCallback(
    (tripId: string) =>
      flights
        .filter((f) => f.trip_id === tripId)
        .sort(
          (a, b) =>
            new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime()
        ),
    [flights]
  );

  const getStaysForTrip = useCallback(
    (tripId: string) =>
      stays
        .filter((s) => s.trip_id === tripId)
        .sort((a, b) => new Date(a.check_in).getTime() - new Date(b.check_in).getTime()),
    [stays]
  );

  const getPlacesForTrip = useCallback(
    (tripId: string) => places.filter((p) => p.trip_id === tripId),
    [places]
  );

  const getListsForTrip = useCallback(
    (tripId: string) => lists.filter((l) => l.trip_id === tripId && !l.is_template),
    [lists]
  );

  const getTemplateLists = useCallback(
    () => lists.filter((l) => l.is_template),
    [lists]
  );

  const getItemsForList = useCallback(
    (listId: string) =>
      listItems
        .filter((item) => item.list_id === listId)
        .sort((a, b) => a.sort_order - b.sort_order),
    [listItems]
  );

  const getCustomPhrasesForTrip = useCallback(
    (tripId: string) => customPhrases.filter((p) => p.trip_id === tripId),
    [customPhrases]
  );

  const createTrip = useCallback(
    async (input: TripInput): Promise<Trip> => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from("trips")
            .insert({
              ...input,
              user_id: user.id,
              status: input.status ?? "upcoming",
            })
            .select()
            .single();
          if (!error && data) {
            const created = data as Trip;
            setTrips((prev) => [...prev, created]);
            return created;
          }
        }
      }

      const created: Trip = {
        id: generateId("trip"),
        user_id: DEMO_USER_ID,
        title: input.title,
        destination: input.destination,
        center_lat: input.center_lat ?? null,
        center_lng: input.center_lng ?? null,
        start_date: input.start_date,
        end_date: input.end_date,
        cover_image: input.cover_image ?? null,
        home_currency: input.home_currency || "CAD",
        local_currency: input.local_currency || "EUR",
        local_language: input.local_language || "en-US",
        timezone: input.timezone || "UTC",
        status: input.status ?? "upcoming",
        notes: input.notes ?? null,
        created_at: new Date().toISOString(),
      };
      const nextTrips = [created, ...snapshotRef.current.trips];
      setTrips(nextTrips);
      if (isDemoMode) persistPatch({ trips: nextTrips });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const updateTrip = useCallback(
    async (id: string, input: Partial<TripInput>) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("trips").update(input).eq("id", id);
      }
      const nextTrips = snapshotRef.current.trips.map((t) =>
        t.id === id ? { ...t, ...input } : t
      );
      setTrips(nextTrips);
      if (isDemoMode) persistPatch({ trips: nextTrips });
    },
    [isDemoMode, persistPatch]
  );

  const archiveTrip = useCallback(
    async (id: string, archived: boolean) => {
      await updateTrip(id, { status: archived ? "archived" : "upcoming" });
    },
    [updateTrip]
  );

  const deleteTrip = useCallback(
    async (id: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("trips").delete().eq("id", id);
      }
      const removedListIds = new Set(
        snapshotRef.current.lists.filter((l) => l.trip_id === id).map((l) => l.id)
      );
      const nextTrips = snapshotRef.current.trips.filter((t) => t.id !== id);
      const nextFlights = snapshotRef.current.flights.filter((f) => f.trip_id !== id);
      const nextStays = snapshotRef.current.stays.filter((s) => s.trip_id !== id);
      const nextPlaces = snapshotRef.current.places.filter((p) => p.trip_id !== id);
      const nextLists = snapshotRef.current.lists.filter((l) => l.trip_id !== id);
      const nextListItems = snapshotRef.current.listItems.filter(
        (li) => !removedListIds.has(li.list_id)
      );
      const nextCustomPhrases = snapshotRef.current.customPhrases.filter(
        (cp) => cp.trip_id !== id
      );
      setTrips(nextTrips);
      setFlights(nextFlights);
      setStays(nextStays);
      setPlaces(nextPlaces);
      setLists(nextLists);
      setListItems(nextListItems);
      setCustomPhrases(nextCustomPhrases);
      if (isDemoMode) {
        persistPatch({
          trips: nextTrips,
          flights: nextFlights,
          stays: nextStays,
          places: nextPlaces,
          lists: nextLists,
          listItems: nextListItems,
          customPhrases: nextCustomPhrases,
        });
      }
    },
    [isDemoMode, persistPatch]
  );

  const createFlight = useCallback(
    async (input: FlightInput): Promise<Flight> => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const { data, error } = await supabase
          .from("flights")
          .insert(input)
          .select()
          .single();
        if (!error && data) {
          const created = data as Flight;
          setFlights((prev) => [...prev, created]);
          return created;
        }
      }

      const created: Flight = {
        id: generateId("flt"),
        trip_id: input.trip_id,
        type: input.type,
        airline: input.airline ?? null,
        flight_number: input.flight_number ?? null,
        departure_airport: input.departure_airport.toUpperCase(),
        arrival_airport: input.arrival_airport.toUpperCase(),
        departure_time: input.departure_time,
        arrival_time: input.arrival_time,
        departure_timezone: input.departure_timezone ?? null,
        arrival_timezone: input.arrival_timezone ?? null,
        terminal: input.terminal ?? null,
        gate: input.gate ?? null,
        seat: input.seat ?? null,
        confirmation_code: input.confirmation_code ?? null,
        notes: input.notes ?? null,
      };
      const nextFlights = [...snapshotRef.current.flights, created];
      setFlights(nextFlights);
      if (isDemoMode) persistPatch({ flights: nextFlights });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const updateFlight = useCallback(
    async (id: string, input: Partial<FlightInput>) => {
      const normalized = {
        ...input,
        ...(input.departure_airport
          ? { departure_airport: input.departure_airport.toUpperCase() }
          : {}),
        ...(input.arrival_airport
          ? { arrival_airport: input.arrival_airport.toUpperCase() }
          : {}),
      };
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("flights").update(normalized).eq("id", id);
      }
      const nextFlights = snapshotRef.current.flights.map((f) =>
        f.id === id ? { ...f, ...normalized } : f
      );
      setFlights(nextFlights);
      if (isDemoMode) persistPatch({ flights: nextFlights });
    },
    [isDemoMode, persistPatch]
  );

  const deleteFlight = useCallback(
    async (id: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("flights").delete().eq("id", id);
      }
      const nextFlights = snapshotRef.current.flights.filter((f) => f.id !== id);
      setFlights(nextFlights);
      if (isDemoMode) persistPatch({ flights: nextFlights });
    },
    [isDemoMode, persistPatch]
  );

  const createStay = useCallback(
    async (input: StayInput): Promise<Stay> => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const { data, error } = await supabase
          .from("stays")
          .insert(input)
          .select()
          .single();
        if (!error && data) {
          const created = data as Stay;
          setStays((prev) => [...prev, created]);
          return created;
        }
      }

      const created: Stay = {
        id: generateId("stay"),
        trip_id: input.trip_id,
        name: input.name,
        address: input.address,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        check_in: input.check_in,
        check_out: input.check_out,
        confirmation_code: input.confirmation_code ?? null,
        phone: input.phone ?? null,
        access_codes: input.access_codes ?? null,
        wifi_details: input.wifi_details ?? null,
        cancellation_deadline: input.cancellation_deadline ?? null,
        notes: input.notes ?? null,
      };
      const nextStays = [...snapshotRef.current.stays, created];
      setStays(nextStays);
      if (isDemoMode) persistPatch({ stays: nextStays });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const updateStay = useCallback(
    async (id: string, input: Partial<StayInput>) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("stays").update(input).eq("id", id);
      }
      const nextStays = snapshotRef.current.stays.map((s) =>
        s.id === id ? { ...s, ...input } : s
      );
      setStays(nextStays);
      if (isDemoMode) persistPatch({ stays: nextStays });
    },
    [isDemoMode, persistPatch]
  );

  const deleteStay = useCallback(
    async (id: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("stays").delete().eq("id", id);
      }
      const nextStays = snapshotRef.current.stays.filter((s) => s.id !== id);
      setStays(nextStays);
      if (isDemoMode) persistPatch({ stays: nextStays });
    },
    [isDemoMode, persistPatch]
  );

  const createPlace = useCallback(
    async (input: PlaceInput): Promise<Place> => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const { data, error } = await supabase
          .from("places")
          .insert({
            ...input,
            priority: input.priority ?? "must_do",
            visited: input.visited ?? false,
          })
          .select()
          .single();
        if (!error && data) {
          const created = data as Place;
          setPlaces((prev) => [...prev, created]);
          return created;
        }
      }

      const created: Place = {
        id: generateId("plc"),
        trip_id: input.trip_id,
        name: input.name,
        category: input.category,
        address: input.address ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        priority: input.priority ?? "must_do",
        visited: input.visited ?? false,
        assigned_day: input.assigned_day ?? null,
        opening_hours: input.opening_hours ?? null,
        url: input.url ?? null,
        notes: input.notes ?? null,
      };
      const nextPlaces = [...snapshotRef.current.places, created];
      setPlaces(nextPlaces);
      if (isDemoMode) persistPatch({ places: nextPlaces });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const updatePlace = useCallback(
    async (id: string, input: Partial<PlaceInput>) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("places").update(input).eq("id", id);
      }
      const nextPlaces = snapshotRef.current.places.map((p) =>
        p.id === id ? { ...p, ...input } : p
      );
      setPlaces(nextPlaces);
      if (isDemoMode) persistPatch({ places: nextPlaces });
    },
    [isDemoMode, persistPatch]
  );

  const togglePlaceVisited = useCallback(
    async (id: string) => {
      const current = snapshotRef.current.places.find((p) => p.id === id);
      if (!current) return;
      await updatePlace(id, { visited: !current.visited });
    },
    [updatePlace]
  );

  const deletePlace = useCallback(
    async (id: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("places").delete().eq("id", id);
      }
      const nextPlaces = snapshotRef.current.places.filter((p) => p.id !== id);
      setPlaces(nextPlaces);
      if (isDemoMode) persistPatch({ places: nextPlaces });
    },
    [isDemoMode, persistPatch]
  );

  const createList = useCallback(
    async (title: string, tripId: string): Promise<TripList> => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from("lists")
            .insert({
              trip_id: tripId,
              user_id: user.id,
              title,
              is_template: false,
            })
            .select()
            .single();
          if (!error && data) {
            const created = data as TripList;
            setLists((prev) => [...prev, created]);
            return created;
          }
        }
      }

      const created: TripList = {
        id: generateId("lst"),
        trip_id: tripId,
        user_id: DEMO_USER_ID,
        title,
        is_template: false,
        created_at: new Date().toISOString(),
      };
      const nextLists = [...snapshotRef.current.lists, created];
      setLists(nextLists);
      if (isDemoMode) persistPatch({ lists: nextLists });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const renameList = useCallback(
    async (listId: string, title: string) => {
      const cleaned = title.trim();
      if (!cleaned) return;
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("lists").update({ title: cleaned }).eq("id", listId);
      }
      const nextLists = snapshotRef.current.lists.map((l) =>
        l.id === listId ? { ...l, title: cleaned } : l
      );
      setLists(nextLists);
      if (isDemoMode) persistPatch({ lists: nextLists });
    },
    [isDemoMode, persistPatch]
  );

  const deleteList = useCallback(
    async (listId: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("lists").delete().eq("id", listId);
      }
      const nextLists = snapshotRef.current.lists.filter((l) => l.id !== listId);
      const nextListItems = snapshotRef.current.listItems.filter((li) => li.list_id !== listId);
      setLists(nextLists);
      setListItems(nextListItems);
      if (isDemoMode) persistPatch({ lists: nextLists, listItems: nextListItems });
    },
    [isDemoMode, persistPatch]
  );

  const addListItemsBatch = useCallback(
    async (listId: string, labels: string[]): Promise<ListItem[]> => {
      const cleaned = labels.map((l) => l.trim()).filter(Boolean);
      if (cleaned.length === 0) return [];

      const existing = snapshotRef.current.listItems.filter((i) => i.list_id === listId);
      const startOrder = existing.reduce((max, i) => Math.max(max, i.sort_order), 0) + 1;

      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const rows = cleaned.map((label, idx) => ({
          list_id: listId,
          label,
          checked: false,
          sort_order: startOrder + idx,
        }));
        const { data, error } = await supabase.from("list_items").insert(rows).select();
        if (!error && data) {
          const created = data as ListItem[];
          setListItems((prev) => [...prev, ...created]);
          return created;
        }
      }

      const created: ListItem[] = cleaned.map((label, idx) => ({
        id: generateId("li"),
        list_id: listId,
        label,
        checked: false,
        sort_order: startOrder + idx,
      }));
      const nextListItems = [...snapshotRef.current.listItems, ...created];
      setListItems(nextListItems);
      if (isDemoMode) persistPatch({ listItems: nextListItems });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const addListItem = useCallback(
    async (listId: string, label: string): Promise<ListItem> => {
      const [item] = await addListItemsBatch(listId, [label]);
      return item;
    },
    [addListItemsBatch]
  );

  const toggleListItem = useCallback(
    async (itemId: string) => {
      const current = snapshotRef.current.listItems.find((i) => i.id === itemId);
      if (!current) return;
      const nextChecked = !current.checked;

      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("list_items").update({ checked: nextChecked }).eq("id", itemId);
      }
      const nextListItems = snapshotRef.current.listItems.map((i) =>
        i.id === itemId ? { ...i, checked: nextChecked } : i
      );
      setListItems(nextListItems);
      if (isDemoMode) persistPatch({ listItems: nextListItems });
    },
    [isDemoMode, persistPatch]
  );

  const deleteListItem = useCallback(
    async (itemId: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("list_items").delete().eq("id", itemId);
      }
      const nextListItems = snapshotRef.current.listItems.filter((i) => i.id !== itemId);
      setListItems(nextListItems);
      if (isDemoMode) persistPatch({ listItems: nextListItems });
    },
    [isDemoMode, persistPatch]
  );

  const saveListAsTemplate = useCallback(
    async (listId: string): Promise<TripList | null> => {
      const sourceList = snapshotRef.current.lists.find((l) => l.id === listId);
      if (!sourceList) return null;
      const sourceItems = snapshotRef.current.listItems
        .filter((i) => i.list_id === listId)
        .sort((a, b) => a.sort_order - b.sort_order);

      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: tplData, error: tplErr } = await supabase
            .from("lists")
            .insert({
              trip_id: null,
              user_id: user.id,
              title: sourceList.title,
              is_template: true,
            })
            .select()
            .single();
          if (!tplErr && tplData) {
            const tpl = tplData as TripList;
            setLists((prev) => [...prev, tpl]);
            if (sourceItems.length > 0) {
              const { data: itemRows } = await supabase
                .from("list_items")
                .insert(
                  sourceItems.map((it, idx) => ({
                    list_id: tpl.id,
                    label: it.label,
                    checked: false,
                    sort_order: idx + 1,
                  }))
                )
                .select();
              if (itemRows) {
                setListItems((prev) => [...prev, ...(itemRows as ListItem[])]);
              }
            }
            return tpl;
          }
        }
      }

      const tpl: TripList = {
        id: generateId("tpl"),
        trip_id: null,
        user_id: DEMO_USER_ID,
        title: sourceList.title,
        is_template: true,
        created_at: new Date().toISOString(),
      };
      const clonedItems: ListItem[] = sourceItems.map((it, idx) => ({
        id: generateId("li"),
        list_id: tpl.id,
        label: it.label,
        checked: false,
        sort_order: idx + 1,
      }));
      const nextLists = [...snapshotRef.current.lists, tpl];
      const nextListItems = [...snapshotRef.current.listItems, ...clonedItems];
      setLists(nextLists);
      setListItems(nextListItems);
      if (isDemoMode) persistPatch({ lists: nextLists, listItems: nextListItems });
      return tpl;
    },
    [isDemoMode, persistPatch]
  );

  const importTemplateToTrip = useCallback(
    async (templateId: string, tripId: string): Promise<TripList | null> => {
      const template = snapshotRef.current.lists.find((l) => l.id === templateId);
      if (!template) return null;
      const tplItems = snapshotRef.current.listItems
        .filter((i) => i.list_id === templateId)
        .sort((a, b) => a.sort_order - b.sort_order);

      const newList = await createList(template.title, tripId);
      if (tplItems.length > 0) {
        await addListItemsBatch(
          newList.id,
          tplItems.map((i) => i.label)
        );
      }
      return newList;
    },
    [addListItemsBatch, createList]
  );

  const createCustomPhrase = useCallback(
    async (input: CustomPhraseInput): Promise<CustomPhrase> => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        const { data, error } = await supabase
          .from("custom_phrases")
          .insert({
            trip_id: input.trip_id,
            category: input.category || "Custom",
            english: input.english,
            local_text: input.local_text,
            phonetic: input.phonetic ?? null,
          })
          .select()
          .single();
        if (!error && data) {
          const created = data as CustomPhrase;
          setCustomPhrases((prev) => [...prev, created]);
          return created;
        }
      }

      const created: CustomPhrase = {
        id: generateId("cp"),
        trip_id: input.trip_id,
        category: input.category || "Custom",
        english: input.english,
        local_text: input.local_text,
        phonetic: input.phonetic ?? null,
      };
      const nextPhrases = [...snapshotRef.current.customPhrases, created];
      setCustomPhrases(nextPhrases);
      if (isDemoMode) persistPatch({ customPhrases: nextPhrases });
      return created;
    },
    [isDemoMode, persistPatch]
  );

  const deleteCustomPhrase = useCallback(
    async (id: string) => {
      const supabase = !isDemoMode ? getSupabaseClient() : null;
      if (supabase) {
        await supabase.from("custom_phrases").delete().eq("id", id);
      }
      const nextPhrases = snapshotRef.current.customPhrases.filter((p) => p.id !== id);
      setCustomPhrases(nextPhrases);
      if (isDemoMode) persistPatch({ customPhrases: nextPhrases });
    },
    [isDemoMode, persistPatch]
  );

  const exportDataJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        ...snapshotRef.current,
      },
      null,
      2
    );
  }, []);

  const importDataJson = useCallback((jsonText: string) => {
    const parsed = JSON.parse(jsonText) as Partial<StorePayload>;
    if (
      !parsed ||
      !Array.isArray(parsed.trips) ||
      !Array.isArray(parsed.flights) ||
      !Array.isArray(parsed.stays)
    ) {
      throw new Error("Invalid Trek backup file: missing trips, flights, or stays.");
    }

    const nextPayload: StorePayload = {
      trips: parsed.trips,
      flights: parsed.flights,
      stays: parsed.stays,
      places: Array.isArray(parsed.places) ? parsed.places : [],
      lists: Array.isArray(parsed.lists) ? parsed.lists : [],
      listItems: Array.isArray(parsed.listItems) ? parsed.listItems : [],
      customPhrases: Array.isArray(parsed.customPhrases) ? parsed.customPhrases : [],
    };

    const now = Date.now();
    applyStorePayload(nextPayload, now);
    scheduleCloudPush(nextPayload, now);

    return {
      tripsCount: nextPayload.trips.length,
      flightsCount: nextPayload.flights.length,
      staysCount: nextPayload.stays.length,
      placesCount: nextPayload.places.length,
    };
  }, [applyStorePayload, scheduleCloudPush]);

  const resetDemoData = useCallback(() => {
    const seeded = createSeedData();
    const now = Date.now();
    applyStorePayload(seeded, now);
    scheduleCloudPush(seeded, now);
  }, [applyStorePayload, scheduleCloudPush]);

  const value = useMemo<TrekContextValue>(
    () => ({
      trips,
      flights,
      stays,
      places,
      lists,
      listItems,
      customPhrases,
      isLoading,
      isDemoMode,
      getTripById,
      getFlightsForTrip,
      getStaysForTrip,
      getPlacesForTrip,
      getListsForTrip,
      getTemplateLists,
      getItemsForList,
      getCustomPhrasesForTrip,
      createTrip,
      updateTrip,
      archiveTrip,
      deleteTrip,
      createFlight,
      updateFlight,
      deleteFlight,
      createStay,
      updateStay,
      deleteStay,
      createPlace,
      updatePlace,
      togglePlaceVisited,
      deletePlace,
      createList,
      renameList,
      deleteList,
      saveListAsTemplate,
      importTemplateToTrip,
      addListItem,
      addListItemsBatch,
      toggleListItem,
      deleteListItem,
      createCustomPhrase,
      deleteCustomPhrase,
      exportDataJson,
      importDataJson,
      resetDemoData,
      syncConfigured,
      syncCode,
      syncStatus,
      lastSyncedAt,
      hasPrePullBackup,
      peekCloudSync,
      restorePrePullBackup,
      enableCloudSync,
      disableCloudSync,
      syncNow,
    }),
    [
      trips,
      flights,
      stays,
      places,
      lists,
      listItems,
      customPhrases,
      isLoading,
      isDemoMode,
      getTripById,
      getFlightsForTrip,
      getStaysForTrip,
      getPlacesForTrip,
      getListsForTrip,
      getTemplateLists,
      getItemsForList,
      getCustomPhrasesForTrip,
      createTrip,
      updateTrip,
      archiveTrip,
      deleteTrip,
      createFlight,
      updateFlight,
      deleteFlight,
      createStay,
      updateStay,
      deleteStay,
      createPlace,
      updatePlace,
      togglePlaceVisited,
      deletePlace,
      createList,
      renameList,
      deleteList,
      saveListAsTemplate,
      importTemplateToTrip,
      addListItem,
      addListItemsBatch,
      toggleListItem,
      deleteListItem,
      createCustomPhrase,
      deleteCustomPhrase,
      exportDataJson,
      importDataJson,
      resetDemoData,
      syncConfigured,
      syncCode,
      syncStatus,
      lastSyncedAt,
      hasPrePullBackup,
      peekCloudSync,
      restorePrePullBackup,
      enableCloudSync,
      disableCloudSync,
      syncNow,
    ]
  );

  return <TrekContext.Provider value={value}>{children}</TrekContext.Provider>;
}

export function useTrek() {
  const ctx = useContext(TrekContext);
  if (!ctx) {
    throw new Error("useTrek must be used inside TrekProvider");
  }
  return ctx;
}
