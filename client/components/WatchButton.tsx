"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface WatchButtonProps {
  mediaType: "movie" | "tv";
  mediaId: string;
}

// Visível apenas para contas admin. Leva para a página dedicada do player.
export default function WatchButton({ mediaType, mediaId }: WatchButtonProps) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();

  if (isLoading || !isAuthenticated || !isAdmin) return null;

  const href = `/assistir/${mediaType === "movie" ? "filme" : "serie"}/${mediaId}`;

  return (
    <Link
      href={href}
      className="flex-1 sm:flex-none h-12 px-7 rounded-full bg-white text-black hover:bg-neutral-200 hover:scale-[1.02] font-semibold inline-flex items-center justify-center gap-2 transition-all leading-none"
    >
      <Play className="h-4 w-4 fill-black" />
      Assistir
    </Link>
  );
}
