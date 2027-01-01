import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { DEFAULT_SITE_CONTENT } from '../../data/defaultSiteContent';
import { EditableMediaOverlay } from '../console/Editable';
import { TrainingMediaSection } from './TrainingMediaSection';
import { FrameworkSection } from './FrameworkSection';

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const useIsDesktop = (): boolean => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isDesktop;
};

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

const measureRelativeToWrapper = (el: HTMLElement, wrapper: HTMLElement): RectBox => {
  const wrapRect = wrapper.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top - wrapRect.top,
    left: rect.left - wrapRect.left,
    width: rect.width,
    height: rect.height,
  };
};

export const HeroFrameworkFlow: React.FC = () => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const shouldReduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();

  // Disable the floating scroll-linked layer on mobile/tablet, reduced motion, or /console edit mode
  const useTravelingVideo = isDesktop && !shouldReduceMotion && !canEdit;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const startSlotRef = useRef<HTMLDivElement>(null);
  const endSlotRef = useRef<HTMLDivElement>(null);
  const travelerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const metricsRef = useRef<{
    start: RectBox;
    end: RectBox;
    scrollStart: number;
    scrollEnd: number;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const [ready, setReady] = useState(false);

  const defaults = DEFAULT_SITE_CONTENT.hero.mediaShowcase!;
  const showcase = {
    ...defaults,
    ...(siteConfig.content.hero.mediaShowcase || {}),
  };

  const applyTravelPosition = useCallback(() => {
    const traveler = travelerRef.current;
    const metrics = metricsRef.current;
    if (!traveler || !metrics) return;

    const { start, end, scrollStart, scrollEnd } = metrics;
    const span = Math.max(120, scrollEnd - scrollStart);
    const raw = (window.scrollY - scrollStart) / span;
    const clamped = Math.max(0, Math.min(1, raw));
    const p = smoothstep(clamped);

    // Subtle lift & pop feel while in transit between the two slots
    const arc = Math.sin(p * Math.PI);
    const scale = 1 + 0.045 * arc;

    const x = start.left + (end.left - start.left) * p;
    const y = start.top + (end.top - start.top) * p;
    const w = start.width + (end.width - start.width) * p;
    const h = start.height + (end.height - start.height) * p;

    traveler.style.width = `${w}px`;
    traveler.style.height = `${h}px`;
    traveler.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

    // Elevation shadow & subtle rim highlight peak mid-flight
    const shadowBlur = 60 + 36 * arc;
    const shadowY = 24 + 22 * arc;
    const borderAlpha = 0.14 + 0.2 * arc;
    traveler.style.boxShadow = `0 ${shadowY.toFixed(1)}px ${shadowBlur.toFixed(1)}px rgba(0, 0, 0, 0.92), 0 0 ${(
      28 * arc
    ).toFixed(1)}px rgba(202, 234, 250, ${(0.18 * arc).toFixed(3)})`;
    traveler.style.borderColor = `rgba(255, 255, 255, ${borderAlpha.toFixed(3)})`;
  }, []);

  const recomputeMetrics = useCallback(() => {
    const wrapper = wrapperRef.current;
    const startEl = startSlotRef.current;
    const endEl = endSlotRef.current;
    if (!wrapper || !startEl || !endEl) return;

    const start = measureRelativeToWrapper(startEl, wrapper);
    const end = measureRelativeToWrapper(endEl, wrapper);
    if (start.width < 10 || end.width < 10) return;

    const wrapRect = wrapper.getBoundingClientRect();
    const wrapDocTop = wrapRect.top + window.scrollY;
    const vh = window.innerHeight;

    const startCenterDoc = wrapDocTop + start.top + start.height * 0.5;
    const endCenterDoc = wrapDocTop + end.top + end.height * 0.5;

    // Begin gliding shortly after the hero showcase center passes mid-viewport; dock when Framework center reaches mid-viewport
    const scrollStart = Math.max(0, startCenterDoc - vh * 0.46);
    const scrollEnd = Math.max(scrollStart + 160, endCenterDoc - vh * 0.5);

    metricsRef.current = { start, end, scrollStart, scrollEnd };
    applyTravelPosition();
    setReady(true);
  }, [applyTravelPosition]);

  useLayoutEffect(() => {
    if (!useTravelingVideo) {
      setReady(false);
      metricsRef.current = null;
      return;
    }

    recomputeMetrics();

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        applyTravelPosition();
      });
    };

    const onResize = () => {
      recomputeMetrics();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && wrapperRef.current) {
      ro = new ResizeObserver(() => recomputeMetrics());
      ro.observe(wrapperRef.current);
      if (startSlotRef.current) ro.observe(startSlotRef.current);
      if (endSlotRef.current) ro.observe(endSlotRef.current);
    }

    // Re-measure once after fonts/images settle
    const settleTimer = window.setTimeout(recomputeMetrics, 300);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [useTravelingVideo, recomputeMetrics, applyTravelPosition]);

  // Keep muted inline autoplay active on the traveling video
  useEffect(() => {
    if (!useTravelingVideo) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay may be deferred by browser policy; poster + controls remain interactive
      });
    }
  }, [useTravelingVideo, showcase.videoUrl]);

  const updateShowcase = (patch: Partial<typeof showcase>) => {
    updateDraftContent((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        mediaShowcase: {
          ...defaults,
          ...(prev.hero.mediaShowcase || {}),
          ...patch,
        },
      },
    }));
  };

  return (
    <div ref={wrapperRef} className="relative bg-black">
      <TrainingMediaSection
        videoSlotRef={startSlotRef}
        useTravelingVideo={useTravelingVideo}
      />

      <FrameworkSection
        backgroundColor="bg-black"
        mediaSlotRef={endSlotRef}
        useTravelingVideo={useTravelingVideo}
      />

      {useTravelingVideo && (
        <div
          ref={travelerRef}
          className={`absolute top-0 left-0 z-30 origin-center rounded-3xl overflow-hidden bg-zinc-950 border border-white/15 will-change-transform transition-opacity duration-300 ${
            ready ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <video
            ref={videoRef}
            src={showcase.videoUrl}
            poster={showcase.posterImage || '/framework_training_poster.jpg'}
            aria-label={showcase.videoAlt || 'REX Soccer training video'}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="auto"
            className="w-full h-full object-cover object-center bg-zinc-950"
          />
          <EditableMediaOverlay
            src={showcase.posterImage || '/framework_training_poster.jpg'}
            allowVideo
            mediaType="video"
            videoUrl={showcase.videoUrl}
            label="Showcase Video"
            positionClass="top-3 right-3"
            onSave={(nextUrl) => updateShowcase({ posterImage: nextUrl })}
            onSaveMedia={(nextType, nextUrl) => {
              if (nextType === 'video') {
                updateShowcase({ videoUrl: nextUrl });
              } else {
                updateShowcase({ posterImage: nextUrl });
              }
            }}
          />
        </div>
      )}
    </div>
  );
};
