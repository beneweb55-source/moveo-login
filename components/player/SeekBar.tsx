"use client";

/**
 * Timeline: buffered ranges, skippable segments, drag to seek, and preview
 * frames decoded by Movix's SeekThumbnailer (WebCodecs, no server sprites).
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type Hls from 'hls.js';
import { findFragmentAt, hlsThumbnailTarget, type ThumbnailTarget } from '@/lib/movix/seekThumbnails/hlsTarget';
import { SeekThumbnailer } from '@/lib/movix/seekThumbnails/seekThumbnailer';
import { formatTime } from '@/lib/player/time';
import type { MediaSegment, PlayableSource } from '@/lib/player/sources';

const thumbnailTarget = (source: PlayableSource, hls: Hls | null, video: HTMLVideoElement, time: number): ThumbnailTarget | null => {
  if (source.kind === 'mp4') {
    const url = video.currentSrc;
    return /^https?:\/\//i.test(url) ? { job: { kind: 'mp4', url, time } } : null;
  }
  if (!hls) return null;
  let details = hls.levels?.[Math.max(0, hls.currentLevel)]?.details;
  // The lowest known rendition gives the same picture for fewer bytes.
  if (details && !details.live) {
    let lowest = Infinity;
    for (const level of hls.levels) {
      if (level?.details?.fragments?.length && level.bitrate < lowest) {
        lowest = level.bitrate;
        details = level.details;
      }
    }
  }
  if (!details) return null;
  const fragment = findFragmentAt(details.fragments, time);
  return fragment ? hlsThumbnailTarget(fragment, details.url) : null;
};

export default function SeekBar({
  videoRef,
  hlsRef,
  source,
  currentTime,
  duration,
  segments,
  onSeek,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  hlsRef: RefObject<Hls | null>;
  source: PlayableSource;
  currentTime: number;
  duration: number;
  segments: readonly MediaSegment[];
  onSeek: (time: number) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const thumbnailer = useRef<SeekThumbnailer | null>(null);
  const [hover, setHover] = useState<{ time: number; x: number; width: number } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [hasFrame, setHasFrame] = useState(false);
  const [buffered, setBuffered] = useState<[number, number][]>([]);
  const token = useRef(0);

  useEffect(() => () => {
    thumbnailer.current?.dispose();
    thumbnailer.current = null;
  }, [source.url]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const ranges: [number, number][] = [];
    for (let i = 0; i < video.buffered.length; i++) ranges.push([video.buffered.start(i), video.buffered.end(i)]);
    setBuffered(ranges);
  }, [currentTime, videoRef]);

  const draw = useCallback((bitmap: ImageBitmap) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
    setHasFrame(true);
  }, []);

  const preview = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video || !SeekThumbnailer.isSupported()) return;
    thumbnailer.current ??= new SeekThumbnailer(Math.round(192 * Math.min(window.devicePixelRatio || 1, 2)));
    const worker = thumbnailer.current;
    if (worker.disabled) return;
    const mine = ++token.current;
    const cached = worker.peek(time);
    if (cached) {
      draw(cached);
      return;
    }
    const target = thumbnailTarget(source, hlsRef.current, video, time);
    if (!target) return;
    void worker.load(target, time).then((bitmap) => {
      if (bitmap && token.current === mine) draw(bitmap);
    });
  }, [draw, hlsRef, source, videoRef]);

  const locate = (clientX: number) => {
    const rect = barRef.current!.getBoundingClientRect();
    const x = Math.min(rect.width, Math.max(0, clientX - rect.left));
    return { time: rect.width ? (x / rect.width) * duration : 0, x, width: rect.width };
  };
  const percent = (time: number) => (duration > 0 ? `${Math.min(100, (time / duration) * 100)}%` : '0%');
  const shown = dragging ?? currentTime;

  return (
    <div
      ref={barRef}
      role="slider"
      aria-label="Timeline"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration) || 0}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={formatTime(shown)}
      tabIndex={0}
      data-testid="seekbar"
      className="group/seek relative h-6 cursor-pointer touch-none select-none"
      onPointerDown={(event) => {
        if (!duration) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const at = locate(event.clientX);
        setDragging(at.time);
        setHover(at);
        preview(at.time);
      }}
      onPointerMove={(event) => {
        if (!duration) return;
        const at = locate(event.clientX);
        setHover(at);
        if (dragging !== null) setDragging(at.time);
        preview(at.time);
      }}
      onPointerUp={(event) => {
        if (dragging === null) return;
        onSeek(locate(event.clientX).time);
        setDragging(null);
        if (event.pointerType !== 'mouse') setHover(null);
      }}
      onPointerCancel={() => {
        setDragging(null);
        setHover(null);
      }}
      onPointerLeave={() => setHover(null)}
    >
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded bg-white/25 group-hover/seek:h-1.5">
        {buffered.map(([start, end]) => (
          <span key={start} className="absolute inset-y-0 bg-white/35" style={{ left: percent(start), width: percent(end - start) }} />
        ))}
        <span className="absolute inset-y-0 left-0 bg-[var(--accent)]" style={{ width: percent(shown) }} />
        {segments.map((s) => (
          <span key={`${s.kind}-${s.start}`} className="absolute inset-y-0 bg-amber-300/70" style={{ left: percent(s.start), width: percent((s.end ?? duration) - s.start) }} />
        ))}
      </div>
      <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)]" style={{ left: percent(shown) }} />
      <div
        className={`pointer-events-none absolute bottom-7 -translate-x-1/2 flex-col items-center gap-1 ${hover ? 'flex' : 'hidden'}`}
        style={{ left: hover ? Math.min(Math.max(hover.x, 80), Math.max(80, hover.width - 80)) : 0 }}
      >
        <canvas ref={canvasRef} data-testid="seek-preview" className={`w-40 rounded border border-white/30 bg-black ${hasFrame ? '' : 'hidden'}`} />
        <span className="rounded bg-black/85 px-2 py-0.5 text-xs font-semibold text-white">{formatTime(hover?.time ?? 0)}</span>
      </div>
    </div>
  );
}
