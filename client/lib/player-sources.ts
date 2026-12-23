export interface PlayerSource {
  id: string;
  label: string;
  description: string;
  type: "iframe" | "video";
  url: string;
}

interface ResolveSourcesParams {
  mediaType: "movie" | "tv";
  mediaId: string; // ID do TMDB
  season?: number;
  episode?: number;
  videos?: any[];
}

interface EmbedProvider {
  id: string;
  label: string;
  movieUrl: (id: string) => string;
  tvUrl: (id: string, season: number, episode: number) => string;
}

// Todos os provedores abaixo usam o ID do TMDB.
const PROVIDERS: EmbedProvider[] = [
  {
    id: "player-1",
    label: "Player 1",
    movieUrl: (id) => `https://player-1.invalid/filme/${id}`,
    tvUrl: (id, s, e) => `https://player-1.invalid/serie/${id}/${s}/${e}`,
  },
  {
    id: "player-2",
    label: "Player 2",
    movieUrl: (id) => `https://player-2.invalid/filme/${id}`,
    tvUrl: (id, s, e) => `https://player-2.invalid/serie/${id}/${s}/${e}`,
  },
  {
    id: "player-3",
    label: "Player 3",
    movieUrl: (id) => `https://player-3.invalid/filme/${id}`,
    tvUrl: (id, s, e) => `https://player-3.invalid/serie/${id}/${s}/${e}`,
  },
];

export function resolveAuthorizedSources({
  mediaType,
  mediaId,
  season = 1,
  episode = 1,
}: ResolveSourcesParams): PlayerSource[] {
  return PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    description:
      mediaType === "tv"
        ? `Embed ${p.label} (T${season} · E${String(episode).padStart(2, "0")})`
        : `Embed ${p.label}`,
    type: "iframe" as const,
    url: mediaType === "movie" ? p.movieUrl(mediaId) : p.tvUrl(mediaId, season, episode),
  }));
}
