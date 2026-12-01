import { NextResponse } from "next/server";
import { submitIndexNow } from "@/lib/indexnow";

export async function POST(request: Request) {
  const secret = process.env.INDEXNOW_SECRET?.trim() || process.env.INDEXNOW_KEY?.trim();
  if (!secret) {
    return NextResponse.json({ error: "INDEXNOW_KEY is not configured" }, { status: 503 });
  }

  const auth = request.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { urls?: unknown };
  try {
    body = (await request.json()) as { urls?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.urls)) {
    return NextResponse.json({ error: "Expected `urls` array" }, { status: 400 });
  }

  const urls = body.urls.filter((u): u is string => typeof u === "string" && u.trim().length > 0);
  const result = await submitIndexNow(urls);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
