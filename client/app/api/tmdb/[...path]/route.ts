import { NextRequest, NextResponse } from "next/server";

// [FIX C-01] Proxy seguro para TMDB — chave fica APENAS no servidor
// A chave é um Bearer Token JWT, enviado no header Authorization
const TMDB_BEARER_TOKEN = process.env.TMDB_API_KEY || "";
const TMDB_BASE_URL = "https://api.themoviedb.org/3";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

function isSameOriginRequest(request: NextRequest): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site") {
    return false;
  }
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");
  if (referer && host && !referer.includes(host)) {
    return false;
  }
  return true;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden", results: [] }, { status: 403 });
  }

  const resolvedParams = await params;
  const tmdbPath = "/" + resolvedParams.path.join("/");
  const searchParams = request.nextUrl.searchParams;

  const queryParams = new URLSearchParams(searchParams.toString());

  if (!queryParams.has("language")) {
    queryParams.set("language", "pt-BR");
  }

  const tmdbUrl = `${TMDB_BASE_URL}${tmdbPath}?${queryParams.toString()}`;

  try {
    const response = await fetch(tmdbUrl, {
      next: { revalidate: 3600 },
      headers: {
        "Accept": "application/json",
        // Bearer Token v4 — nunca sai do servidor
        "Authorization": `Bearer ${TMDB_BEARER_TOKEN}`,
      },
    });

    if (response.status === 404) {
      return NextResponse.json(
        { results: [] },
        { status: 200, headers: CACHE_HEADERS }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: "Erro ao buscar dados do TMDB", results: [] },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data, { headers: CACHE_HEADERS });
  } catch (error) {
    console.error("TMDB Proxy error:", error);
    return NextResponse.json(
      { error: "Erro interno ao buscar dados", results: [] },
      { status: 500 }
    );
  }
}
