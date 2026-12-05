import type {ProviderAvailability} from "./providerAvailability";

export type LanguagePreference = "fr" | "vostfr" | "original";
export interface ProviderSignals {
  id: string;
  availability: ProviderAvailability["status"];
  language: ProviderAvailability["badge"];
  reliability: number | null; // explicitly measured 0..1; null means unknown
  latencyMs: number | null;
}
export interface ProviderScore {
  id: string;
  availabilityScore: number;
  languageScore: number;
  reliabilityScore: number | null;
  performanceScore: number | null;
  total: number;
}

/** Transparent ordering; technical confidence is never used to infer language. */
export function rankProviders(signals: ProviderSignals[], preference: LanguagePreference = "fr"): ProviderScore[] {
  return signals.map(signal => {
    const availabilityScore = signal.availability === "AVAILABLE" ? 100 : signal.availability === "UNKNOWN" ? 35 : 0;
    const languageScore = preference === "fr"
      ? signal.language === "FRANÇAIS" || signal.language === "TRUEFRENCH" ? 100 : signal.language === "VOSTFR" ? 65 : signal.language === "SOUS-TITRES FR" ? 55 : signal.language === "VF PRIORITAIRE" ? 30 : signal.language === "VO" ? 15 : 0
      : preference === "vostfr"
        ? signal.language === "VOSTFR" ? 100 : signal.language === "SOUS-TITRES FR" ? 75 : signal.language === "FRANÇAIS" ? 45 : 0
        : signal.language === "VO" ? 100 : signal.language === "VOSTFR" ? 60 : 0;
    const reliabilityScore = signal.reliability === null ? null : Math.max(0, Math.min(1, signal.reliability)) * 100;
    const performanceScore = signal.latencyMs === null ? null : 100 / (1 + Math.max(0, signal.latencyMs) / 1000);
    // Available content and explicit language dominate. Unknown technical metrics
    // contribute zero rather than silently favoring a provider.
    const total = availabilityScore * 0.4 + languageScore * 0.45 + (reliabilityScore ?? 0) * 0.1 + (performanceScore ?? 0) * 0.05;
    return {id: signal.id, availabilityScore, languageScore, reliabilityScore, performanceScore, total};
  }).sort((a, b) => {
    const stateRank: Record<ProviderAvailability["status"], number> = {AVAILABLE: 2, UNKNOWN: 1, UNAVAILABLE: 0};
    const aState = signals.find(signal => signal.id === a.id)?.availability ?? "UNKNOWN";
    const bState = signals.find(signal => signal.id === b.id)?.availability ?? "UNKNOWN";
    return stateRank[bState] - stateRank[aState] || b.total - a.total;
  });
}
