import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { DEFAULT_SITE_CONTENT } from '../../data/defaultSiteContent';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

interface SupportingPhotoCardProps {
  src: string;
  alt: string;
  caption: string;
  editLabel: string;
  captionLabel: string;
  onSaveImage: (nextUrl: string) => void;
  onSaveCaption: (nextCaption: string) => void;
  objectPositionClass?: string;
  className?: string;
}

const SupportingPhotoCard: React.FC<SupportingPhotoCardProps> = ({
  src,
  alt,
  caption,
  editLabel,
  captionLabel,
  onSaveImage,
  onSaveCaption,
  objectPositionClass = 'object-center',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <figure
      className={`relative rounded-2xl sm:rounded-3xl overflow-hidden bg-zinc-950 border border-white/10 group flex flex-col justify-end min-h-[300px] sm:min-h-[360px] lg:min-h-0 h-full ${className}`}
    >
      {!imgError && src ? (
        <img
          src={src}
          alt={alt}
          onError={() => setImgError(true)}
          className={`absolute inset-0 w-full h-full object-cover ${objectPositionClass} transition-transform duration-700 ease-out group-hover:scale-[1.03]`}
          referrerPolicy="no-referrer"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center p-6"
        >
          <div className="w-24 h-24 rounded-full border border-white/10" />
        </div>
      )}

      {/* Measured contrast scrim so white caption text remains legible across any photo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10"
      />

      <EditableMediaOverlay
        src={src}
        label={editLabel}
        positionClass="top-3 right-3"
        onSave={(nextUrl) => {
          setImgError(false);
          onSaveImage(nextUrl);
        }}
      />

      <figcaption className="relative z-10 p-5 sm:p-6">
        <EditableText
          as="p"
          label={captionLabel}
          value={caption}
          onSave={onSaveCaption}
          className="text-white font-semibold tracking-tight text-lg sm:text-xl leading-snug"
        />
      </figcaption>
    </figure>
  );
};

export const TrainingMediaSection: React.FC = () => {
  const { siteConfig, updateDraftContent } = useSiteContent();
  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [hasRevealed, setHasRevealed] = useState<boolean>(Boolean(shouldReduceMotion));
  const [centerImgError, setCenterImgError] = useState(false);

  const defaults = DEFAULT_SITE_CONTENT.hero.mediaShowcase!;
  const showcase = {
    ...defaults,
    ...(siteConfig.content.hero.mediaShowcase || {}),
  };

  // Center slot now displays the featured action image swapped from FrameworkSection
  const centerImage =
    siteConfig.content.framework.imageUrl || DEFAULT_SITE_CONTENT.framework.imageUrl || '';

  // Reveal once when entering view (with mount/scroll fallback so it never stays hidden in iframes)
  useEffect(() => {
    if (shouldReduceMotion) {
      setHasRevealed(true);
      return;
    }

    const node = sectionRef.current;
    if (!node) return;

    const reveal = () => setHasRevealed(true);

    const checkInView = () => {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.1 && rect.bottom > 0) {
        reveal();
        return true;
      }
      return false;
    };

    if (checkInView()) return;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            reveal();
            observer?.disconnect();
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
      );
      observer.observe(node);
    }

    const onScroll = () => {
      if (checkInView()) {
        window.removeEventListener('scroll', onScroll);
        observer?.disconnect();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const fallbackTimer = window.setTimeout(reveal, 1200);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(fallbackTimer);
    };
  }, [shouldReduceMotion]);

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

  const revealMotionClass = shouldReduceMotion
    ? 'opacity-100 translate-y-0'
    : `transition-[opacity,transform] duration-700 ease-out ${
        hasRevealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`;

  return (
    <section
      ref={sectionRef}
      id="training-showcase"
      aria-label="REX Soccer training highlights"
      className="relative w-full bg-black pt-2 sm:pt-4 pb-16 sm:pb-20 md:pb-24 px-5 sm:px-8 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto">
        {/* Mobile order: center featured photo first, then supporting photo cards. Desktop: left photo | prominent center photo | right photo */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_1.35fr_1fr] gap-5 sm:gap-6 items-stretch">
          {/* Left supporting photo */}
          <div
            className={`order-2 lg:order-1 lg:h-[540px] xl:h-[580px] ${revealMotionClass} delay-100`}
          >
            <SupportingPhotoCard
              src={showcase.leftImage}
              alt="REX Soccer professional-level training session"
              caption={showcase.leftCaption}
              editLabel="Left Showcase Photo"
              captionLabel="Left Photo Caption"
              onSaveImage={(nextUrl) => updateShowcase({ leftImage: nextUrl })}
              onSaveCaption={(nextCaption) => updateShowcase({ leftCaption: nextCaption })}
            />
          </div>

          {/* Center featured photo */}
          <div className={`order-1 md:col-span-2 lg:col-span-1 lg:order-2 ${revealMotionClass}`}>
            <div className="relative w-full aspect-[4/5] sm:aspect-[4/5] md:max-w-md md:mx-auto lg:max-w-none lg:mx-0 lg:aspect-auto lg:h-[540px] xl:h-[580px] rounded-2xl sm:rounded-3xl overflow-hidden bg-zinc-950 border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.85)] group">
              {!centerImgError && centerImage ? (
                <img
                  src={centerImage}
                  alt="REX Soccer in-person pressure training"
                  onError={() => setCenterImgError(true)}
                  className="w-full h-full object-cover object-[50%_25%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center p-6"
                >
                  <div className="w-24 h-24 rounded-full border border-white/10" />
                </div>
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10"
              />

              <EditableMediaOverlay
                src={centerImage}
                label="Center Showcase Photo"
                positionClass="top-3 right-3"
                onSave={(nextUrl) => {
                  setCenterImgError(false);
                  updateDraftContent((prev) => ({
                    ...prev,
                    framework: { ...prev.framework, imageUrl: nextUrl },
                  }));
                }}
              />
            </div>
          </div>

          {/* Right supporting photo */}
          <div
            className={`order-3 lg:order-3 lg:h-[540px] xl:h-[580px] ${revealMotionClass} delay-150`}
          >
            <SupportingPhotoCard
              src={showcase.rightImage}
              alt="Collegiate and professional players training with REX Soccer"
              caption={showcase.rightCaption}
              editLabel="Right Showcase Photo"
              captionLabel="Right Photo Caption"
              objectPositionClass="object-[50%_20%]"
              onSaveImage={(nextUrl) => updateShowcase({ rightImage: nextUrl })}
              onSaveCaption={(nextCaption) => updateShowcase({ rightCaption: nextCaption })}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
