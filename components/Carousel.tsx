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
  href?: string;
  viewLabel?: string;
  renderItem?: (item: any) => React.ReactNode;
}

const Carousel = ({ data, loading, endpoint, title, href, viewLabel, renderItem }: CarouselProps) => {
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
      <div className="w-[calc(50%-12px)] sm:w-[calc(33.33%-16px)] lg:w-[calc(20%-16px)] flex-shrink-0 animate-pulse">
        <div className="w-full aspect-[2/3] rounded-xl bg-white/10 mb-3" />
        <div className="flex flex-col gap-2">
          <div className="h-4 bg-white/10 rounded-md w-3/4" />
          <div className="h-3 bg-white/10 rounded-md w-1/2" />
        </div>
      </div>
    );
  };

  return (
    <section className="moveo-carousel relative mb-10 sm:mb-16" aria-label={title}>
      {title && (
        <div className="moveo-row-head flex items-center justify-between px-4 sm:px-0">
          <h2 className="moveo-section-title text-2xl sm:text-4xl font-black mb-8 sm:mb-10 text-white flex items-center gap-3 uppercase tracking-tighter">
            <span className="w-1.5 h-8 sm:h-10 bg-[#E50914] rounded-full"></span>
            {title}
          </h2>
          {href && <Link href={href} className="mb-8 sm:mb-10 shrink-0 text-xs font-semibold uppercase tracking-[.12em] text-white/55 transition-colors hover:text-white focus-visible:text-white">{viewLabel || "Explore"}<ArrowUpRight className="ml-1 inline h-3.5 w-3.5 text-[var(--moveo-accent)]" aria-hidden="true" /></Link>}
        </div>
      )}
      <div className="relative group">
        <button type="button" aria-label={language === "fr" ? "Faire défiler les titres vers la gauche" : "Scroll titles left"} onClick={() => navigation("left")} className="moveo-carousel-control absolute -left-2 sm:-left-6 top-[40%] -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-black/80 text-white shadow-2xl opacity-0 sm:group-hover:opacity-100 transition-all duration-300 hidden sm:grid hover:bg-[#E50914]">
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" aria-label={language === "fr" ? "Faire défiler les titres vers la droite" : "Scroll titles right"} onClick={() => navigation("right")} className="moveo-carousel-control absolute -right-2 sm:-right-6 top-[40%] -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-black/80 text-white shadow-2xl opacity-0 sm:group-hover:opacity-100 transition-all duration-300 hidden sm:grid hover:bg-[#E50914]">
          <ChevronRight aria-hidden="true" />
        </button>

        {!loading ? (
          <div
            className="flex gap-4 sm:gap-8 overflow-y-visible overflow-x-auto scrollbar-hide scroll-smooth py-4 px-4 sm:px-0"
            ref={carouselContainer}
            style={{ scrollSnapType: "x mandatory" }}
          >
            {data?.map((item) => (
              <div key={item.id} className="w-[calc(40%-16px)] sm:w-[calc(33.33%-20px)] lg:w-[calc(20%-24px)] flex-shrink-0" style={{ scrollSnapAlign: "start" }}>
                {renderItem ? renderItem(item) : <MovieCard data={item} mediaType={endpoint} />}
              </div>
            ))}
            {/* Spacer for right padding on mobile scroll */}
            <div className="w-1 sm:hidden flex-shrink-0" />
          </div>
        ) : (
          <div className="flex gap-4 sm:gap-8 overflow-hidden px-4 sm:px-0">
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
