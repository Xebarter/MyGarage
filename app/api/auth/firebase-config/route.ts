import { NextResponse } from "next/server";

import { readFirebaseConfigFromProcessEnv } from "@/lib/firebase/env";

/** Public Firebase web config from server env (safe to expose; apiKey is not a secret). */
export async function GET() {
  const config = readFirebaseConfigFromProcessEnv();
  const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  if (!config) {
    return NextResponse.json({ configured: false }, { headers });
  }
  return NextResponse.json({ configured: true, config }, { headers });
}
