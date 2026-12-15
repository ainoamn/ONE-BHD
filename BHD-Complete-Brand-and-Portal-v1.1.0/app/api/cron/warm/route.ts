import { NextResponse } from "next/server";
import { ensureIdentitySchema, getSql, isDatabaseConfigured } from "../../../../../db";
import { listLiveApps } from "../../../lib/bhd/catalog-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Warm identity DB + all enabled BHD product origins to avoid Serverless/Neon cold starts. */
export async function GET() {
  const apps = await listLiveApps();
  const targets = [
    ...new Set(
      apps
        .filter((app) => app.enabled && app.origin && app.id !== "account" && app.id !== "portal")
        .map((app) => app.origin.replace(/\/$/, "")),
    ),
  ];

  const self =
    process.env.NEXT_PUBLIC_IDENTITY_ORIGIN?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (self && !targets.includes(self)) {
    targets.unshift(self);
  }

  let db: { ok: boolean; ms: number } | null = null;
  if (isDatabaseConfigured()) {
    const start = Date.now();
    try {
      await ensureIdentitySchema();
      await getSql()`select 1`;
      db = { ok: true, ms: Date.now() - start };
    } catch {
      db = { ok: false, ms: Date.now() - start };
    }
  }

  const results = await Promise.all(
    targets.map(async (origin) => {
      const start = Date.now();
      try {
        const res = await fetch(origin, {
          method: "HEAD",
          cache: "no-store",
          redirect: "manual",
          signal: AbortSignal.timeout(4500),
        });
        return { origin, status: res.status, ms: Date.now() - start };
      } catch {
        return { origin, status: 0, ms: Date.now() - start };
      }
    }),
  );

  return NextResponse.json(
    { ok: true, db, count: results.length, results },
    { headers: { "Cache-Control": "no-store" } },
  );
}
