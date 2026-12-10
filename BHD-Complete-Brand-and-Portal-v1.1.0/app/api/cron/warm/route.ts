import { NextResponse } from "next/server";
import { listLiveApps } from "../../../lib/bhd/catalog-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Warm all enabled BHD product origins in parallel to avoid Serverless/Neon cold starts. */
export async function GET() {
  const apps = await listLiveApps();
  const targets = [
    ...new Set(
      apps
        .filter((app) => app.enabled && app.origin && app.id !== "account" && app.id !== "portal")
        .map((app) => app.origin.replace(/\/$/, "")),
    ),
  ];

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
    { ok: true, count: results.length, results },
    { headers: { "Cache-Control": "no-store" } },
  );
}
