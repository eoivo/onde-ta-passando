import { NextRequest, NextResponse } from "next/server";
import { resolveAuthorizedSources } from "@/lib/player-sources";

export const dynamic = "force-dynamic";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

const noStore = { "Cache-Control": "no-store" };

// Confirma no backend (JWT) que o token pertence a um usuário admin.
async function isAdminToken(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return false;
    const json = await res.json();
    return json?.data?.role === "admin";
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token || !(await isAdminToken(token))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore });
  }

  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type");
  const id = searchParams.get("id") || "";
  const season = Number(searchParams.get("season") || 1);
  const episode = Number(searchParams.get("episode") || 1);

  if (
    (type !== "movie" && type !== "tv") ||
    !/^\d+$/.test(id) ||
    !Number.isInteger(season) ||
    season < 0 ||
    !Number.isInteger(episode) ||
    episode < 1
  ) {
    return NextResponse.json({ error: "Bad request" }, { status: 400, headers: noStore });
  }

  const sources = resolveAuthorizedSources({
    mediaType: type,
    mediaId: id,
    season,
    episode,
  });

  return NextResponse.json({ sources }, { headers: noStore });
}
