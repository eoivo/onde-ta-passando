"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Play, SkipBack, SkipForward, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getTvSeasonDetails } from "@/services/tmdb-api";
import type { PlayerSource } from "@/lib/player-sources";

interface SeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
}

interface EpisodeItem {
  id: number;
  episode_number: number;
  name: string;
  overview?: string;
  runtime?: number | null;
  still_path?: string | null;
}

interface WatchPlayerProps {
  mediaType: "movie" | "tv";
  mediaId: string;
  title: string;
  year?: string;
  genres?: string[];
  overview?: string;
  backdropPath?: string | null;
  seasons?: SeasonSummary[];
}

const pad = (n: number) => String(n).padStart(2, "0");

export default function WatchPlayer({
  mediaType,
  mediaId,
  title,
  year,
  genres = [],
  overview,
  backdropPath,
  seasons = [],
}: WatchPlayerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isAdmin, isLoading } = useAuth();

  const isTv = mediaType === "tv";
  const backHref = `/${isTv ? "serie" : "filme"}/${mediaId}`;

  const sortedSeasons = useMemo(
    () => [...seasons].sort((a, b) => a.season_number - b.season_number),
    [seasons]
  );

  const initialSeason = Number(searchParams.get("t")) || sortedSeasons[0]?.season_number || 1;
  const initialEpisode = Number(searchParams.get("e")) || 1;

  const [season, setSeason] = useState(initialSeason);
  const [episode, setEpisode] = useState(initialEpisode);
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [started, setStarted] = useState(false);
  const [sourceId, setSourceId] = useState<string>(searchParams.get("s") || "");

  // Acesso restrito: redireciona quem não for admin de volta para a obra
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !isAdmin) router.replace(backHref);
  }, [isLoading, isAuthenticated, isAdmin, router, backHref]);

  // Carrega os episódios da temporada selecionada
  useEffect(() => {
    if (!isTv || !isAuthenticated || !isAdmin) return;
    let cancelled = false;
    setLoadingEpisodes(true);
    getTvSeasonDetails(mediaId, season)
      .then((data) => {
        if (!cancelled) setEpisodes(data?.episodes || []);
      })
      .catch((err) => {
        console.error("Erro ao carregar episódios:", err);
        if (!cancelled) setEpisodes([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingEpisodes(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isTv, isAuthenticated, isAdmin, mediaId, season]);

  // Mantém t/e na URL (link compartilhável de episódio)
  useEffect(() => {
    if (!isTv) return;
    const url = `/assistir/serie/${mediaId}?t=${season}&e=${episode}${sourceId ? `&s=${sourceId}` : ""}`;
    window.history.replaceState(null, "", url);
  }, [isTv, mediaId, season, episode, sourceId]);

  // As URLs dos players só existem no servidor: buscamos via API, que valida o token de admin.
  const [sources, setSources] = useState<PlayerSource[]>([]);
  const [sourcesError, setSourcesError] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return;
    let cancelled = false;
    const token = localStorage.getItem("auth_token") || "";
    const qs = new URLSearchParams({
      type: mediaType,
      id: mediaId,
      season: String(season),
      episode: String(episode),
    });

    fetch(`/api/player-sources?${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (cancelled) return;
        setSources(data.sources || []);
        setSourcesError(false);
      })
      .catch(() => {
        if (!cancelled) setSourcesError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isAdmin, mediaType, mediaId, season, episode]);

  const source: PlayerSource | undefined =
    sources.find((s) => s.id === sourceId) || sources[0];

  if (isLoading || !isAuthenticated || !isAdmin) {
    return (
      <main className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-red-500 animate-spin" />
      </main>
    );
  }

  const currentEp = episodes.find((e) => e.episode_number === episode);
  const seasonIdx = sortedSeasons.findIndex((s) => s.season_number === season);
  const seasonInfo = sortedSeasons[seasonIdx];
  const hasNext =
    isTv &&
    ((seasonInfo && episode < seasonInfo.episode_count) || seasonIdx < sortedSeasons.length - 1);
  const hasPrev = isTv && (episode > 1 || seasonIdx > 0);

  const goNext = () => {
    if (!seasonInfo) return;
    if (episode < seasonInfo.episode_count) {
      setEpisode(episode + 1);
    } else if (seasonIdx < sortedSeasons.length - 1) {
      setSeason(sortedSeasons[seasonIdx + 1].season_number);
      setEpisode(1);
    }
    setStarted(true);
  };

  const goPrev = () => {
    if (episode > 1) {
      setEpisode(episode - 1);
    } else if (seasonIdx > 0) {
      const prev = sortedSeasons[seasonIdx - 1];
      setSeason(prev.season_number);
      setEpisode(prev.episode_count);
    }
    setStarted(true);
  };

  const selectSeason = (n: number) => {
    setSeason(n);
    setEpisode(1);
  };

  const selectEpisode = (n: number) => {
    setEpisode(n);
    setStarted(true);
  };

  const poster = backdropPath ? `https://image.tmdb.org/t/p/w1280${backdropPath}` : undefined;
  const episodeLabel = isTv ? `T${pad(season)}E${pad(episode)}` : null;

  return (
    <main className="flex-1 bg-black pt-24 md:pt-28 pb-12 md:pb-16">
      <div className="max-w-[1700px] mx-auto px-4 md:px-8">
        <div className="flex items-center gap-3 mb-5">
          <Link
            href={backHref}
            aria-label="Voltar para a obra"
            className="w-10 h-10 rounded-full bg-white/[0.06] border border-white/10 hover:bg-white hover:text-black text-white flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Link href={backHref} className="text-sm text-neutral-400 hover:text-white transition-colors">
            Voltar para {isTv ? "a série" : "o filme"}
          </Link>
        </div>

        <div
          className={`grid gap-6 ${
            isTv ? "lg:grid-cols-[minmax(0,1fr)_380px]" : "grid-cols-1"
          }`}
        >
          {/* Player + informações */}
          <div className="min-w-0">
            <div className="relative w-full aspect-video lg:max-h-[calc(100dvh-13rem)] rounded-2xl overflow-hidden bg-black border border-white/10">
              {!started ? (
                <button
                  type="button"
                  onClick={() => setStarted(true)}
                  className="group absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-3 bg-neutral-950 cursor-pointer"
                >
                  {poster && (
                    <img
                      src={poster}
                      alt={title}
                      className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-50 transition-opacity"
                    />
                  )}
                  <div className="relative z-10 w-20 h-20 rounded-full bg-white text-black flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                    <Play className="w-8 h-8 fill-black ml-1" />
                  </div>
                </button>
              ) : !source ? (
                <div className="absolute inset-0 flex items-center justify-center gap-2 text-xs text-neutral-400">
                  {sourcesError ? (
                    "Não foi possível carregar o player."
                  ) : (
                    <>
                      <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
                      Carregando player...
                    </>
                  )}
                </div>
              ) : (
                <iframe
                  key={source.url}
                  src={source.url}
                  title={title}
                  allow="autoplay *; encrypted-media *; picture-in-picture *; fullscreen *; clipboard-write *; accelerometer *; gyroscope *; web-share *"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              )}
            </div>

            {sources.length > 1 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-500 mr-1">
                  Fonte
                </span>
                {sources.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSourceId(s.id);
                      setStarted(true);
                    }}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer leading-none ${
                      source?.id === s.id
                        ? "bg-white text-black"
                        : "bg-white/[0.04] border border-white/10 text-neutral-300 hover:text-white hover:bg-white/[0.08]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-bebas text-3xl md:text-4xl text-white uppercase tracking-wider leading-none">
                  {title}
                </h1>
                {isTv && (
                  <p className="text-sm text-white font-semibold mt-2">
                    {episodeLabel}
                    {currentEp ? ` · ${currentEp.name}` : ""}
                    {currentEp?.runtime ? (
                      <span className="text-neutral-400 font-normal"> · {currentEp.runtime} min</span>
                    ) : null}
                  </p>
                )}
                <p className="text-xs text-neutral-500 mt-1.5">
                  {[...genres, year].filter(Boolean).join(" • ")}
                </p>
              </div>

              {isTv && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={!hasPrev}
                    className="h-9 px-4 rounded-full bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors leading-none cursor-pointer"
                  >
                    <SkipBack className="w-3.5 h-3.5" /> Anterior
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={!hasNext}
                    className="h-9 px-4 rounded-full bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-white disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold inline-flex items-center gap-1.5 transition-colors leading-none cursor-pointer"
                  >
                    Próximo <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {(currentEp?.overview || overview) && (
              <p className="mt-4 text-sm text-neutral-300 leading-relaxed max-w-3xl">
                {currentEp?.overview || overview}
              </p>
            )}
          </div>

          {/* Lista lateral de episódios (apenas séries) */}
          {isTv && (
            <aside className="rounded-2xl border border-white/10 bg-white/[0.03] flex flex-col overflow-hidden lg:max-h-[calc(100vh-9rem)] max-h-[560px]">
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
                <h2 className="text-sm font-bold text-white">Episódios</h2>
                <Select
                  value={String(season)}
                  onValueChange={(v) => selectSeason(Number(v))}
                >
                  <SelectTrigger className="w-auto h-8 gap-2 px-3.5 bg-white/[0.04] backdrop-blur-xl border border-white/10 hover:border-white/25 hover:bg-white/[0.07] transition-colors duration-200 rounded-full text-xs font-semibold text-neutral-100 focus:ring-0 focus:ring-offset-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    align="end"
                    position="popper"
                    side="bottom"
                    sideOffset={8}
                    collisionPadding={20}
                    className="bg-neutral-950/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] animate-in fade-in zoom-in-95 duration-200 z-[60] max-h-[280px] min-w-[10rem] text-neutral-200"
                  >
                    {sortedSeasons.map((s) => (
                      <SelectItem
                        key={s.id}
                        value={String(s.season_number)}
                        className="rounded-lg text-xs font-medium focus:bg-white/10 focus:text-white cursor-pointer"
                      >
                        Temporada {s.season_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="overflow-y-auto p-2.5 space-y-2" data-lenis-prevent>
                {loadingEpisodes ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-xs text-neutral-400">
                    <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
                    Carregando episódios...
                  </div>
                ) : (
                  episodes.map((ep) => {
                    const selected = ep.episode_number === episode;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => selectEpisode(ep.episode_number)}
                        className={`w-full grid grid-cols-[120px_1fr] gap-3 items-center text-left p-2 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? "bg-red-600/15 border-red-500/45"
                            : "bg-white/[0.02] border-white/10 hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="relative aspect-video rounded-lg overflow-hidden bg-neutral-900">
                          {ep.still_path ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                              alt={ep.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center font-bebas text-2xl text-white/60">
                              {pad(ep.episode_number)}
                            </span>
                          )}
                          {selected && (
                            <span className="absolute inset-0 bg-black/40 flex items-center justify-center">
                              <Play className="w-5 h-5 fill-white text-white" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white line-clamp-2">{ep.name}</p>
                          <p
                            className={`text-[11px] font-semibold uppercase tracking-wider mt-1 ${
                              selected ? "text-red-400" : "text-neutral-500"
                            }`}
                          >
                            E{pad(ep.episode_number)}
                            {ep.runtime ? ` · ${ep.runtime} min` : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </main>
  );
}
