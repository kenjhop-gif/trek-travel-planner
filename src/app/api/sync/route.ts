import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

export const dynamic = "force-dynamic";

interface SyncRecord {
  updatedAt: number;
  data: unknown;
}

function getRedis(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function hashSyncCode(code: string): string {
  const normalized = code.trim().toLowerCase();
  return (
    "trek:sync:" +
    crypto.createHash("sha256").update(normalized).digest("hex")
  );
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
};

export async function GET(request: NextRequest) {
  const redis = getRedis();
  if (!redis) {
    return NextResponse.json(
      { configured: false },
      { headers: NO_STORE_HEADERS }
    );
  }

  const code =
    request.headers.get("x-trek-sync-code") ||
    request.nextUrl.searchParams.get("code") ||
    "";

  if (code.trim().length < 4) {
    return NextResponse.json(
      {
        configured: true,
        found: false,
        updatedAt: null,
        data: null,
      },
      { headers: NO_STORE_HEADERS }
    );
  }

  try {
    const record = await redis.get<SyncRecord>(hashSyncCode(code));
    return NextResponse.json(
      {
        configured: true,
        found: Boolean(record?.data),
        updatedAt: record?.updatedAt ?? null,
        data: record?.data ?? null,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "Failed to read cloud sync",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: NextRequest) {
  const redis = getRedis();
  if (!redis) {
    return NextResponse.json(
      { ok: false, error: "Cloud sync storage is not configured" },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const body = (await request.json()) as {
      code?: unknown;
      updatedAt?: unknown;
      data?: unknown;
    };

    const code = typeof body?.code === "string" ? body.code : "";
    const data = body?.data;

    if (
      code.trim().length < 4 ||
      !data ||
      typeof data !== "object" ||
      !Array.isArray((data as { trips?: unknown }).trips)
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid sync code or payload" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const updatedAt =
      typeof body.updatedAt === "number" && Number.isFinite(body.updatedAt)
        ? body.updatedAt
        : Date.now();

    const record: SyncRecord = { updatedAt, data };
    await redis.set(hashSyncCode(code), record);

    return NextResponse.json(
      { ok: true, updatedAt: record.updatedAt },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to save cloud sync",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
