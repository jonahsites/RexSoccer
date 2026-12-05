import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const Hero = () => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const hero = siteConfig.content.hero;

  const containerRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.1]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, 100]);

  const rexX = useTransform(scrollYProgress, [0, 1], [isMobile ? -80 : -300, isMobile ? -250 : -700]);
  const soccerX = useTransform(scrollYProgress, [0, 1], [isMobile ? 80 : 250, isMobile ? 250 : 650]);
  const ballRotate = useTransform(scrollYProgress, [0, 1], [0, 720]);
  const ballScale = useTransform(scrollYProgress, [0, 0.5, 1], [1, 1.2, 1]);

  return (
    <section ref={containerRef} className="relative h-screen w-full flex items-start justify-center overflow-hidden">
      <div className="sticky top-0 h-screen w-full flex items-center justify-center">
        <motion.div 
          style={{ scale, opacity }}
          className="absolute inset-0 z-0"
        >
          <div className="absolute inset-0 bg-black/70 z-10" />
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/10 to-transparent z-[5]" />
          <img 
            src={hero.backgroundImage} 
            alt="Soccer Field"
            className="w-full h-full object-cover opacity-30"
            referrerPolicy="no-referrer"
          />
        </motion.div>

        <EditableMediaOverlay
          src={hero.backgroundImage}
          label="Hero Background"
          positionClass="top-24 left-6"
          onSave={(nextUrl) =>
            updateDraftContent((prev) => ({
              ...prev,
              hero: { ...prev.hero, backgroundImage: nextUrl },
            }))
          }
        />

        <div className="relative z-30 text-center px-6 w-full">
          <motion.div style={{ y, opacity }}>
            <div className={`absolute inset-0 ${canEdit ? 'z-20 pointer-events-auto opacity-45' : 'z-[-1] opacity-30 pointer-events-none'} overflow-hidden`}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-2.5 w-[108%] h-[110%] -translate-x-[4%] -translate-y-5 bg-black">
                {hero.bgGridImages.slice(0, 4).map((gridImg, idx) => (
                  <div key={idx} className="relative w-full h-full overflow-hidden">
                    <img src={gridImg} className="w-full h-full object-cover contrast-[1.1]" referrerPolicy="no-referrer" />
                    <EditableMediaOverlay
                      src={gridImg}
                      label={`Hero Tile ${idx + 1}`}
                      positionClass="bottom-4 left-4"
                      onSave={(nextUrl) =>
                        updateDraftContent((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            bgGridImages: prev.hero.bgGridImages.map((item, i) => (i === idx ? nextUrl : item)),
                          },
                        }))
                      }
                    />
                  </div>
                ))}
                <div className="w-full h-full bg-black" />
                <div className="w-full h-full bg-black" />
                <div className="w-full h-full bg-black" />
                <div className="w-full h-full bg-black" />
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="mb-12 relative z-30"
            >
              <span className="inline-block text-xs font-black uppercase tracking-[0.5em] text-white bg-white/5 px-6 py-3 rounded-full border border-white/10">
                <EditableText
                  label="Hero Badge"
                  value={hero.badgeText}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, badgeText: val },
                    }))
                  }
                />
              </span>
            </motion.div>
            
            <div className="relative flex items-center justify-center mb-12 h-48 md:h-80 pointer-events-none">
              <motion.div 
                style={{ x: rexX }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="absolute z-11 select-none w-[140px] md:w-[300px] opacity-20 top-12 md:top-11.75 md:ml-69"
              >
                <img 
                  src={hero.rLogo} 
                  alt="R Logo" 
                  className="w-full h-auto brightness-0 invert"
                  referrerPolicy="no-referrer"
                />
              </motion.div>

              <motion.div 
                style={{ rotate: ballRotate, scale: ballScale }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6, duration: 0.8, type: "spring" }}
                className="hidden relative z-20 w-32 h-32 md:w-64 md:h-64 mx-16 top-5"
              >
                <div className="absolute inset-0 bg-ice-blue/10 blur-3xl rounded-full" />
                <img 
                  src={hero.soccerBall} 
                  alt="Soccer Ball"
                  className="w-full h-full object-contain relative z-10 drop-shadow-[0_0_50px_rgba(255,255,255,0.05)]"
                  referrerPolicy="no-referrer"
                />
              </motion.div> 

              <motion.div 
                style={{ x: soccerX }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.8 }}
                className="absolute z-10 select-none w-[140px] md:w-[300px] top-16 md:top-20 md:-ml-60"
              >
                <img 
                  src={hero.xLogo} 
                  alt="X Logo" 
                  className="w-full h-auto brightness-0 invert"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 1 }}
              className="max-w-2xl mx-auto text-white text-base md:text-2xl font-black mb-2 uppercase tracking-[0.2em] relative z-30"
            >
              {hero.mainTitle?.trim() || canEdit ? (
                <EditableText
                  label="Hero Headline"
                  value={hero.mainTitle}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, mainTitle: val || ' ' },
                    }))
                  }
                >
                  {hero.mainTitle?.trim() ? hero.mainTitle : canEdit ? '+ Add Hero Title' : ' '}
                </EditableText>
              ) : (
                hero.mainTitle
              )}
            </motion.p>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
              className="max-w-2xl mx-auto text-white/80 text-sm md:text-base font-black mb-12 leading-relaxed uppercase tracking-[0.4em] relative z-30"
            >
              {hero.subtext?.trim() || canEdit ? (
                <EditableText
                  label="Hero Subtitle"
                  value={hero.subtext}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, subtext: val || ' ' },
                    }))
                  }
                >
                  {hero.subtext?.trim() ? hero.subtext : canEdit ? '+ Add Hero Subtitle' : ' '}
                </EditableText>
              ) : (
                hero.subtext
              )}
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-12 md:mt-24 relative z-30"
            >
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (canEdit) return;
                  document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-white text-black hover:bg-ice-blue hover:text-black px-12 py-5 rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-2xl shadow-white/5"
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
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (canEdit) return;
                  window.dispatchEvent(new CustomEvent('changePage', { detail: 'about' }));
                }}
                className="bg-white text-black hover:bg-ice-blue hover:text-black px-12 py-5 rounded-xl font-black uppercase tracking-widest text-xs flex items-center gap-3 transition-all shadow-2xl shadow-white/5"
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
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </motion.div>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="hidden absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3"
        >
          <div className="w-[1px] h-12 bg-gradient-to-b from-ice-blue to-transparent" />
          <span className="text-[10px] font-black uppercase tracking-[0.5em] text-ice-blue">Scroll</span>
        </motion.div>
      </div>
    </section>
  );
};

Builder.registerComponent(Hero, {
  name: 'Hero',
  inputs: [],
});
