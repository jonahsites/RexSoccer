import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { DEFAULT_SITE_CONTENT } from '../../data/defaultSiteContent';
import { EditableText } from '../console/Editable';

export const Hero = () => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const hero = siteConfig.content.hero;
  const shouldReduceMotion = useReducedMotion();

  const socialProofText =
    hero.socialProofBadge?.trim() || DEFAULT_SITE_CONTENT.hero.socialProofBadge || '1,000+ Players Trained.';
  const headlineText =
    hero.mainTitle?.trim() || DEFAULT_SITE_CONTENT.hero.mainTitle;
  const supportingText =
    hero.subtext?.trim() || DEFAULT_SITE_CONTENT.hero.subtext;

  const revealInitial = shouldReduceMotion ? false : { opacity: 1, y: 14 };
  const revealAnimate = { opacity: 1, y: 0 };
  const revealEase = [0.22, 1, 0.36, 1] as const;

  return (
    <section
      id="hero"
      className="relative w-full bg-black text-white pt-32 sm:pt-36 md:pt-40 pb-10 sm:pb-12 md:pb-16 px-5 sm:px-8 overflow-x-clip"
    >
      {/* Subtle ambient glow keeping the canvas pure black and cohesive with REX ice blue */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] max-w-[140vw] h-[420px] rounded-full bg-ice-blue/[0.06] blur-[140px]"
      />

      <div className="relative z-10 max-w-5xl mx-auto text-center flex flex-col items-center">
        {/* Compact social-proof badge */}
        <motion.div
          initial={revealInitial}
          animate={revealAnimate}
          transition={{ duration: shouldReduceMotion ? 0 : 0.55, ease: revealEase }}
          className="mb-6 sm:mb-7"
        >
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-md border border-white/15 bg-white/[0.04] text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-ice-blue tabular-nums">
            <EditableText
              label="Social Proof Badge"
              value={socialProofText}
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, socialProofBadge: val },
                }))
              }
            />
          </span>
        </motion.div>

        {/* Centered bold condensed headline */}
        <motion.h1
          initial={revealInitial}
          animate={revealAnimate}
          transition={{ duration: shouldReduceMotion ? 0 : 0.65, delay: shouldReduceMotion ? 0 : 0.08, ease: revealEase }}
          className="text-white font-bold uppercase tracking-[0.015em] leading-[0.92] text-balance max-w-4xl mx-auto mb-5 sm:mb-6"
          style={{
            fontFamily: "var(--font-condensed), 'Bebas Neue', sans-serif",
            fontSize: 'clamp(3.1rem, 8.2vw, 6.5rem)',
          }}
        >
          <EditableText
            label="Hero Headline"
            value={headlineText}
            multiline
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                hero: { ...prev.hero, mainTitle: val },
              }))
            }
          />
        </motion.h1>

        {/* Concise supporting copy */}
        <motion.p
          initial={revealInitial}
          animate={revealAnimate}
          transition={{ duration: shouldReduceMotion ? 0 : 0.65, delay: shouldReduceMotion ? 0 : 0.16, ease: revealEase }}
          className="text-white/70 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-normal mb-8 sm:mb-10"
        >
          <EditableText
            label="Hero Supporting Copy"
            value={supportingText}
            multiline
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                hero: { ...prev.hero, subtext: val },
              }))
            }
          />
        </motion.p>

        {/* Primary & secondary CTAs */}
        <motion.div
          initial={revealInitial}
          animate={revealAnimate}
          transition={{ duration: shouldReduceMotion ? 0 : 0.6, delay: shouldReduceMotion ? 0 : 0.24, ease: revealEase }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 w-full sm:w-auto"
        >
          <button
            type="button"
            onClick={() => {
              if (canEdit) return;
              document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="min-h-[48px] px-8 py-3.5 rounded-xl bg-white text-black hover:bg-ice-blue transition-colors duration-200 font-bold uppercase tracking-[0.14em] text-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice-blue"
          >
            <EditableText
              label="Primary CTA Button"
              value={hero.cta1Text}
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, cta1Text: val },
                }))
              }
            />
          </button>

          <button
            type="button"
            onClick={() => {
              if (canEdit) return;
              window.dispatchEvent(new CustomEvent('changePage', { detail: 'about' }));
            }}
            className="min-h-[48px] px-8 py-3.5 rounded-xl bg-transparent text-white border border-white/25 hover:border-ice-blue hover:text-ice-blue transition-colors duration-200 font-bold uppercase tracking-[0.14em] text-xs inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice-blue"
          >
            <EditableText
              label="Secondary CTA Button"
              value={hero.cta2Text}
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, cta2Text: val },
                }))
              }
            />
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

Builder.registerComponent(Hero, {
  name: 'Hero',
  inputs: [],
});
