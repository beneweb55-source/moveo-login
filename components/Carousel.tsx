import React, { useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "./MovieCard";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

interface CarouselProps {
  data: any[];
  loading: boolean;
  endpoint?: string;
  title?: string;
  /** Index éditorial affiché devant le titre (01, 02…). */
  index?: number;
  /** Sous-titre éditorial en italique, optionnel. */
  subtitle?: string;
  href?: string;
  viewLabel?: string;
  renderItem?: (item: any) => React.ReactNode;
}

/**
 * Rayon du programme : en-tête indexé (index mono · titre · filet ·
 * « Tout voir ») suivi d'un rail d'affiches scrollable avec snap.
 */
const Carousel = ({ data, loading, endpoint, title, index, subtitle, href, viewLabel, renderItem }: CarouselProps) => {
  const carouselContainer = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();

  const navigation = (dir: string) => {
    const container = carouselContainer.current;
    if (container) {
      const scrollAmount =
        dir === "left"
          ? container.scrollLeft - (container.offsetWidth + 20)
          : container.scrollLeft + (container.offsetWidth + 20);

      container.scrollTo({
        left: scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const skItem = () => {
    return (
      <div className="w-[calc(50%-12px)] sm:w-[calc(33.33%-16px)] lg:w-[calc(20%-16px)] flex-shrink-0">
        <div className="mv-skeleton w-full aspect-[2/3]" />
        <div className="mv-skeleton mt-3 h-3.5 w-3/4" />
        <div className="mv-skeleton mt-2 h-3 w-1/2" />
      </div>
    );
  };

  return (
    <section className="moveo-rail mv-rail" aria-label={title}>
      {title && (
        <div className="mv-section-head">
          {index !== undefined && (
            <span className="mv-section-idx" aria-hidden="true">{String(index).padStart(2, "0")}</span>
          )}
          <h2 className="mv-section-title">{title}</h2>
          {subtitle && <span className="mv-section-sub">{subtitle}</span>}
          <span className="mv-section-rule" aria-hidden="true" />
          {href && (
            <Link href={href} className="mv-section-link">
              {viewLabel || (language === "fr" ? "Tout voir" : "See all")}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
      <div className="mv-rail-track group">
        <button
          type="button"
          data-dir="prev"
          aria-label={language === "fr" ? "Faire défiler les titres vers la gauche" : "Scroll titles left"}
          onClick={() => navigation("left")}
          className="mv-rail-nav"
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          data-dir="next"
          aria-label={language === "fr" ? "Faire défiler les titres vers la droite" : "Scroll titles right"}
          onClick={() => navigation("right")}
          className="mv-rail-nav"
        >
          <ChevronRight aria-hidden="true" />
        </button>

        {!loading ? (
          <div className="mv-rail-scroller" ref={carouselContainer}>
            {data?.map((item) => (
              <div key={item.id} className="mv-rail-item">
                {renderItem ? renderItem(item) : <MovieCard data={item} mediaType={endpoint} />}
              </div>
            ))}
          </div>
        ) : (
          <div className="mv-rail-scroller">
            {skItem()}
            {skItem()}
            {skItem()}
            {skItem()}
            {skItem()}
          </div>
        )}
      </div>
    </section>
  );
};

export default Carousel;
