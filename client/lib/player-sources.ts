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
      ? `https://myembed.biz/filme/${mediaId}`
      : `https://myembed.biz/serie/${mediaId}/${season}/${episode}`;

  return [
    {
      id: "myembed",
      label: "MyEmbed",
      description:
        mediaType === "tv"
          ? `Embed MyEmbed (T${season} · E${String(episode).padStart(2, "0")})`
          : "Embed MyEmbed",
      type: "iframe",
      url,
    },
  ];
}
