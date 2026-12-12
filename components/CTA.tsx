"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { useLanguage } from "@/context/LanguageContext";
import { SnowEdge } from "@/components/seasonal/Deco";

/**
 * Invitation finale : une phrase éditoriale et une action,
 * posée sur un halo rouge et une poussière d'étoiles de saison.
 */
const CTA = () => {
  const router = useRouter();
  const { t, language } = useLanguage();

  return (
    <section className="mv-cta mt-8">
      <SnowEdge />
      <div className="mv-stars" aria-hidden="true" />
      <div className="mv-cta-inner">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mv-eyebrow mv-eyebrow-accent">{t.cta.discover}</div>
          <h2 className="mv-cta-title mt-3">{t.cta.title}</h2>
          <p className="mv-cta-desc">{t.cta.subtitle}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <button
            onClick={() => router.push("/explore/movie")}
            className="mv-btn mv-btn-primary !min-h-[52px] !px-7"
          >
            {t.cta.button}
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default CTA;
