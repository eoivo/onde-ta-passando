export interface PlayerSource {
  id: string;
  label: string;
  description: string;
  type: "iframe" | "video";
  url: string;
}

interface ResolveSourcesParams {
  mediaType: "movie" | "tv";
  mediaId: string;
  season?: number;
  episode?: number;
  videos?: any[];
}

export function resolveAuthorizedSources({
  mediaType,
  mediaId,
  season = 1,
  episode = 1,
}: ResolveSourcesParams): PlayerSource[] {
  const url =
    mediaType === "movie"
      ? `https://player-1.invalid/filme/${mediaId}`
      : `https://player-1.invalid/serie/${mediaId}/${season}/${episode}`;

  return [
    {
      id: "player-1",
      label: "Player 1",
      description:
        mediaType === "tv"
          ? `Embed Player 1 (T${season} · E${String(episode).padStart(2, "0")})`
          : "Embed Player 1",
      type: "iframe",
      url,
    },
  ];
}
