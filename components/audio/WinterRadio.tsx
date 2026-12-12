"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { soundtrack, type TrackState } from "@/components/audio/winterSoundtrack";
import { useLanguage } from "@/context/LanguageContext";

/**
 * MOVEO WINTER RADIO — contrôleur discret de la bande-son de saison.
 *
 * Aucune intervention exigée : au chargement, le lecteur tente de démarrer la
 * musique ; si le navigateur refuse l'autoplay, le premier geste naturel
 * (clic / touche) lance la piste sans bouton musical particulier. La
 * préférence (activée par défaut) et le volume sont mémorisés. Un observateur
 * coupe la musique dès qu'un lecteur vidéo apparaît (film, bande-annonce) et
 * la restaure à la fermeture. Le widget est fixe, hors du chemin des
 * contrôles de streaming, entièrement au clavier.
 */

const subscribe = (fn: () => void) => soundtrack.subscribe(fn);
const readState = (): TrackState => soundtrack.state;
const readServer = (): TrackState => "idle";
const readVol = () => soundtrack.vol;
const readEnabled = () => soundtrack.enabled;

const subscribeSeasonal = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readSeasonal = () => document.documentElement.classList.contains("is-seasonal");

/** Abonnement sans effet : premier rendu client après hydration = false → true. */
const subscribeMounted = () => () => {};
const readMounted = () => true;
const readMountedServer = () => false;

/** Présence d'un lecteur vidéo sur la page (iframe ou élément natif). */
function playbackPresent(): boolean {
  return (
    document.querySelector(
      'video, iframe[src*="youtube"], iframe[src*="youtu.be"], iframe[src*="sibnet"], iframe[src*="player.vimeo"]',
    ) !== null
  );
}

export default function WinterRadio() {
  const state = useSyncExternalStore(subscribe, readState, readServer);
  const mounted = useSyncExternalStore(subscribeMounted, readMounted, readMountedServer);
  const seasonal = useSyncExternalStore(subscribeSeasonal, readSeasonal, () => false);
  const vol = useSyncExternalStore(subscribe, readVol, readVol);
  const enabled = useSyncExternalStore(subscribe, readEnabled, readEnabled);
  const { language } = useLanguage();
  const isFr = language === "fr";

  useEffect(() => {
    soundtrack.installDebugHandle();

    // Tentative immédiate : lecture si autorisée, sinon premier geste naturel.
    soundtrack.attemptAutoStart();

    const onVis = () => soundtrack.handleVisibility();
    document.addEventListener("visibilitychange", onVis);

    // Garde-film : un lecteur qui apparaît met la musique en sourdine.
    let guard = 0;
    const syncPlayback = () => {
      window.clearTimeout(guard);
      guard = window.setTimeout(() => {
        if (playbackPresent()) soundtrack.suppress();
        else soundtrack.unsuppress();
      }, 60);
    };
    syncPlayback();
    const observer = new MutationObserver(syncPlayback);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      observer.disconnect();
      window.clearTimeout(guard);
    };
  }, []);

  if (!mounted || !seasonal) return null;

  const playing = state === "playing";
  const muted = vol === 0;
  const trackTitle = isFr ? "Neige sur pellicule" : "Snow on Film";
  const label = isFr ? "Moveo Winter Radio" : "Moveo Winter Radio";

  return (
    <div className="mv-radio" role="region" aria-label={label}>
      <div className="mv-radio-pill">
        <button
          type="button"
          className="mv-radio-play"
          onClick={() => soundtrack.toggle()}
          aria-pressed={playing}
          aria-label={
            playing
              ? isFr
                ? "Mettre la musique en pause"
                : "Pause the music"
              : isFr
                ? "Lire la musique de Noël"
                : "Play the Christmas music"
          }
          title={
            playing
              ? isFr
                ? "Pause"
                : "Pause"
              : isFr
                ? "Lire"
                : "Play"
          }
        >
          {playing ? <Pause size={15} strokeWidth={2.2} /> : <Play size={15} strokeWidth={2.2} />}
        </button>

        <span className="mv-radio-meta">
          <span className="mv-radio-name">
            {label}
            <span className={`mv-radio-live${playing ? " is-on" : ""}`} aria-hidden="true" />
          </span>
          <span className="mv-radio-track">{trackTitle}</span>
        </span>

        <span className="mv-radio-eq" aria-hidden="true">
          <i /><i /><i /><i />
        </span>

        <span className="mv-radio-vol">
          <button
            type="button"
            className="mv-radio-mute"
            onClick={() => soundtrack.setVolume(vol > 0 ? 0 : 0.5)}
            aria-label={
              muted
                ? isFr
                  ? "Réactiver le son"
                  : "Unmute"
                : isFr
                  ? "Couper le son"
                  : "Mute"
            }
          >
            {muted ? <VolumeX size={14} strokeWidth={2.2} /> : <Volume2 size={14} strokeWidth={2.2} />}
          </button>
          <input
            type="range"
            className="mv-radio-range"
            min={0}
            max={100}
            step={1}
            value={Math.round(vol * 100)}
            onChange={(e) => soundtrack.setVolume(Number(e.target.value) / 100)}
            aria-label={isFr ? "Volume de la musique" : "Music volume"}
          />
        </span>
      </div>
      {!enabled && (
        <span className="mv-radio-off" aria-live="polite">
          {isFr ? "Musique coupée" : "Music off"}
        </span>
      )}
    </div>
  );
}
