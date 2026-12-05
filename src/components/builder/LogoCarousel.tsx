import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2 } from 'lucide-react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableText } from '../console/Editable';

const LogoItem: React.FC<{ logo: string; index: number }> = ({ logo, index }) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) return null;

  return (
    <div className="flex-shrink-0 flex items-center justify-center transition-all duration-500 opacity-90 hover:opacity-100 px-6 md:px-10">
      <img 
        src={logo} 
        alt={`Partner Logo ${index}`} 
        className="h-10 md:h-14 w-auto object-contain max-w-[100px] md:max-w-[140px] select-none"
        draggable={false}
        referrerPolicy="no-referrer"
        loading="eager"
        onError={() => setHasError(true)}
      />
    </div>
  );
};

export const LogoCarousel: React.FC = () => {
  const { siteConfig, updateDraftContent, canEdit, openImageEditor } = useSiteContent();
  const lc = siteConfig.content.logoCarousel;
  const scrollingLogos = [...lc.logos, ...lc.logos];

  return (
    <section id="partners" className="py-10 md:py-14 bg-white overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-6 mb-8 md:mb-10 text-center">
        <h2 className="text-zinc-900 text-lg sm:text-xl md:text-2xl lg:text-3xl font-black tracking-tight uppercase leading-snug max-w-3xl mx-auto">
          <EditableText
            label="Partners Heading Prefix"
            value={lc.headingBefore}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                logoCarousel: { ...prev.logoCarousel, headingBefore: val },
              }))
            }
          />{' '}
          <EditableText
            label="Partners Highlight 1"
            value={lc.highlight1}
            className="text-zinc-400"
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                logoCarousel: { ...prev.logoCarousel, highlight1: val },
              }))
            }
          />{' '}
          <EditableText
            label="Partners Heading Middle"
            value={lc.headingMiddle}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                logoCarousel: { ...prev.logoCarousel, headingMiddle: val },
              }))
            }
          />{' '}
          <EditableText
            label="Partners Highlight 2"
            value={lc.highlight2}
            className="text-zinc-400"
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                logoCarousel: { ...prev.logoCarousel, highlight2: val },
              }))
            }
          />
        </h2>

        {canEdit && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                openImageEditor({
                  label: 'Add Partner Logo',
                  src: '',
                  onSave: (nextUrl) => {
                    if (!nextUrl.trim()) return;
                    updateDraftContent((prev) => ({
                      ...prev,
                      logoCarousel: {
                        ...prev.logoCarousel,
                        logos: [...prev.logoCarousel.logos, nextUrl.trim()],
                      },
                    }));
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 text-white text-[10px] font-black uppercase tracking-widest hover:bg-ice-blue hover:text-black transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Partner Logo ({lc.logos.length})
            </button>
            {lc.logos.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    logoCarousel: {
                      ...prev.logoCarousel,
                      logos: prev.logoCarousel.logos.slice(0, -1),
                    },
                  }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600/15 text-red-700 text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Remove Last
              </button>
            )}
          </div>
        )}
      </div>

      <div className="relative flex">
        <motion.div 
          className="flex items-center whitespace-nowrap will-change-transform"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 60, ease: "linear", repeat: Infinity }}
        >
          {scrollingLogos.map((logo, index) => (
            <LogoItem key={`${logo}-${index}`} logo={logo} index={index} />
          ))}
        </motion.div>
        
        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
      </div>
    </section>
  );
};
