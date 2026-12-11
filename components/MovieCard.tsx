"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Film, Play } from "lucide-react";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
import { useSelector } from "react-redux";

interface MovieCardProps {
  data: any;
  mediaType?: string;
  /** Position dans un Top 10 : affiche le numéro géant en contour. */
  rank?: number;
}

/**
 * Carte affiche du programme : 2:3 net, radius 4px, méta discrète
 * sous l'affiche (titre / année / note). Aucun halo, aucune pill.
 */
const MovieCard = ({ data, mediaType, rank }: MovieCardProps) => {
  const { t } = useLanguage();
  const { genres } = useSelector((state: any) => state.home);

  const getPosterUrl = (path: string | null) =>
    path ? `https://image.tmdb.org/t/p/w500${path}` : null;

  const [errored, setErrored] = useState(false);

  // Reset error state when data changes
  const [prevId, setPrevId] = useState(data.id);
  if (data.id !== prevId) {
    setPrevId(data.id);
    setErrored(false);
  }

  const posterUrl = errored ? null : getPosterUrl(data.poster_path);

  const releaseDate = data.release_date || data.first_air_date;
  const parsedReleaseDate = releaseDate ? new Date(releaseDate) : null;
  const releaseYear = parsedReleaseDate && !Number.isNaN(parsedReleaseDate.getTime())
    ? parsedReleaseDate.getFullYear()
    : null;

  const rating = data.vote_average && data.vote_average > 0 ? data.vote_average.toFixed(1) : null;
  const type = data.media_type || mediaType || "movie";

  const getGenreNames = (genreIds: number[]) => {
    if (!genreIds || !genres) return [];
    return genreIds.map((id: number) => genres[id]?.name || genres[id]).filter((g: any) => g).slice(0, 1);
  };

  const movieGenres = getGenreNames(data.genre_ids);

  return (
    <Link
      href={`/${type}/${data.id}`}
      className="mv-poster"
      aria-label={`${data.title || data.name}${releaseYear ? `, ${releaseYear}` : ""}${rating ? `, ${rating}` : ""}`}
    >
      <div className="mv-poster-frame">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={data.title || data.name || t.details.noPoster}
            fill
            sizes="(max-width: 640px) 42vw, (max-width: 1024px) 28vw, 18vw"
            className="object-cover"
            referrerPolicy="no-referrer"
            onError={() => setErrored(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#161311] text-white/20" aria-label={t.details.noPoster}>
            <Film className="h-9 w-9" aria-hidden="true" />
          </div>
        )}

        {rank !== undefined && <span className="mv-poster-num" aria-hidden="true">{rank}</span>}

        <div className="mv-poster-hover" aria-hidden="true">
          <span>
            <Play className="fill-current" />
            {t.home.watchNow}
          </span>
        </div>
      </div>

      <div className="mv-poster-info">
        <h3 className="mv-poster-title">{data.title || data.name}</h3>
        <div className="mv-poster-meta">
          {releaseYear !== null && <span>{releaseYear}</span>}
          {movieGenres.length > 0 && (
            <>
              <span className="mv-dot" aria-hidden="true" />
              <span>{movieGenres[0]}</span>
            </>
          )}
          {rating && (
            <>
              <span className="mv-dot" aria-hidden="true" />
              <span className="mv-score">{rating}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
};

export default MovieCard;
