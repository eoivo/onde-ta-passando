import { NextRequest, NextResponse } from "next/server";

// [FIX C-01] Proxy seguro para Watchmode — chave fica APENAS no servidor
const WATCHMODE_API_KEY = process.env.WATCHMODE_API_KEY || "";
const WATCHMODE_BASE_URL = "https://api.watchmode.com/v1";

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
    return NextResponse.json([], { status: 403 });
  }

  const resolvedParams = await params;
  const watchmodePath = "/" + resolvedParams.path.join("/");
  const searchParams = request.nextUrl.searchParams;

  const queryParams = new URLSearchParams(searchParams.toString());
  queryParams.set("apiKey", WATCHMODE_API_KEY);

  const watchmodeUrl = `${WATCHMODE_BASE_URL}${watchmodePath}/?${queryParams.toString()}`;

  try {
    const response = await fetch(watchmodeUrl, {
      next: { revalidate: 3600 }, // Cache de 1 hora
    });

    if (!response.ok) {
      return NextResponse.json([], { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data, { headers: CACHE_HEADERS });
  } catch (error) {
    console.error("Watchmode Proxy error:", error);
    return NextResponse.json([], { status: 500 });
  }
}
