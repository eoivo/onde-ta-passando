import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMovieDetails, getTvDetails } from "@/services/tmdb-api";
import WatchPlayer from "@/components/WatchPlayer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Assistir",
  robots: { index: false, follow: false },
};

const GENRE_PT: Record<string, string> = {
  "Action & Adventure": "Ação e Aventura",
  "Sci-Fi & Fantasy": "Ficção científica e Fantasia",
  "War & Politics": "Guerra e Política",
  Kids: "Infantil",
  News: "Notícias",
  Reality: "Reality",
  Soap: "Novela",
  Talk: "Talk show",
};

export default async function WatchPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;

  if (type !== "filme" && type !== "serie") notFound();

  const mediaType = type === "filme" ? "movie" : "tv";

  let media: any;
  try {
    media = mediaType === "movie" ? await getMovieDetails(id) : await getTvDetails(id);
  } catch {
    notFound();
  }
  if (!media || (!media.title && !media.name)) notFound();

  const seasons = (media.seasons || [])
    .filter((s: any) => s.season_number > 0 && s.episode_count > 0)
    .map((s: any) => ({
      id: s.id,
      season_number: s.season_number,
      name: s.name,
      episode_count: s.episode_count,
    }));

  const year = (media.release_date || media.first_air_date || "").slice(0, 4);

  return (
    <WatchPlayer
      mediaType={mediaType}
      mediaId={id}
      title={media.title || media.name}
      year={year}
      genres={(media.genres || []).map((g: any) => GENRE_PT[g.name] || g.name)}
      overview={media.overview || ""}
      backdropPath={media.backdrop_path || null}
      seasons={seasons}
    />
  );
}
