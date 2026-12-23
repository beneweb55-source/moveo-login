"use client";

/** Draws the active cues with the viewer's style, using Movix's placement maths. */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { formatSubtitleTextToSafeHtml } from '@/lib/movix/subtitleFormatting';
import {
  calculateSubtitlePlacement,
  getSubtitleEdgeStyles,
  SUBTITLE_FONT_FAMILIES,
  type SubtitlePreferences,
} from '@/lib/movix/subtitlePreferences';
import { activeCues, type Cue } from '@/lib/player/cues';

export default function SubtitleOverlay({
  videoRef,
  cues,
  preferences,
  controlsVisible,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  cues: Cue[];
  preferences: SubtitlePreferences;
  controlsVisible: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [size, setSize] = useState({ width: 0, height: 0, blockWidth: 0, blockHeight: 0 });

  // Animation frames rather than `timeupdate`, which only fires ~4x a second.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const video = videoRef.current;
      // Positive delay = subtitles appear later.
      const next = video ? activeCues(cues, video.currentTime - preferences.delay).map((c) => c.text).join('\n') : '';
      setText((previous) => (previous === next ? previous : next));
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [cues, preferences.delay, videoRef]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const block = blockRef.current;
      setSize({
        width: box.clientWidth,
        height: box.clientHeight,
        blockWidth: block?.offsetWidth ?? 0,
        blockHeight: block?.offsetHeight ?? 0,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (blockRef.current) observer.observe(blockRef.current);
    return () => observer.disconnect();
  }, [text]);

  const placement = calculateSubtitlePlacement(preferences, {
    ...size,
    controlsInset: controlsVisible ? 76 : 0,
    minScale: 0.6,
  });

  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0 overflow-hidden" data-testid="subtitle-layer">
      {text && (
        <div
          ref={blockRef}
          data-testid="subtitle-text"
          dir="auto"
          style={{
            position: 'absolute',
            left: placement.leftPx,
            bottom: placement.bottomPx,
            transform: 'translateX(-50%)',
            width: 'max-content',
            maxWidth: '92%',
            textAlign: 'center',
            whiteSpace: 'pre-line',
            lineHeight: 1.3,
            padding: '0.1em 0.45em',
            borderRadius: 4,
            color: preferences.color,
            fontSize: placement.fontSizePx,
            fontFamily: SUBTITLE_FONT_FAMILIES[preferences.fontFamily],
            fontWeight: preferences.fontWeight,
            backgroundColor: preferences.backgroundEnabled ? `rgba(0,0,0,${preferences.backgroundOpacity})` : 'transparent',
            ...getSubtitleEdgeStyles(preferences.edgeStyle, preferences.edgeColor, preferences.edgeSizePx, placement.scale),
          }}
          dangerouslySetInnerHTML={{ __html: formatSubtitleTextToSafeHtml(text) }}
        />
      )}
    </div>
  );
}
