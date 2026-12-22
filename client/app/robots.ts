import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://onde-ta-passando.netlify.app";

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    "/api/",
    "/perfil",
    "/login",
    "/cadastro",
    "/recuperar-senha",
    "/redefinir-senha",
    "/busca",
    "/pessoa/",
    "/*?*", // Evita bots varrendo combinações infinitas de paginação e filtros (?page=&genre=&provider=)
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowed,
      },
      // Bloqueia crawlers de scraping/treinamento agressivos que estouram Functions e Bandwidth
      {
        userAgent: [
          "GPTBot",
          "ClaudeBot",
          "anthropic-ai",
          "Bytespider",
          "CCBot",
          "Meta-ExternalAgent",
          "Amazonbot",
          "Applebot-Extended",
          "PetalBot",
          "AhrefsBot",
          "SemrushBot",
          "MJ12bot",
          "DotBot",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
