import type {SubtitleCandidate, SubtitleLang} from "@/lib/subtitleEngine";

export type ProviderTrack = {providerId: string; languages: readonly SubtitleLang[]; iframe: boolean; authorized: boolean; playUrl: string};
export interface PlaybackChoice {provider: ProviderTrack; language: SubtitleLang; subtitle?: SubtitleCandidate; languageFallback: boolean}

/** FR is the safe first-use default; callers may persist a chosen preference. */
export function normalizeSubtitlePreference(value: unknown): SubtitleLang {
  return value === "ar" || value === "en" || value === "fr" ? value : "fr";
}

/** Rank only currently authorized providers and never inject external tracks into iframes. */
export function choosePlayback(
  providers: readonly ProviderTrack[],
  preference: SubtitleLang,
  candidatesByLanguage: Partial<Record<SubtitleLang, readonly SubtitleCandidate[]>>,
): PlaybackChoice | null {
  const eligible = providers.filter(provider => provider.authorized && /^https:\/\//.test(provider.playUrl));
  const languages = [preference, ...(["fr", "ar", "en"] as const).filter(code => code !== preference)];
  for (const language of languages) {
    const native = eligible.find(provider => provider.languages.includes(language));
    if (native) return {provider: native, language, languageFallback: language !== preference};
  }
  const captionProvider = eligible.find(provider => !provider.iframe);
  if (!captionProvider) return null;
  for (const language of languages) {
    const candidate = candidatesByLanguage[language]?.find(item => item.language === language && !item.aiTranslation && !item.machineTranslated);
    if (candidate) return {provider: captionProvider, language, subtitle: candidate, languageFallback: language !== preference};
  }
  for (const language of languages) {
    const candidate = candidatesByLanguage[language]?.find(item => item.language === language);
    if (candidate) return {provider: captionProvider, language, subtitle: candidate, languageFallback: language !== preference};
  }
  return null;
}
