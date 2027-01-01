import React, { useEffect, useRef } from 'react';
import { Zap, Target, GitFork } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { useReducedMotion } from 'motion/react';
import { SectionReveal } from './SectionReveal';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { DEFAULT_SITE_CONTENT } from '../../data/defaultSiteContent';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

interface FrameworkSectionProps {
  backgroundColor?: string;
  key?: React.Key;
}

export const FrameworkSection = ({
  backgroundColor = 'bg-black',
}: FrameworkSectionProps) => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const shouldReduceMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);

  const fw = siteConfig.content.framework;
  const showcaseDefaults = DEFAULT_SITE_CONTENT.hero.mediaShowcase!;
  const showcase = {
    ...showcaseDefaults,
    ...(siteConfig.content.hero.mediaShowcase || {}),
  };

  const activeVideoUrl = fw.videoUrl || showcase.videoUrl || '/framework_training.mp4';
  const activePoster = showcase.posterImage || '/framework_training_poster.jpg';

  useEffect(() => {
    const video = videoRef.current;
    if (!video || shouldReduceMotion) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay may be blocked; poster and native controls remain interactive
      });
    }
  }, [shouldReduceMotion, activeVideoUrl]);

  const updateFeature = (index: number, field: 'title' | 'description', value: string) => {
    updateDraftContent((prev) => ({
      ...prev,
      framework: {
        ...prev.framework,
        features: prev.framework.features.map((f, i) => (i === index ? { ...f, [field]: value } : f)),
      },
    }));
  };

  const feat1 = fw.features[0] || { id: '1', title: 'Faster decision-making', description: '' };
  const feat2 = fw.features[1] || { id: '2', title: 'Technical precision under pressure', description: '' };
  const feat3 = fw.features[2] || { id: '3', title: 'Tactical adaptability', description: '' };
  const feat4 = fw.features[3] || { id: '4', title: 'Real-game application', description: '' };

  return (
    <section id="framework" className={`py-20 md:py-28 px-6 ${backgroundColor} relative overflow-hidden`}>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-ice-blue/5 blur-[160px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header */}
        <SectionReveal className="text-center max-w-3xl mx-auto mb-16 md:mb-20">
          <EditableText
            as="span"
            label="Framework Eyebrow"
            value={fw.badgeText}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                framework: { ...prev.framework, badgeText: val },
              }))
            }
            className="text-ice-blue font-black uppercase tracking-[0.25em] text-xs mb-6 block"
          />
          <EditableText
            as="h2"
            label="Framework Title"
            value={fw.title}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                framework: { ...prev.framework, title: val },
              }))
            }
            className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter text-white uppercase leading-[1.05] block"
          />
          {(fw.subtitle || canEdit) && (
            <EditableText
              as="p"
              label="Framework Subtitle"
              value={fw.subtitle || ''}
              multiline
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, subtitle: val },
                }))
              }
              className="text-white/50 text-base md:text-lg font-light mt-4 leading-relaxed max-w-2xl mx-auto block"
            >
              {fw.subtitle || (canEdit ? '+ Add optional subtitle' : '')}
            </EditableText>
          )}
        </SectionReveal>

        {/* 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-4 flex flex-col justify-center space-y-10 md:space-y-16">
            <SectionReveal yOffset={30}>
              <div className="group">
                <div className="w-12 h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-ice-blue shadow-[0_0_20px_rgba(202,234,250,0.06)] group-hover:border-ice-blue/50 group-hover:bg-zinc-800 transition-all duration-300 mb-5">
                  <Zap className="w-5 h-5 text-ice-blue transition-transform duration-300 group-hover:scale-110" />
                </div>
                <EditableText
                  as="h3"
                  label="Feature 1 Title"
                  value={feat1.title}
                  onSave={(val) => updateFeature(0, 'title', val)}
                  className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-3 block"
                />
                <EditableText
                  as="p"
                  label="Feature 1 Description"
                  value={feat1.description}
                  multiline
                  onSave={(val) => updateFeature(0, 'description', val)}
                  className="text-white/60 font-normal text-sm md:text-base leading-relaxed block"
                />
              </div>
            </SectionReveal>

            <SectionReveal yOffset={30}>
              <div className="group">
                <div className="w-12 h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-ice-blue shadow-[0_0_20px_rgba(202,234,250,0.06)] group-hover:border-ice-blue/50 group-hover:bg-zinc-800 transition-all duration-300 mb-5">
                  <Target className="w-5 h-5 text-ice-blue transition-transform duration-300 group-hover:scale-110" />
                </div>
                <EditableText
                  as="h3"
                  label="Feature 2 Title"
                  value={feat2.title}
                  onSave={(val) => updateFeature(1, 'title', val)}
                  className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-3 block"
                />
                <EditableText
                  as="p"
                  label="Feature 2 Description"
                  value={feat2.description}
                  multiline
                  onSave={(val) => updateFeature(1, 'description', val)}
                  className="text-white/60 font-normal text-sm md:text-base leading-relaxed block"
                />
              </div>
            </SectionReveal>
          </div>

          {/* Center Column — training video lives here permanently */}
          <div className="lg:col-span-4 flex justify-center order-first lg:order-none">
            <div className="w-full max-w-[420px]">
              <div className="relative aspect-[3/4] w-full rounded-3xl overflow-hidden bg-zinc-950 border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.9)] group">
                <video
                  ref={videoRef}
                  src={activeVideoUrl}
                  poster={activePoster}
                  aria-label={showcase.videoAlt || 'REX Soccer training video'}
                  autoPlay={!shouldReduceMotion}
                  loop
                  muted
                  playsInline
                  controls
                  preload="auto"
                  className="w-full h-full object-cover object-center bg-zinc-950"
                />

                <EditableMediaOverlay
                  src={activePoster}
                  allowVideo
                  mediaType="video"
                  videoUrl={activeVideoUrl}
                  label="Center Training Video"
                  positionClass="top-3 right-3"
                  onSave={(nextUrl) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        mediaShowcase: {
                          ...showcaseDefaults,
                          ...(prev.hero.mediaShowcase || {}),
                          posterImage: nextUrl,
                        },
                      },
                    }))
                  }
                  onSaveMedia={(nextType, nextUrl) => {
                    if (nextType === 'video') {
                      updateDraftContent((prev) => ({
                        ...prev,
                        framework: {
                          ...prev.framework,
                          mediaType: 'video',
                          videoUrl: nextUrl,
                        },
                      }));
                    } else {
                      updateDraftContent((prev) => ({
                        ...prev,
                        hero: {
                          ...prev.hero,
                          mediaShowcase: {
                            ...showcaseDefaults,
                            ...(prev.hero.mediaShowcase || {}),
                            posterImage: nextUrl,
                          },
                        },
                      }));
                    }
                  }}
                />

                <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-3xl pointer-events-none" />
              </div>

              {/* Caption bar sits cleanly outside the media frame so video controls stay unobstructed */}
              <div className="mt-3 px-4 py-3 rounded-2xl bg-zinc-950/90 border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-ice-blue animate-pulse shrink-0" />
                  <EditableText
                    as="span"
                    label="Center Badge Left"
                    value={fw.centerBadgeLeft}
                    onSave={(val) =>
                      updateDraftContent((prev) => ({
                        ...prev,
                        framework: { ...prev.framework, centerBadgeLeft: val },
                      }))
                    }
                    className="text-[11px] font-mono tracking-widest text-white/90 uppercase font-semibold truncate"
                  />
                </div>
                <EditableText
                  as="span"
                  label="Center Badge Right"
                  value={fw.centerBadgeRight}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      framework: { ...prev.framework, centerBadgeRight: val },
                    }))
                  }
                  className="text-[10px] font-mono tracking-wider text-ice-blue font-bold shrink-0"
                />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 flex flex-col justify-center space-y-10 md:space-y-16">
            <SectionReveal yOffset={30}>
              <div className="group">
                <div className="w-12 h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-ice-blue shadow-[0_0_20px_rgba(202,234,250,0.06)] group-hover:border-ice-blue/50 group-hover:bg-zinc-800 transition-all duration-300 mb-5">
                  <GitFork className="w-5 h-5 text-ice-blue transition-transform duration-300 group-hover:scale-110" />
                </div>
                <EditableText
                  as="h3"
                  label="Feature 3 Title"
                  value={feat3.title}
                  onSave={(val) => updateFeature(2, 'title', val)}
                  className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-3 block"
                />
                <EditableText
                  as="p"
                  label="Feature 3 Description"
                  value={feat3.description}
                  multiline
                  onSave={(val) => updateFeature(2, 'description', val)}
                  className="text-white/60 font-normal text-sm md:text-base leading-relaxed block"
                />
              </div>
            </SectionReveal>

            <SectionReveal yOffset={30}>
              <div className="group">
                <div className="w-12 h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-ice-blue shadow-[0_0_20px_rgba(202,234,250,0.06)] group-hover:border-ice-blue/50 group-hover:bg-zinc-800 transition-all duration-300 mb-5">
                  <svg className="w-5 h-5 text-ice-blue transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="2" width="18" height="20" rx="2" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <circle cx="12" cy="12" r="3" />
                    <path d="M8 2v3.5h8V2" />
                    <path d="M8 22v-3.5h8V22" />
                  </svg>
                </div>
                <EditableText
                  as="h3"
                  label="Feature 4 Title"
                  value={feat4.title}
                  onSave={(val) => updateFeature(3, 'title', val)}
                  className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-3 block"
                />
                <EditableText
                  as="p"
                  label="Feature 4 Description"
                  value={feat4.description}
                  multiline
                  onSave={(val) => updateFeature(3, 'description', val)}
                  className="text-white/60 font-normal text-sm md:text-base leading-relaxed block"
                />
              </div>
            </SectionReveal>
          </div>
        </div>
      </div>
    </section>
  );
};

Builder.registerComponent(FrameworkSection, {
  name: 'FrameworkSection',
  inputs: [],
});
