"use client";

import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Server,
  SkipBack,
  SkipForward,
  Zap,
} from "lucide-react";
import Image from "next/image";

import { saveWatchHistory } from "@/utils/historyManager";
import { getProviderAvailability, type ProviderAvailability } from "@/lib/providerAvailability";
import { rankProviders } from "@/lib/providerRanking";
import { isVidukiAllServersFailed } from "@/lib/vidukiMessages";
import { clearPlaybackObserved, markPlaybackObserved } from "@/lib/playbackSignal";
import { useLanguage } from "@/context/LanguageContext";
import {
  PREFERRED_SERVER_STORAGE_KEY,
  SBNET_VF_NAME,
  SBNET_VOSTFR_NAME,
  STORABLE_SERVERS,
  buildProviderUrl,
  getMessageOrigins,
  getProvider,
  isStorableServer,
  type ProviderIconKey,
  type ProviderWarningKey,
} from "@/lib/providers";
import {
  defaultProviderName,
  deriveContentClass,
  nextProviderName,
  offeredProviderNames,
  roleOf,
  sibnetOrder,
  type StrategyContext,
} from "@/lib/playerStrategy";
import {
  createInitialPlayerState,
  isHardFailure,
  playerReducer,
  resolveStoredProvider,
} from "@/lib/playerState";
import {
  observePosition,
  parsePlaybackProgress,
  slotKey,
  type SnapshotCursor,
} from "@/lib/playerMessages";

interface VideoPlayerProps {
  id: string;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
  title?: string;
  originalTitle?: string;
  /**
   * TMDB's `original_language` for this title. Feeds
   * lib/playerStrategy.deriveContentClass, which decides which source a viewer is
   * given: Korean drama and anime get a different first choice from a Western
   * film, and that difference is measured rather than assumed (see that module).
   *
   * Optional, and its absence is safe — a missing value falls through to the
   * generic class for the media type rather than being guessed at.
   */
  originalLanguage?: string;
  year?: string;
  /**
   * TMDB genre ids. Only the Animation id is read, to tell anime from
   * live-action. Both call sites already passed this; the component did not
   * previously read it.
   */
  genres?: { id: number; name: string }[];
  posterPath?: string;
  hasNext?: boolean;
  hasPrev?: boolean;
  onNext?: () => void;
  onPrev?: () => void;
}

/**
 * Resolves a provider's icon IDENTITY — declared in lib/providers.ts, one place
 * per provider — to a concrete icon component.
 *
 * This replaced a `Record<string, React.ElementType>` keyed by DISPLAY NAME. That
 * version could not fail loudly: renaming a provider in the registry left this map
 * pointing at the old name, the lookup returned undefined, and the `?? Server`
 * fallback hid it. Worse, identity lived in two places — the registry and this
 * component — so the two could disagree with nothing to detect it. The key type
 * is now `ProviderIconKey` and the Record is exhaustive, so a provider whose
 * iconKey is missing from this map is a COMPILE ERROR on the line below rather
 * than a silently wrong icon at runtime.
 */
const PROVIDER_ICON_COMPONENTS: Record<ProviderIconKey, React.ElementType> = {
  globe: Globe,
  server: Server,
  zap: Zap,
};

/**
 * How long we wait for the iframe document itself before calling it a failure.
 * Generous: several of these providers are slow, and a premature error panel is
 * worse than a spinner.
 */
const IFRAME_LOAD_TIMEOUT_MS = 20000;

/**
 * After the document loaded, how long we wait for evidence of actual playback
 * before showing a NON-BLOCKING notice. The iframe stays mounted while the
 * notice is up: it may well be playing, we simply cannot observe it.
 */
const PLAYBACK_VERIFY_TIMEOUT_MS = 15000;

const WATCH_PROGRESS_THROTTLE_MS = 5000;

/**
 * Upper bound on the Sibnet scrape. Both requests were previously unbounded, and
 * the loading flag they set is the only gate on the "no source at all" branch —
 * so a hanging scrape left the player with no URL, no watchdog (it deliberately
 * skips when there is no URL) and no error panel.
 */
const SBNET_FETCH_TIMEOUT_MS = 8000;

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  id,
  type,
  season,
  episode,
  title,
  originalTitle,
  originalLanguage,
  posterPath,
  year,
  genres,
  hasNext,
  hasPrev,
  onNext,
  onPrev,
}) => {
  const { t, language } = useLanguage();
  const [providerLanguages, setProviderLanguages] = useState<Record<string, ProviderAvailability>>({});
  const [providerLanguagesLoading, setProviderLanguagesLoading] = useState(true);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [sourceLanguage, setSourceLanguage] = useState<"fr" | "vostfr" | "original">("fr");
  useEffect(() => {
    let cancelled = false;
    setProviderLanguages({});
    setProviderLanguagesLoading(true);
    const media = {type, id, season, episode};
    Promise.all([getProviderAvailability("moviez", media), getProviderAvailability("anicloud", media), getProviderAvailability("frembed", media)]).then(results => {
      if (!cancelled) {
        setProviderLanguages(Object.fromEntries(results.map(result => [result.providerId, result])));
        setProviderLanguagesLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [id, type, season, episode]);

  /**
   * Resolves a provider's declared caveat to its user-facing text.
   *
   * Exhaustive by type, the same way PROVIDER_ICON_COMPONENTS is: adding a
   * ProviderWarningKey in the registry is a compile error here until its text is
   * supplied. The previous expression tested only `provider.warningKey ?` and
   * then rendered t.details.disableAdblock for ANY caveat, discarding the value
   * it had just read — so the first provider to declare a different caveat would
   * have shown an adblock tooltip about something else entirely.
   */
  const providerWarningText = (key: ProviderWarningKey): string => {
    switch (key) {
      case "disableAdblock":
        return t.details.disableAdblock;
    }
  };

  const [requestStatus, setRequestStatus] = useState<
    "idle" | "loading" | "success" | "already_requested" | "error"
  >("idle");

  const [sibnetVfUrl, setSibnetVfUrl] = useState<string | null>(null);
  const [sibnetVostfrUrl, setSibnetVostfrUrl] = useState<string | null>(null);
  const [isSibnetLoading, setIsSibnetLoading] = useState(false);

  /**
   * WHICH KIND OF CONTENT THIS IS, and therefore which sources are offered in
   * which order. Derived from TMDB facts — `original_language` and the Animation
   * genre — and never from a provider's own category labels or a "VF" title.
   * The measurements behind each order are in lib/playerStrategy.ts.
   *
   * Computed from props only, so it cannot depend on anything asynchronous and
   * the first client render cannot disagree with the server's.
   */
  const genreIdsKey = (genres ?? []).map((genre) => genre.id).join(",");

  const contentClass = useMemo(
    () =>
      deriveContentClass({
        type,
        originalLanguage,
        // Rebuilt from the joined key rather than read from `genres` directly, so
        // this memo's dependency is a primitive. A parent that builds `genres`
        // inline hands us a new array identity every render carrying the same
        // ids; an identity-sensitive dependency would invalidate the memo, which
        // would invalidate `strategy` below, which would re-run the resolution
        // effect on every render — clearing the Sibnet URLs and re-arming the load
        // timeout continuously. Comparing the ids as a string makes that
        // impossible.
        genreIds: genreIdsKey === "" ? [] : genreIdsKey.split(",").map(Number),
      }),
    [type, originalLanguage, genreIdsKey],
  );

  /**
   * The strategy input, in one object. `specials` is TMDB season 0, where the
   * choice of provider materially matters: one measured provider resolves a
   * special to the CORRECT episode and the others silently substitute S1E1, and
   * nothing in the UI would reveal the substitution.
   */
  const strategy = useMemo<StrategyContext>(
    () => ({ contentClass, specials: season === 0 }),
    [contentClass, season],
  );

  const providerGroups = useMemo(() => {
    const names = offeredProviderNames(strategy).filter(name => getProvider(name));
    const ranked = rankProviders(names.map(name => {
      const definition = getProvider(name)!;
      const availabilityId = name === "Moviez" ? "moviez" : name === "AniCloud" ? "anicloud" : name === "Frembed" ? "frembed" : null;
      const data = availabilityId ? providerLanguages[availabilityId] : undefined;
      const observed = definition.capabilities.playbackObserved;
      return {
        id: name,
        availability: data?.status ?? "UNKNOWN",
        language: data?.badge ?? (name === "Nyxora" ? "VF PRIORITAIRE" : "LANGUE NON VÉRIFIÉE"),
        reliability: observed === "yes" ? 0.85 : observed === "no" ? 0 : null,
        latencyMs: null,
      };
    }), sourceLanguage);
    const ordered = ranked.map(item => item.id);
    const badgeFor = (name: string) => {
      const availabilityId = name === "Moviez" ? "moviez" : name === "AniCloud" ? "anicloud" : name === "Frembed" ? "frembed" : null;
      return (availabilityId ? providerLanguages[availabilityId]?.badge : undefined) ?? (availabilityId && providerLanguagesLoading ? "VÉRIFICATION…" : name === "Nyxora" ? "VF PRIORITAIRE" : "LANGUE NON VÉRIFIÉE");
    };
    const recommendation = ranked.find(item => item.availabilityScore === 100 && item.languageScore === 100)?.id ?? null;
    const availabilityIdFor = (name: string) => name === "Moviez" ? "moviez" : name === "AniCloud" ? "anicloud" : name === "Frembed" ? "frembed" : null;
    const visibleNames = ordered.filter(name => {
      const availabilityId = availabilityIdFor(name);
      return !availabilityId || providerLanguages[availabilityId]?.status !== "UNAVAILABLE";
    });
    const groups = [
      {id: "recommended", title: t.details.providerRecommended, names: recommendation && visibleNames.includes(recommendation) ? [recommendation] : []},
      {id: "available", title: t.details.providersAvailable, names: visibleNames.filter(name => name !== recommendation && providerLanguages[availabilityIdFor(name) ?? ""]?.status === "AVAILABLE")},
      {id: "unknown", title: t.details.providersLanguageUnknown, names: visibleNames.filter(name => name !== recommendation && providerLanguages[availabilityIdFor(name) ?? ""]?.status !== "AVAILABLE")},
    ].filter(group => group.names.length > 0);
    return {groups, recommended: recommendation};
  }, [strategy, providerLanguages, providerLanguagesLoading, sourceLanguage, t.details.providerRecommended, t.details.providersAvailable, t.details.providersLanguageUnknown]);

  /**
   * Server selection, phase and attempt all live in one reducer, because four
   * writers used to race on them (probe result, stored preference, manual click,
   * watchdog). The reducer is the only place that decides, and it enforces:
   * a manual choice is never overwritten by an automatic one.
   *
   * The initial value is the content class's PRIMARY provider rather than one
   * fixed name, so a first-time visitor's first frame is the source with the
   * best measured record for THIS kind of content. It stays deterministic
   * because it derives from props, so server and client first render agree; the
   * stored preference is applied in an effect below.
   */
  const [player, dispatch] = useReducer(
    playerReducer,
    defaultProviderName(strategy),
    createInitialPlayerState,
  );

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const serverRef = useRef(player.server);
  const lastSaveTime = useRef(0);
  const playbackObservedRef = useRef(false);
  const [playbackObserved, setPlaybackObserved] = useState(false);

  /**
   * The last SNAPSHOT reading of a slot, so the next one can be compared to it.
   *
   * See `isSnapshotAdvance` in lib/playerMessages.ts for why a snapshot needs a
   * predecessor before it counts as anything. Measured on production on
   * 2026-09-22: on `/movie/969681`, `localStorage.watch_history` was cleared to
   * `null` and the VidLink source was selected with no other interaction, and
   * `{timestamp: 0, duration: 8678, provider: "VidLink"}` came back — then kept
   * being rewritten while nothing played. The movie page has no writer of its
   * own, and the only position-carrying shape VidLink sent in that session (25
   * messages, every shape enumerated) was `MEDIA_DATA`, its stored snapshot. The
   * mount snapshot was being read as playback.
   *
   * Held per attempt rather than for the component's lifetime: it is reset
   * wherever `playbackObservedRef` is, so a retry, a provider change or an
   * episode change starts again with no predecessor and therefore no evidence.
   */
  const snapshotCursorRef = useRef<SnapshotCursor | null>(null);

  /**
   * The unverified-playback notice is advisory, so it must also be dismissible.
   *
   * No provider has been OBSERVED emitting a verifiable position, so the notice
   * is expected on every load; without a way to close it, it would stay pinned
   * over the video for the rest of the session, sitting above the provider's own
   * controls.
   *
   * (This previously read "no currently selectable provider has a verified
   * message origin", which the registry contradicts: Frembed declares one in
   * `messageOrigins`. That allowlist exists so a REAL position can be trusted if
   * one is ever emitted; what is absent is the observation, not the origin.)
   */
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  useEffect(() => {
    serverRef.current = player.server;
  }, [player.server]);

  const resetPlaybackObservation = useCallback(() => {
    playbackObservedRef.current = false;
    setPlaybackObserved(false);
    // ── AND THE PAGE-LEVEL FACT, which used to outlive the attempt ──────────
    //
    // `lib/playbackSignal.ts` holds one Set for the whole page session and
    // nothing ever removed a key from it, so once a title had played once, every
    // LATER attempt on that page — a retry, a source change, an episode change —
    // was "playback observed" to `WatchTimer` with no new signal at all. On a
    // series page that is not a corner case: `WatchTimer`'s interval is keyed on
    // `type:id`, which an episode change does not alter, so the timer kept
    // counting minutes for a frame that had reported nothing since the episode
    // changed. Withdrawing the fact here is what makes the module's own stated
    // intent ("minutes accrue only on providers that emit a verifiable
    // position") true of the current attempt rather than of the page's history:
    // a new frame earns the fact again, or does not get it.
    clearPlaybackObserved(type, id);
    // The snapshot cursor belongs to the attempt as well. A new frame has its
    // own history and no comparable predecessor, so the next snapshot it sends
    // is a baseline rather than evidence — which is the correct reading of a
    // provider that has just been mounted.
    snapshotCursorRef.current = null;
    // Dismissing the notice belongs to the attempt it was shown for, so a new
    // attempt (retry, server change, episode change) re-arms it.
    setNoticeDismissed(false);
    // `type`/`id` are the key of the fact being withdrawn, so this callback is
    // no longer identity-stable across titles. Every caller is already inside an
    // effect or handler that depends on them (`handleServerChange`, and the
    // resolve effect whose dep list carries `id`, `type` and this callback), so
    // nothing re-runs for a new reason.
  }, [type, id]);

  // ---------------------------------------------------------------------------
  // 1. Resolve the content source for this title/episode.
  //
  // This never asks a server whether a provider is "healthy". A datacenter fetch
  // of a third-party page is not evidence about a user's browser, and treating it
  // as evidence is what used to strand users on a wrong source. The stored
  // preference (or the default) is rendered immediately and the browser tries it.
  //
  // It also no longer reads /api/catalogue. That lookup existed to find a premium
  // (VOE / Dood) source and to prefer it over every real provider. The tier is
  // gone, and the URLs it returned were measured dead on production (voe.sx
  // answered 404), so the effect was defaulting first-time visitors onto a 404.
  // What remains is a synchronous decision — which is also why there is no longer
  // a "resolving" overlay for playback to wait behind.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    // Reset everything that belongs to the previous title/episode, so nothing
    // leaks across (this includes the Sibnet URLs, which previously survived an
    // episode change and pointed at the previous episode).
    setSibnetVfUrl(null);
    setSibnetVostfrUrl(null);
    setRequestStatus("idle");
    resetPlaybackObservation();
    // The progress throttle is component-lifetime, so without this the first
    // real position of a new title/episode can be swallowed by a save belonging
    // to the previous one.
    lastSaveTime.current = 0;

    // Back to LOADING for the new title/episode. Keeps the user's server, but
    // re-arms the load timeout.
    dispatch({ type: "RETRY" });

    // Validate the stored preference. An unknown value is ignored, removed, and
    // the default is used — the audit found the raw string being trusted, which
    // produced a blank player with no fallback.
    let stored: string | null = null;
    try {
      stored = typeof window !== "undefined" ? window.localStorage.getItem(PREFERRED_SERVER_STORAGE_KEY) : null;
    } catch {
      stored = null; // storage can be unavailable (private mode, blocked cookies)
    }
    const hadStored = typeof stored === "string" && stored.trim() !== "";
    const { server: preferred, invalid } = resolveStoredProvider(
      stored,
      STORABLE_SERVERS,
      defaultProviderName(strategy),
    );
    if (invalid && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(PREFERRED_SERVER_STORAGE_KEY);
      } catch {
        /* nothing to do */
      }
    }

    // ONE dispatch, and the reducer makes the rest safe.
    //
    // A stored choice wins outright, whatever kind of content this is: that is
    // the manual-authority invariant, and it is why a returning user's pick
    // follows them across every title. With nothing stored, the content class's
    // PRIMARY provider is proposed instead.
    //
    // This used to be conditional — dispatch only when something was stored —
    // because dispatching a single FIXED default would have dragged the user back
    // to that one provider on every episode change. A class-aware default removes
    // that hazard: `SELECT_AUTO` returns the state untouched when the proposed
    // server is the one already playing, and untouched again when the current
    // selection is manual. So the only time this dispatch has any effect is when
    // the recommendation genuinely differs from what is playing, which is exactly
    // when it should — and it still cannot displace a manual choice, on this
    // render or any later one.
    dispatch({
      type: "SELECT_AUTO",
      server: hadStored ? preferred : defaultProviderName(strategy),
    });

  }, [id, type, season, episode, strategy, resetPlaybackObservation]);

  // ---------------------------------------------------------------------------
  // 2. Sibnet URLs (a scrape of our own API, not a third-party iframe probe).
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const searchTitle = title || originalTitle;

    // Clear the previous title's URLs as this fetch starts. This previously
    // lived only in effect 1, which does not depend on the title — so a change
    // to title/originalTitle alone left the previous episode's Sibnet source
    // live and selectable while the new one was still in flight.
    setSibnetVfUrl(null);
    setSibnetVostfrUrl(null);

    if (!searchTitle) {
      // Never leave the loading flag armed on an early return. It is the only
      // gate on the "no source at all" branch, and the load watchdog skips when
      // there is no URL, so a stuck flag produced a player box with no spinner,
      // no error and no recovery action.
      setIsSibnetLoading(false);
      return;
    }

    let isMounted = true;
    let settled = false;
    setIsSibnetLoading(true);

    // Bounded, and aborted on cleanup, so a hanging scrape can neither pin the
    // loading flag forever nor settle into an unmounted component.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SBNET_FETCH_TIMEOUT_MS);

    const originalTitleParam =
      originalTitle && originalTitle !== searchTitle
        ? `&originalTitle=${encodeURIComponent(originalTitle)}`
        : "";

    Promise.all([
      fetch(
        `/api/sibnet?title=${encodeURIComponent(searchTitle)}${originalTitleParam}&type=${type}&season=${season ?? 1}&episode=${episode || 1}&lang=VF`,
        { signal: controller.signal },
      )
        .then((r) => r.json())
        .catch(() => ({ found: false })),
      fetch(
        `/api/sibnet?title=${encodeURIComponent(searchTitle)}${originalTitleParam}&type=${type}&season=${season ?? 1}&episode=${episode || 1}&lang=VOSTFR`,
        { signal: controller.signal },
      )
        .then((r) => r.json())
        .catch(() => ({ found: false })),
    ])
      .then(([vf, vostfr]) => {
        if (!isMounted) return;
        settled = true;
        if (vf?.found) setSibnetVfUrl(vf.embed_url);
        if (vostfr?.found) setSibnetVostfrUrl(vostfr.embed_url);
        setIsSibnetLoading(false);
      })
      .finally(() => {
        // Settled-but-empty is "resolved", not "still loading": whether the
        // scrape found anything, this attempt is over.
        if (isMounted && !settled) setIsSibnetLoading(false);
        clearTimeout(timeout);
      });

    return () => {
      isMounted = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [id, type, title, originalTitle, season, episode]);

  // ---------------------------------------------------------------------------
  // 3. The resolved iframe URL. Built only from our own provider list.
  // ---------------------------------------------------------------------------
  const videoUrl = useMemo(() => {
    if (player.server === SBNET_VF_NAME) return sibnetVfUrl || "";
    if (player.server === SBNET_VOSTFR_NAME) return sibnetVostfrUrl || "";
    return buildProviderUrl(player.server, { type, id, season, episode }) ?? "";
  }, [player.server, sibnetVfUrl, sibnetVostfrUrl, type, id, season, episode]);

  // ---------------------------------------------------------------------------
  // 4. Timers. Both are armed by the phase and cleaned up by React, so no timer
  //    outlives the state it belongs to.
  // ---------------------------------------------------------------------------

  // Nothing loaded within the window: this is a real, reportable failure.
  useEffect(() => {
    if (player.phase !== "LOADING") return;
    if (!videoUrl) return; // no URL to load; handled as UNAVAILABLE below
    // The clock starts with the frame, which is now mounted on the same render
    // that produces a URL — there is no resolving overlay for it to wait behind.
    const timer = setTimeout(() => dispatch({ type: "LOAD_TIMEOUT" }), IFRAME_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [player.phase, player.attempt, player.server, videoUrl]);

  // The document loaded but nothing observable arrived: advisory only, and the
  // iframe stays mounted.
  useEffect(() => {
    if (player.phase !== "IFRAME_LOADED_PLAYBACK_UNKNOWN") return;
    if (playbackObserved) return;
    const timer = setTimeout(
      () => dispatch({ type: "PLAYBACK_UNVERIFIED_TIMEOUT" }),
      PLAYBACK_VERIFY_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [player.phase, player.attempt, player.server, playbackObserved]);

  // There is no source to load at all (Sibnet returned nothing, or the selected
  // server produced no URL). Distinct from a load failure: the iframe never
  // existed.
  useEffect(() => {
    // Idempotence is enforced by the reducer as well, but the guard is stated
    // here so the invariant is visible where the dispatch is made: once
    // UNAVAILABLE, this effect has nothing left to say.
    if (player.phase === "UNAVAILABLE") return;
    if (videoUrl) return;
    if (isSibnetLoading) return;
    dispatch({ type: "MARK_UNAVAILABLE" });
  }, [videoUrl, isSibnetLoading, player.server, player.phase]);

  // 4b. A source became resolvable AFTER we declared UNAVAILABLE: resume.
  //
  // Measured failure this prevents: on an episode change the Sibnet scrape can
  // still be in flight when UNAVAILABLE is declared, and the later arrival of a
  // URL then left the phase terminal while a working URL existed — the dispatch
  // that names the server already selected is a NO-OP (playerState.ts:87). The
  // render branch below tests the phase BEFORE the URL, so the iframe would never
  // be mounted and the user would be told the content was still being encoded.
  //
  // Terminates immediately: RETRY moves the phase off UNAVAILABLE, which is this
  // effect's own guard, so it cannot dispatch twice. It also cannot fight the
  // effect above, which returns early whenever a URL exists.
  useEffect(() => {
    if (player.phase !== "UNAVAILABLE") return;
    if (!videoUrl) return;
    dispatch({ type: "RETRY" });
  }, [player.phase, videoUrl]);

  // ---------------------------------------------------------------------------
  // 5. Watch progress from providers.
  //
  // One listener for the component's lifetime, removed on unmount. Every message
  // is validated (origin allowlist, sender identity, payload shape, finite and
  // consistent numbers) before anything is stored, so a third-party frame cannot
  // write into a user's history. Nothing is stored for a provider that never
  // emits a verifiable position — which is the case for Frembed today, and the
  // UI is honest about that rather than inventing a position.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Viduki's documented failure signal is accepted only from its exact
      // origin, active frame, and matching media/episode tuple.
      if (serverRef.current === "Viduki" && isVidukiAllServersFailed(event.origin, event.data, {type, id, season, episode})) {
        const next = nextProviderName("Viduki", strategy);
        if (next && next !== "Viduki") handleServerChange(next);
        return;
      }
      if (!title) return;

      const progress = parsePlaybackProgress(event.data, {
        origin: event.origin,
        source: event.source,
        // Captured at event time. The reducer remounts the iframe on server /
        // episode / retry changes, so a stale frame no longer matches.
        expectedSource: iframeRef.current?.contentWindow ?? null,
        allowedOrigins: getMessageOrigins(serverRef.current),
        // The id and the episode we ASKED FOR, so a `MEDIA_DATA` envelope —
        // which is keyed by media id and carries a per-episode map — can be
        // resolved to the entry that belongs to this page. Without these the
        // parser rejects `MEDIA_DATA` rather than guessing which entry in the
        // payload refers to what we mounted.
        mediaId: String(id),
        season: typeof season === "number" ? season : null,
        episode: typeof episode === "number" ? episode : null,
      });

      // Silent rejection: unknown senders get no response of any kind.
      if (!progress) return;

      // -----------------------------------------------------------------------
      // SNAPSHOT ≠ PLAYBACK EVENT.
      //
      // A `MEDIA_DATA` envelope is the provider's stored state re-sent on a
      // timer, so it describes what the provider REMEMBERS, not what is
      // happening. Two measurements make that concrete rather than theoretical:
      // it repeats roughly every 2000 ms while the player lives, and at mount it
      // carries whatever the provider last stored for the title — a remembered
      // position, or `watched: 0` for a title it does not know.
      //
      // `timeupdate` was the intended counter-evidence, and it was measured
      // instead of assumed: across 25 messages from VidLink on production, in
      // every state reachable, NO `timeupdate` shape ever arrived (neither
      // `event === "timeupdate"` nor `type === "timeupdate"`). So gating on a
      // live event alone would mean the only provider that reports a position
      // at all could never mark playback, and watch time would be permanently
      // zero for it. What is actually available is MOVEMENT: a stored value
      // cannot advance on its own, so two consecutive readings of the same slot
      // with the later strictly greater is viewing having advanced between them.
      //
      // The cursor is updated on EVERY accepted snapshot, including the ones
      // that do not count — a baseline is exactly what the next reading needs to
      // be compared against.
      // -----------------------------------------------------------------------
      const observation = observePosition(
        progress,
        snapshotCursorRef.current,
        slotKey(type, id, season ?? null, episode ?? null),
      );
      snapshotCursorRef.current = observation.cursor;

      // A snapshot that has not moved is the provider repeating its memory: it
      // is neither evidence of playback (§13) nor a position worth storing
      // (§4 forbids recording 0:00 because a screen was opened).
      if (!observation.countsAsPlayback) return;

      if (!playbackObservedRef.current) {
        playbackObservedRef.current = true;
        setPlaybackObserved(true);
        // Publish the fact for the rest of the page. WatchTimer uses it to
        // decide whether a minute of this visit counts as viewing; without it
        // the timer was counting page-presence and calling it watch time.
        // Reached only here — after a position has passed every validation
        // check — so nothing downstream can learn "playback" from an iframe
        // load, a mounted player, or a clock.
        markPlaybackObserved(type, id);
      }

      const now = Date.now();
      if (now - lastSaveTime.current <= WATCH_PROGRESS_THROTTLE_MS) return;
      lastSaveTime.current = now;

      // saveWatchHistory writes to localStorage unguarded, and this runs inside
      // a window message handler: in a browser with storage blocked, an
      // uncaught throw here would surface as an error in event dispatch. The
      // position is still validated either way — this only covers persistence.
      try {
        saveWatchHistory({
          id,
          type,
          title,
          poster_path: posterPath || "",
          season,
          episode,
          provider: serverRef.current,
          last_watched: now,
          timestamp: progress.currentTime,
          duration: progress.duration,
        });
      } catch (error) {
        console.error("[VideoPlayer] could not persist watch progress", error);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  // handleServerChange is declared below; the listener is rebuilt on media changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, type, title, posterPath, season, episode, strategy]);

  // ---------------------------------------------------------------------------
  // 6. User actions.
  // ---------------------------------------------------------------------------

  /** Manual selection. Validated, persisted, and authoritative from now on. */
  const handleServerChange = useCallback(
    (serverName: string) => {
      // Never select or persist a name we cannot resolve to a real source.
      if (!isStorableServer(serverName)) return;
      dispatch({ type: "SELECT_MANUAL", server: serverName });
      setSourcesOpen(false);
      setRequestStatus("idle");
      resetPlaybackObservation();
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(PREFERRED_SERVER_STORAGE_KEY, serverName);
        } catch {
          /* storage unavailable; the choice still applies to this session */
        }
      }
    },
    [resetPlaybackObservation],
  );

  const handleRequestFilm = async () => {
    setRequestStatus("loading");
    try {
      const res = await fetch("/api/film-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tmdb_id: id, title, year, type, season, episode }),
      });

      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (res.ok) {
        const data = await res.json();
        if (data.status === "requested") setRequestStatus("success");
        // `already_available` used to be handled here too. The route no longer
        // emits it: it was derived from the retired VOE/Dood catalogue and it
        // suppressed the request instead of queueing it, so a user could be told
        // their title was already available when nothing could play it. The only
        // remaining "we already have this" answer is the honest one, decided
        // against the request queue: somebody has already asked.
        else if (data.status === "already_requested") {
          setRequestStatus("already_requested");
        } else setRequestStatus("error");
      } else {
        setRequestStatus("error");
      }
    } catch {
      setRequestStatus("error");
    }
  };

  /**
   * The provider offered when the current one fails.
   *
   * Walks the class's OFFERED order — the automatic sources in strategy order,
   * then the manual-only ones — instead of the registry's array order. The
   * previous version indexed PROVIDERS directly and wrapped with
   * `% names.length`, which had two consequences worth naming: a Sibnet failure
   * fell to Frembed regardless of what kind of content was playing, and the source
   * after the last provider was the first provider again, so the sequence a user
   * could step through bore no relation to which source was measured to work for
   * the title in front of them.
   *
   * Wrapping is deliberate HERE. This is a manual action — the user pressed
   * "change source" — and repeated presses must always land somewhere new.
   * Nothing calls this on a timer, so there is no retry loop to bound.
   */
  const nextServerName = useMemo(
    () => nextProviderName(player.server, strategy),
    [player.server, strategy],
  );

  /*
    The label inside the LOADING overlay. That overlay is the only consumer
    (see the `player.phase === "LOADING"` guard on the block that renders it), so
    this describes the frame's load and nothing else.

    Two corrections are folded in here, both of them removed claims:

     - The copy was "Recherche du meilleur serveur..." — a server search and
       comparison. No such thing happens: the effect above resolves the source
       SYNCHRONOUSLY from the stored preference, and its own comment says there
       is no resolving step for playback to wait behind. What is in flight is the
       iframe's document load.
     - The second branch labelled `IFRAME_LOADED_PLAYBACK_UNKNOWN` "Serveur lent
       détecté". It was UNREACHABLE — nothing rendered `phaseLabel` outside the
       LOADING branch — so it was never a status the user saw, and it asserted
       slowness that is never measured anywhere. Deleted rather than left in
       place as a latent false verdict, and `t.details.slowServerDetected` went
       with it. This corrects an earlier reading of this file that reported the
       string as a live defect.
  */
  const phaseLabel = t.details.loadingPlayer || "Chargement du lecteur...";

  return (
    <div className="moveo-active-player w-full max-w-6xl mx-auto mt-8 mb-16 px-4 md:px-0">
      {/* --- MOVEO PLAYER WRAPPER (DARK LUXURY) --- */}
      {/*
        The failure panels are `absolute inset-0` inside this box, so their
        available height IS the box height — and on a phone that height is small
        because `aspect-video` derives it from the width. Measured at a 390px
        viewport (EMULATED MOBILE): the box is 324x182, while the LOAD_FAILED
        panel's content needs 230px. The parent is `overflow-clip`, so the extra
        50px is not scrollable, it is unreachable: "Ouvrir dans un nouvel onglet"
        sat at top 189 -> bottom 231, i.e. entirely below the 182px edge and not
        clickable at all.

        So a hard failure is given room on small screens (`min-h`) and the panels
        are compacted below `sm:`. Desktop is untouched — `sm:min-h-0` restores
        the aspect ratio exactly, and every compaction is behind an `sm:`
        override that reinstates the original value. Conditional because the
        ratio must stay intact while a player is mounted: stretching the box
        during playback would letterbox the video.
      */}
      <div
        className={`relative w-full aspect-video bg-black rounded-2xl overflow-clip shadow-[0_30px_60px_-15px_rgba(0,0,0,0.9)] border border-white/10 ring-1 ring-white/5 mb-6 group ${
          isHardFailure(player.phase) ? "min-h-[17rem] sm:min-h-0" : ""
        }`}
      >
        {/* Background Poster Blur (Subtle Luxury Effect) */}
        {posterPath && (
          <div className="absolute inset-0 z-0 pointer-events-none opacity-20 mix-blend-luminosity">
            <Image
              src={`https://image.tmdb.org/t/p/original${posterPath}`}
              alt="Background"
              fill
              unoptimized={true}
              className="object-cover blur-[100px] scale-110"
            />
          </div>
        )}

        <AnimatePresence mode="wait">
          {isHardFailure(player.phase) ? (
            player.phase === "UNAVAILABLE" ? (
              <motion.div
                key="source-unavailable"
                role="alert"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 overflow-y-auto bg-black/80 backdrop-blur-xl text-white text-center"
              >
                {/* Same safe-centering pattern as the load-failed panel: the note there explains why. */}
                <div className="flex min-h-full flex-col items-center justify-center p-4 sm:p-6">
                  <div className="w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-3 sm:mb-6 shrink-0">
                    <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white/50" />
                  </div>
                  <h3 className="text-base sm:text-lg font-light tracking-tight text-white mb-1.5 sm:mb-2">
                    {t.details.sourceUnavailable || "Source indisponible"}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/40 max-w-md mb-4 sm:mb-6 leading-relaxed">
                    {t.details.sourceUnavailableDesc ||
                      "Aucun flux n'a pu être résolu pour cette source. Choisis-en une autre ci-dessous."}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                    <button
                      onClick={() => handleServerChange(nextServerName)}
                      className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-deep)] shadow-[0_10px_28px_-12px_rgba(229,9,20,0.85)] text-xs sm:text-sm font-medium transition-all duration-300"
                    >
                      {t.details.changeServer || "Changer de source"}
                    </button>
                    {/*
                      Relocated from the removed premium panel, where this button
                      was the only way to ask for an encode. That panel was the
                      wrong home for it: it claimed "contenu en cours d'encodage"
                      for any title whose premium URL was missing — an explanation
                      the player itself documented as false — and it only appeared
                      for that one server. Requesting an encode belongs here, where
                      the honest condition is simply "no source resolved".
                      The same request is also offered by the movie page itself.
                    */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleRequestFilm}
                      disabled={requestStatus !== "idle"}
                      className={`px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-medium transition-all duration-300 ${
                        requestStatus === "success"
                          ? "bg-white/10 text-white border border-white/20"
                          : requestStatus === "already_requested"
                            ? "bg-white/10 text-white/70 border border-white/20"
                            : requestStatus === "error"
                              ? "bg-red-500/10 text-red-400 border border-red-500/20"
                              : "bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {requestStatus === "idle" && (
                        <>
                          <Database className="w-4 h-4" />{" "}
                          {t.details.requestEncoding || "Demander l'encodage prioritaire"}
                        </>
                      )}
                      {requestStatus === "loading" && (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />{" "}
                          {t.details.sending || "Envoi en cours..."}
                        </>
                      )}
                      {requestStatus === "success" && (
                        <>
                          <CheckCircle2 className="w-4 h-4" />{" "}
                          {t.details.requestSent || "Demande envoyée avec succès"}
                        </>
                      )}
                      {requestStatus === "already_requested" && (
                        <>
                          <CheckCircle2 className="w-4 h-4" />{" "}
                          {t.details.requestAlready || "Déjà dans la file d'attente"}
                        </>
                      )}
                      {requestStatus === "error" && (
                        <>
                          <AlertCircle className="w-4 h-4" />{" "}
                          {t.details.error || "Une erreur est survenue"}
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="load-failed"
                role="alert"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 overflow-y-auto bg-black/80 backdrop-blur-xl text-white text-center"
              >
                {/*
                  Safe centering: the column is centred while it fits, and this
                  container scrolls from the TOP when it does not. `justify-center`
                  on the scroll container itself does the opposite — centred
                  overflow lifts the first line above the scrollable origin, where
                  no amount of scrolling reaches it. The distinction is not
                  theoretical here: measured at a 390px viewport, this panel's
                  content is exactly 270px inside a 270px box, so the first longer
                  translation crosses that line.
                */}
                <div className="flex min-h-full flex-col items-center justify-center p-4 sm:p-6">
                  <div className="w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-3 sm:mb-6 shrink-0">
                    <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white/50" />
                  </div>
                  <h3 className="text-base sm:text-lg font-light tracking-tight text-white mb-1.5 sm:mb-2">
                    {t.details.playerNotResponding || "Le lecteur ne répond pas"}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/40 max-w-md mb-4 sm:mb-6 leading-relaxed">
                    {t.details.playerNotRespondingDesc ||
                      "Le lecteur n'a pas pu être chargé. Réessaie, ou choisis une autre source."}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                    <button
                      onClick={() => {
                        resetPlaybackObservation();
                        dispatch({ type: "RETRY" });
                      }}
                      className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-deep)] shadow-[0_10px_28px_-12px_rgba(229,9,20,0.85)] text-xs sm:text-sm font-medium transition-all duration-300 flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      {t.details.retry || "Réessayer"}
                    </button>
                    <button
                      onClick={() => handleServerChange(nextServerName)}
                      className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 text-xs sm:text-sm font-medium transition-all duration-300"
                    >
                      {t.details.changeServer || "Changer de source"}
                    </button>
                    {videoUrl && (
                      <a
                        href={videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 text-xs sm:text-sm font-medium transition-all duration-300 flex items-center gap-2"
                      >
                        {t.details.openInNewTab || "Ouvrir dans un nouvel onglet"}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          ) : videoUrl ? (
            <motion.div
              key="player"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="w-full h-full relative z-10"
            >
              {/*
                The iframe is mounted as soon as a URL exists, so onLoad can fire.
                LOADING is shown as an overlay on top of it rather than instead of
                it — replacing it would mean it never loads at all.

                `allow` is unchanged from the previous implementation and no
                sandbox is applied. The provider's own page requests
                `encrypted-media`; we do NOT delegate it, because the reachable
                player page contains no EME/Widevine/PlayReady usage and no
                MediaSource — so it is not verified as necessary. Delegating a
                permission we have not shown to be needed would widen what the
                frame may do for no reason.

                Note there is no `onLoad`-implies-playing here: a successful
                document load only tells us the frame loaded, never that video is
                playing, and the phase model says exactly that.
              */}
              {player.phase === "LOADING" && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black"
                >
                  <Loader2 className="w-6 h-6 text-white/30 animate-spin mb-4" />
                  <span className="text-[11px] uppercase tracking-widest text-white/30">
                    {phaseLabel}
                  </span>
                </div>
              )}

              {/*
                Advisory only, never a verdict, and deliberately not blocking: the
                document loaded, we simply cannot observe playback inside a
                cross-origin frame that emits no message we accept. The iframe
                stays mounted underneath.

                Layout is measured, not guessed. At a 390px viewport the previous
                single-row card overflowed itself by 66px (scrollWidth 360 vs
                clientWidth 294): the description wrapped to one or two words per
                line, "Changer de source" ran past the card edge, and the dismiss
                button occupied x=379..408 — 18 of its 29px outside a 390px
                viewport, so on a phone the notice could not be dismissed at all.
                Stacking below `sm:` and letting the actions wrap removes it.
              */}
              {player.playbackUnverified && !playbackObserved && !noticeDismissed && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 rounded-xl bg-black/80 backdrop-blur-md border border-white/10 text-white"
                >
                  <AlertCircle className="hidden sm:block w-4 h-4 text-white/50 shrink-0" />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-xs font-medium">
                      {t.details.playbackUnverified || "La vidéo ne démarre pas ?"}
                    </p>
                    <p className="text-[11px] text-white/40">
                      {t.details.playbackUnverifiedDesc ||
                        "Moveo ne peut pas vérifier la lecture dans ce lecteur externe."}
                    </p>
                  </div>
                  {/*
                    Both recovery actions are offered here, not just "change
                    source". Measured reason: a frame whose request fails at the
                    network level still fires onLoad (it commits an error page),
                    so this unverified state — not the LOAD_FAILED panel — is
                    what a user actually sees when a provider is unreachable.
                    Without Retry here, that user would have no way to re-attempt
                    the same source.
                  */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        resetPlaybackObservation();
                        dispatch({ type: "RETRY" });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium transition-all flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {t.details.retry || "Réessayer"}
                    </button>
                    <button
                      onClick={() => handleServerChange(nextServerName)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium transition-all"
                    >
                      {t.details.changeServer || "Changer de source"}
                    </button>
                    {/*
                      Dismissible because the notice is expected on every load:
                      no provider has been OBSERVED emitting a verifiable
                      position, so playback can never be "observed" here and the
                      notice would otherwise sit over the video indefinitely.
                    */}
                    <button
                      onClick={() => setNoticeDismissed(true)}
                      aria-label={t.details.closeNotice || "Fermer le message"}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium transition-all"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              <iframe
                ref={iframeRef}
                key={`${player.server}-${videoUrl}-${player.attempt}`}
                src={videoUrl}
                className="w-full h-full relative z-20"
                allowFullScreen
                allow="autoplay; fullscreen *; picture-in-picture *"
                title={`Lecteur vidéo — ${title || "Moveo"}`}
                onLoad={(event) => {
                  // Ignore a load from a frame we have already replaced: a retry
                  // re-keys this element, and accepting the old frame's load
                  // would mark the NEW attempt as loaded and suppress its
                  // watchdog.
                  if (event.currentTarget !== iframeRef.current) return;
                  dispatch({ type: "IFRAME_LOADED" });
                }}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* --- NAVIGATION DES ÉPISODES (Séries Uniquement) --- */}
      {type === "tv" && (
        <div className="flex items-center justify-between w-full mb-8 bg-black px-3 py-2.5 rounded-xl border border-white/5 shadow-inner">
          <motion.button
            whileHover={hasPrev ? { scale: 1.02, backgroundColor: "rgba(255,255,255,0.05)" } : {}}
            whileTap={hasPrev ? { scale: 0.98 } : {}}
            onClick={hasPrev ? onPrev : undefined}
            disabled={!hasPrev}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
              hasPrev ? "text-white cursor-pointer" : "text-white/20 cursor-not-allowed"
            }`}
          >
            <SkipBack className="w-4 h-4" />
            <span className="hidden sm:inline">{t.details.prevEpisode || "Épisode Précédent"}</span>
          </motion.button>

          <div className="text-xs sm:text-sm font-semibold text-white/40 tracking-widest uppercase">
            {t.details.season || "Saison"} {season} <span className="mx-2 text-white/20">•</span>{" "}
            {t.details.episode || "Épisode"} {episode}
          </div>

          <motion.button
            whileHover={hasNext ? { scale: 1.02, backgroundColor: "rgba(255,255,255,0.05)" } : {}}
            whileTap={hasNext ? { scale: 0.98 } : {}}
            onClick={hasNext ? onNext : undefined}
            disabled={!hasNext}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
              hasNext ? "text-white cursor-pointer" : "text-white/20 cursor-not-allowed"
            }`}
          >
            <span className="hidden sm:inline">{t.details.nextEpisode || "Épisode Suivant"}</span>
            <SkipForward className="w-4 h-4" />
          </motion.button>
        </div>
      )}

      {/* Unified source selector: compact current-source summary, details on demand. */}
      <section className="w-full rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.045] to-transparent p-3 sm:p-4" aria-label="Sources de lecture">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">{t.details.playbackSources}</p>
            <p className="mt-1 truncate text-sm font-semibold text-white">{player.server}</p>
            <p className="mt-0.5 text-xs text-white/45">{providerLanguagesLoading ? t.details.sourceDetailsLoading : providerLanguages[player.server.toLowerCase()]?.badge ?? t.details.languageUnknownForTitle}</p>
          </div>
          <button type="button" aria-expanded={sourcesOpen} aria-controls="moveo-source-options" onClick={() => setSourcesOpen(open => !open)} className="min-h-11 shrink-0 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
            {sourcesOpen ? (language === "en" ? "Close" : "Fermer") : t.details.changeReader}
          </button>
        </div>
        {sourcesOpen && <div id="moveo-source-options" className="mt-4 space-y-4 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="group" aria-label={t.details.languagePreference}>
              {([{id: "fr", label: "VF"}, {id: "vostfr", label: "VOSTFR"}, {id: "original", label: "VO"}] as const).map(option => <button key={option.id} type="button" aria-pressed={sourceLanguage === option.id} onClick={() => setSourceLanguage(option.id)} className={`min-h-10 rounded-full border px-3 text-[11px] font-bold tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${sourceLanguage === option.id ? "border-white/30 bg-[var(--accent)] text-white shadow-[0_8px_22px_-10px_rgba(229,9,20,0.8)]" : "border-white/10 bg-white/[0.03] text-white/65 hover:text-white"}`}>{option.label}</button>)}
            </div>
            {videoUrl && <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 px-2 text-xs text-white/50 transition hover:text-white"><span>{t.details.openInNewTab || "Ouvrir"}</span><ExternalLink className="h-3 w-3" /></a>}
          </div>
          <div className="bg-black/30 rounded-xl p-2 flex flex-wrap gap-2">
          {/*
            The two Sibnet variants, ORDERED by the viewer's language — see
            lib/playerStrategy.sibnetOrder. A French viewer sees VF first; everyone
            else sees VOSTFR first, because VOSTFR preserves the original audio
            track. Both are always offered and either is one click away.

            This ordering is a preference between two variants OF THE SAME SOURCE,
            and it is deliberately NOT a claim that the VF variant carries French
            audio for this title — the scrape decides that per title, and a variant
            it could not resolve still renders disabled below. Nothing here counts
            as French-language success.

            One map instead of two near-identical blocks, so the two buttons cannot
            drift apart in styling or behaviour.
          */}
          {(isSibnetLoading || sibnetVfUrl || sibnetVostfrUrl) && (
            <h4 className="w-full px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">{t.details.sibnetVariants}</h4>
          )}
          {sibnetOrder(language).map((name) => {
            const url = name === SBNET_VF_NAME ? sibnetVfUrl : sibnetVostfrUrl;
            const isActive = player.server === name;

            if (url || isSibnetLoading) {
              return (
                <button
                  key={name}
                  onClick={() => url && handleServerChange(name)}
                  disabled={!url}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-all duration-300 ${
                      isActive
                        ? "bg-white/10 text-white shadow-sm ring-1 ring-white/10"
                        : "bg-transparent text-white/40 hover:bg-white/5 hover:text-white/70"
                    } ${!url ? "opacity-50 cursor-wait" : ""}`}
                >
                  {isSibnetLoading && !url ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white/30" />
                  ) : (
                    <Globe
                      className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-white/30"}`}
                    />
                  )}
                  {name}
                </button>
              );
            }

            // A missing Sibnet variant is omitted from the public source list.
            return null;
          })}

          {providerGroups.groups.map((group, index) => {
            const theme = group.id === "fr-audio"
              ? {panel: "border-emerald-300/15 from-emerald-400/[0.09] to-emerald-300/[0.02]", icon: "bg-emerald-300/15 text-emerald-200", pip: "bg-emerald-300", label: "AUDIO FR"}
              : group.id === "fr-subs"
                ? {panel: "border-sky-300/15 from-sky-400/[0.09] to-sky-300/[0.02]", icon: "bg-sky-300/15 text-sky-200", pip: "bg-sky-300", label: "SOUS-TITRÉ"}
                : group.id === "original"
                  ? {panel: "border-violet-300/15 from-violet-400/[0.09] to-violet-300/[0.02]", icon: "bg-violet-300/15 text-violet-200", pip: "bg-violet-300", label: "ORIGINAL"}
                  : {panel: "border-white/10 from-white/[0.055] to-white/[0.015]", icon: "bg-white/10 text-white/60", pip: "bg-white/50", label: "AUTRES"};
            return (
            <section key={group.id} className={`w-full min-w-0 overflow-hidden rounded-2xl border bg-gradient-to-br p-3 sm:p-4 ${theme.panel}`}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h4 className="flex min-w-0 items-center gap-2.5 text-[11px] font-bold tracking-wide text-white/85 sm:text-xs">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm shadow-inner ${theme.icon}`}>
                    {group.id === "fr-audio" ? "🇫🇷" : group.id === "fr-subs" ? "CC" : group.id === "original" ? "◉" : "✦"}
                  </span>
                  <span className="truncate">{group.title}</span>
                </h4>
                <span className="shrink-0 rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] text-white/50">{group.names.length} {group.names.length === 1 ? t.details.providerCountOne : t.details.providerCountMany}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {group.names.map(name => {
                  const provider = getProvider(name);
                  if (!provider) return null;
                  const isActive = player.server === provider.name;
                  const Icon = PROVIDER_ICON_COMPONENTS[provider.iconKey];
                  const availabilityId = name === "Moviez" ? "moviez" : name === "AniCloud" ? "anicloud" : name === "Frembed" ? "frembed" : null;
                  const result = availabilityId ? providerLanguages[availabilityId] : undefined;
                  const badge = result?.badge ?? (availabilityId && providerLanguagesLoading ? "VÉRIFICATION…" : name === "Nyxora" ? "VF PRIORITAIRE" : "LANGUE NON VÉRIFIÉE");
                  const confirmedFrench = badge === "FRANÇAIS" || badge === "TRUEFRENCH";
                  const badgeStyle = confirmedFrench
                    ? "border-emerald-300/20 bg-gradient-to-r from-emerald-300/15 to-teal-300/10 text-emerald-100 shadow-[0_0_14px_rgba(52,211,153,0.08)]"
                    : badge === "VOSTFR" || badge === "SOUS-TITRES FR"
                      ? "border-sky-300/20 bg-gradient-to-r from-sky-300/15 to-cyan-300/10 text-sky-100"
                      : badge === "VO"
                        ? "border-violet-300/20 bg-gradient-to-r from-violet-300/15 to-fuchsia-300/10 text-violet-100"
                        : "border-white/10 bg-white/[0.055] text-white/55";
                  const canRecommend = name === providerGroups.recommended;
                  return (
                    <button
                      key={provider.name}
                      onClick={() => handleServerChange(provider.name)}
                      data-role={roleOf(provider.name, strategy)}
                      data-language={badge}
                      aria-pressed={isActive}
                      title={provider.warningKey ? providerWarningText(provider.warningKey) : `${badge}. ${result?.status === "AVAILABLE" ? t.details.providerAvailabilityTitle : result?.status === "UNAVAILABLE" ? t.details.providerNotReportedTitle : t.details.providerAvailabilityUnknown}`}
                      className={`group flex min-h-12 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all duration-200 sm:px-4 ${
                        isActive
                          ? "border-white/25 bg-white/10 text-white shadow-[0_0_20px_rgba(255,255,255,0.06)]"
                          : "border-white/5 bg-white/[0.02] text-white/65 hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-white" : "text-white/40"}`} />
                      <span>{provider.name}</span>
                      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[9px] font-bold tracking-[0.08em] ${badgeStyle}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${confirmedFrench ? "bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" : badge === "VOSTFR" || badge === "SOUS-TITRES FR" ? "bg-sky-300" : badge === "VO" ? "bg-violet-300" : "bg-white/35"}`} />
                        {badge}
                      </span>
                      {result?.status === "AVAILABLE" && <span className="text-[9px] text-emerald-200/75">{t.details.providerAvailable}</span>}
                      {result?.status === "UNAVAILABLE" && <span className="text-[9px] text-white/35">{t.details.providerNotReported}</span>}
                      {name === "AniCloud" && result?.readerCount !== undefined && <span className="text-[9px] text-white/40">{result.readerCount} {t.details.providerReaderCount}</span>}
                      {canRecommend && <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-200/25 bg-gradient-to-r from-amber-300/20 to-orange-300/10 px-2.5 py-1 text-[9px] font-bold tracking-wide text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.1)]"><span>✦</span> {t.details.providerFirstTry}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          );
          })}
          </div>
          <p className="px-1 text-[10px] leading-relaxed text-white/35">
            {t.details.providerLanguageNotice}
          </p>
        </div>}
      </section>
    </div>
  );
};

export default VideoPlayer;
