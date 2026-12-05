import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Trophy, Flame } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { SectionReveal } from './common';
import { Footer } from './Footer';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const AboutPage = ({
  onBack = () => window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' })),
  backgroundColor = "bg-black",
}: {
  onBack?: () => void;
  backgroundColor?: string;
  key?: React.Key;
}) => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const about = siteConfig.content.about;

  const handleLearnMore = () => {
    if (canEdit) return;
    window.dispatchEvent(new CustomEvent('changePage', { detail: 'vision' }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`min-h-screen ${backgroundColor} overflow-hidden font-sans text-white selection:bg-ice-blue selection:text-black`}>
      {/* Background ambient lighting */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[450px] bg-ice-blue/[0.04] blur-[170px] pointer-events-none rounded-full" />
      <div className="fixed bottom-1/3 right-0 w-[500px] h-[500px] bg-ice-blue/[0.03] blur-[150px] pointer-events-none rounded-full" />

      {/* Top Header & Navigation */}
      <div className="max-w-7xl mx-auto px-6 relative z-10 pt-32 md:pt-36 pb-12">
        <div className="flex items-center justify-between mb-10">
          <button 
            onClick={onBack} 
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-white/50 hover:text-white transition-all group cursor-pointer bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/10"
          >
            <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform text-ice-blue" /> Back to Home
          </button>
          
          <EditableText
            as="span"
            label="About Top Brand"
            value={about.topBrand}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                about: { ...prev.about, topBrand: val },
              }))
            }
            className="text-[11px] font-mono tracking-widest text-ice-blue uppercase font-bold hidden sm:inline-block"
          />
        </div>

        <SectionReveal>
          <div className="relative">
            <h2 className="text-[6rem] md:text-[11rem] lg:text-[13rem] font-black leading-none tracking-tighter text-white uppercase opacity-[0.03] absolute -top-16 md:-top-24 left-0 w-full text-center pointer-events-none select-none overflow-hidden whitespace-nowrap">
              {about.watermark}
            </h2>

            <EditableText
              as="h2"
              label="About Headline"
              value={about.headline}
              richAccent
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  about: { ...prev.about, headline: val },
                }))
              }
              className="text-3xl md:text-5xl lg:text-6xl font-black mb-4 tracking-tight text-white uppercase text-center relative z-20 leading-tight block"
            />

            <EditableText
              as="p"
              label="About Subheadline"
              value={about.subheadline}
              multiline
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  about: { ...prev.about, subheadline: val },
                }))
              }
              className="text-center text-white/50 text-sm md:text-base font-light tracking-wide max-w-xl mx-auto relative z-20 block"
            />
          </div>
        </SectionReveal>
      </div>

      {/* Section 1: Train With Purpose */}
      <section className="relative py-12 md:py-20 px-6 z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Content Column (7 cols) */}
            <div className="lg:col-span-7 space-y-8">
              <SectionReveal>
                <EditableText
                  as="h3"
                  label="Section 1 Title"
                  value={about.section1Title}
                  richAccent
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      about: { ...prev.about, section1Title: val },
                    }))
                  }
                  className="text-4xl md:text-6xl lg:text-7xl font-black leading-[0.95] tracking-tighter text-white uppercase mb-6 block"
                />

                <div className="space-y-6 text-white/70 text-base md:text-lg font-normal leading-relaxed">
                  {about.section1Paragraphs.map((para, idx) => (
                    <EditableText
                      key={idx}
                      as="p"
                      label={`Section 1 Paragraph ${idx + 1}`}
                      value={para}
                      multiline
                      richAccent
                      accentClassName="text-ice-blue font-semibold"
                      onSave={(val) =>
                        updateDraftContent((prev) => ({
                          ...prev,
                          about: {
                            ...prev.about,
                            section1Paragraphs: prev.about.section1Paragraphs.map((p, i) =>
                              i === idx ? val : p
                            ),
                          },
                        }))
                      }
                      className={idx === 0 ? "border-l-2 border-ice-blue/40 pl-4 py-0.5 text-white/90 block" : "block"}
                    />
                  ))}
                </div>

                {/* Key Metrics / Stats Cards */}
                <div className="grid grid-cols-2 gap-4 pt-6 max-w-lg">
                  {about.stats.map((stat, idx) => (
                    <div
                      key={idx}
                      className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 hover:border-ice-blue/40 transition-colors backdrop-blur-sm"
                    >
                      <EditableText
                        as="span"
                        label={`Stat ${idx + 1} Value`}
                        value={stat.value}
                        onSave={(val) =>
                          updateDraftContent((prev) => ({
                            ...prev,
                            about: {
                              ...prev.about,
                              stats: prev.about.stats.map((s, i) => (i === idx ? { ...s, value: val } : s)),
                            },
                          }))
                        }
                        className="block text-4xl md:text-5xl font-black text-white tracking-tight mb-1"
                      />
                      <span className="text-[11px] uppercase tracking-widest text-ice-blue font-mono font-bold flex items-center gap-1.5">
                        {idx === 0 ? <Trophy className="w-3 h-3" /> : <Flame className="w-3 h-3" />}
                        <EditableText
                          label={`Stat ${idx + 1} Label`}
                          value={stat.label}
                          onSave={(val) =>
                            updateDraftContent((prev) => ({
                              ...prev,
                              about: {
                                ...prev.about,
                                stats: prev.about.stats.map((s, i) => (i === idx ? { ...s, label: val } : s)),
                              },
                            }))
                          }
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </SectionReveal>
            </div>

            {/* Right Media Column (5 cols) */}
            <div className="lg:col-span-5">
              <SectionReveal yOffset={40}>
                <div className="relative aspect-[4/5] rounded-[2.5rem] overflow-hidden bg-zinc-950 border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.85)] group">
                  <img 
                    src={about.coachImage} 
                    alt="Coach Faqir Raza"
                    className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />

                  <EditableMediaOverlay
                    src={about.coachImage}
                    label="Coach Portrait"
                    onSave={(nextUrl) =>
                      updateDraftContent((prev) => ({
                        ...prev,
                        about: { ...prev.about, coachImage: nextUrl },
                      }))
                    }
                  />
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80 pointer-events-none" />
                  <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-[2.5rem] pointer-events-none" />
                </div>
              </SectionReveal>
            </div>

          </div>
        </div>
      </section>

      {/* Modern Hairline Divider with Glow */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      </div>

      {/* Section 2: Fixing the Youth System */}
      <section className="relative py-16 md:py-24 px-6 z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Media Column (5 cols) */}
            <div className="lg:col-span-5 order-last lg:order-first flex justify-center lg:justify-end">
              <SectionReveal yOffset={40} className="w-full max-w-[425px] lg:mr-[-1rem]">
                <div className="relative aspect-[10.2/16] rounded-[2.5rem] overflow-hidden bg-zinc-950 border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.85)] group">
                  <img 
                    src={about.section2Image} 
                    alt="Youth Development Training" 
                    className="w-full h-full object-fill transition-transform duration-1000 ease-out group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />

                  <EditableMediaOverlay
                    src={about.section2Image}
                    label="Section 2 Photo"
                    onSave={(nextUrl) =>
                      updateDraftContent((prev) => ({
                        ...prev,
                        about: { ...prev.about, section2Image: nextUrl },
                      }))
                    }
                  />
                  
                  <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-[2.5rem] pointer-events-none" />

                  <div className="absolute top-5 left-5 px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono tracking-widest uppercase text-ice-blue font-bold">
                    <EditableText
                      label="Photo Corner Badge"
                      value={about.section2Badge}
                      onSave={(val) =>
                        updateDraftContent((prev) => ({
                          ...prev,
                          about: { ...prev.about, section2Badge: val },
                        }))
                      }
                    />
                  </div>
                </div>
              </SectionReveal>
            </div>

            {/* Right Content Column (7 cols) */}
            <div className="lg:col-span-7 space-y-8">
              <SectionReveal>
                <EditableText
                  as="h3"
                  label="Section 2 Title"
                  value={about.section2Title}
                  multiline
                  richAccent
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      about: { ...prev.about, section2Title: val },
                    }))
                  }
                  className="text-4xl md:text-6xl lg:text-7xl font-black leading-[0.95] tracking-tighter text-white uppercase mb-6 block"
                />

                <div className="space-y-6 text-white/70 text-base md:text-lg font-normal leading-relaxed">
                  {about.section2Paragraphs.map((para, idx) => (
                    <EditableText
                      key={idx}
                      as="p"
                      label={`Section 2 Paragraph ${idx + 1}`}
                      value={para}
                      multiline
                      onSave={(val) =>
                        updateDraftContent((prev) => ({
                          ...prev,
                          about: {
                            ...prev.about,
                            section2Paragraphs: prev.about.section2Paragraphs.map((p, i) =>
                              i === idx ? val : p
                            ),
                          },
                        }))
                      }
                      className={idx === 1 ? "border-l-2 border-ice-blue/40 pl-4 py-0.5 text-white/90 block" : "block"}
                    />
                  ))}
                </div>

                {/* Interactive Action Button */}
                <div className="pt-4">
                  <motion.button 
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleLearnMore}
                    className="bg-white text-black hover:bg-ice-blue px-8 py-4 rounded-full font-black uppercase tracking-widest text-xs transition-all shadow-xl flex items-center gap-2.5 cursor-pointer group"
                  >
                    <EditableText
                      label="About CTA Button"
                      value={about.ctaText}
                      onSave={(val) =>
                        updateDraftContent((prev) => ({
                          ...prev,
                          about: { ...prev.about, ctaText: val },
                        }))
                      }
                    />
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </motion.button>
                </div>
              </SectionReveal>
            </div>

          </div>
        </div>
      </section>

      <Footer backgroundColor="bg-black" />
    </div>
  );
};

Builder.registerComponent(AboutPage, {
  name: 'AboutPage',
  inputs: [],
});
