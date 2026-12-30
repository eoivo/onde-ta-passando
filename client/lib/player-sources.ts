// MÓDULO APENAS DE SERVIDOR.
// Importar somente em rotas de API / Server Components. No cliente, use apenas `import type`.
//
// Os endereços dos players ficam em variáveis de ambiente SEM o prefixo NEXT_PUBLIC_
// (client/.env.local e painel da Vercel), então nunca vão para o bundle do navegador.
// Cada template aceita os placeholders {id}, {season} e {episode}.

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
}

interface PlayerProvider {
  id: string;
  label: string;
  movieTemplate?: string;
  tvTemplate?: string;
}

const PROVIDERS: PlayerProvider[] = [
  {
    id: "player-1",
    label: "Player 1",
    movieTemplate: process.env.PLAYER_1_MOVIE,
    tvTemplate: process.env.PLAYER_1_TV,
  },
  {
    id: "player-2",
    label: "Player 2",
    movieTemplate: process.env.PLAYER_2_MOVIE,
    tvTemplate: process.env.PLAYER_2_TV,
  },
  {
    id: "player-3",
    label: "Player 3",
    movieTemplate: process.env.PLAYER_3_MOVIE,
    tvTemplate: process.env.PLAYER_3_TV,
  },
];

function fillTemplate(
  template: string,
  values: { id: string; season: number; episode: number }
) {
  return template
    .replace("{id}", values.id)
    .replace("{season}", String(values.season))
    .replace("{episode}", String(values.episode));
}

export function resolveAuthorizedSources({
  mediaType,
  mediaId,
  season = 1,
  episode = 1,
}: ResolveSourcesParams): PlayerSource[] {
  const values = { id: mediaId, season, episode };

  return PROVIDERS.flatMap((p) => {
    const template = mediaType === "movie" ? p.movieTemplate : p.tvTemplate;
    if (!template) return []; // provedor não configurado no ambiente

    return [
      {
        id: p.id,
        label: p.label,
        description:
          mediaType === "tv"
            ? `${p.label} (T${season} · E${String(episode).padStart(2, "0")})`
            : p.label,
        type: "iframe" as const,
        url: fillTemplate(template, values),
      },
    ];
  });
}
