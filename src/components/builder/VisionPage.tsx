import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { SectionReveal } from './common';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const VisionPage = ({
  onBack = () => window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' })),
  backgroundColor = "bg-black",
}: {
  onBack?: () => void;
  backgroundColor?: string;
  key?: React.Key;
}) => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const vision = siteConfig.content.vision;

  return (
    <div 
      className={`min-h-screen ${backgroundColor} pb-20 overflow-hidden font-sans`}
    >
      <div className="max-w-7xl mx-auto px-6 relative z-10 pt-40 mb-12">
        <button onClick={onBack} className="mb-12 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-white transition-all group">
          <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" /> Back to Home
        </button>
        <SectionReveal>
          <div className="relative">
            <h2 className="text-[10rem] md:text-[18rem] font-black leading-none tracking-tighter text-white uppercase opacity-10 absolute -top-40 left-0 w-full text-center pointer-events-none select-none overflow-hidden whitespace-nowrap">
              {vision.title}
            </h2>
            <EditableText
              as="h2"
              label="Vision Page Title"
              value={vision.title}
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  vision: { ...prev.vision, title: val },
                }))
              }
              className="text-6xl md:text-[8rem] font-black mb-20 tracking-tighter text-ice-blue uppercase text-center relative z-20 leading-none block"
            />
          </div>
        </SectionReveal>
      </div>
      
      {/* Vision Image Grid (2x2) */}
      <div className="w-full mb-16 px-4 sm:px-6 max-w-sm sm:max-w-2xl md:max-w-4xl lg:max-w-5xl mx-auto">
        <div className="grid grid-cols-2 gap-2 sm:gap-1.5 rounded-2xl overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-zinc-950 p-1 sm:p-1.5">
          {vision.visionImages.map((item, i) => (
            <SectionReveal key={i} className="h-full">
              <div className="group relative overflow-hidden bg-zinc-900 aspect-[16/10] rounded-lg sm:rounded-xl">
                {canEdit && vision.visionImages.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftContent((prev) => ({
                        ...prev,
                        vision: {
                          ...prev.vision,
                          visionImages: prev.vision.visionImages.filter((_, idx) => idx !== i),
                        },
                      }))
                    }
                    className="absolute top-3 left-3 z-40 p-1.5 rounded-full bg-red-600/90 hover:bg-red-500 text-white shadow-lg"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <img 
                  src={item.image} 
                  alt={item.title || `Vision ${i}`} 
                  className="w-full h-full object-cover block transition-transform duration-[3000ms] group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <EditableMediaOverlay
                  src={item.image}
                  label={`Vision Photo ${i + 1}`}
                  onSave={(nextUrl) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      vision: {
                        ...prev.vision,
                        visionImages: prev.vision.visionImages.map((vi, idx) =>
                          idx === i ? { ...vi, image: nextUrl } : vi
                        ),
                      },
                    }))
                  }
                />
                <div className="absolute inset-0 bg-black/15 group-hover:bg-transparent transition-colors duration-700 pointer-events-none" />
              </div>
            </SectionReveal>
          ))}
        </div>

        {canEdit && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() =>
                updateDraftContent((prev) => ({
                  ...prev,
                  vision: {
                    ...prev.vision,
                    visionImages: [
                      ...prev.vision.visionImages,
                      {
                        image: '/vision_turf_facility.webp',
                        chapter: String(prev.vision.visionImages.length + 1).padStart(2, '0'),
                        title: 'Facility Photo',
                      },
                    ],
                  },
                }))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-[10px] font-black uppercase tracking-widest transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Add Vision Photo
            </button>
          </div>
        )}
      </div>

      {/* Modern Text Carousel */}
      <div className="relative w-full py-4 overflow-hidden bg-white mb-16">
        <motion.div 
          className="flex whitespace-nowrap will-change-transform"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 40, ease: "linear", repeat: Infinity }}
        >
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center">
              <EditableText
                as="span"
                label="Vision Marquee Text"
                value={vision.marqueeText}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    vision: { ...prev.vision, marqueeText: val },
                  }))
                }
                className="text-3xl md:text-5xl font-black text-black uppercase tracking-tighter mx-8"
              />
            </div>
          ))}
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-3 gap-16">
          {vision.sections.map((section, i) => (
            <SectionReveal key={i}>
              {canEdit && vision.sections.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      vision: {
                        ...prev.vision,
                        sections: prev.vision.sections.filter((_, idx) => idx !== i),
                      },
                    }))
                  }
                  className="mb-2 text-[10px] font-bold uppercase tracking-wider text-red-400 hover:text-red-300 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Remove Pillar
                </button>
              )}
              <EditableText
                as="h3"
                label={`Vision Pillar ${i + 1} Title`}
                value={section.title}
                richAccent
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    vision: {
                      ...prev.vision,
                      sections: prev.vision.sections.map((s, idx) =>
                        idx === i ? { ...s, title: val } : s
                      ),
                    },
                  }))
                }
                className="text-2xl font-black text-white mb-6 uppercase tracking-tighter border-b border-white/10 pb-4 block"
              />
              <EditableText
                as="p"
                label={`Vision Pillar ${i + 1} Content`}
                value={section.content}
                multiline
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    vision: {
                      ...prev.vision,
                      sections: prev.vision.sections.map((s, idx) =>
                        idx === i ? { ...s, content: val } : s
                      ),
                    },
                  }))
                }
                className="text-white/50 text-xl font-medium leading-relaxed block"
              />
            </SectionReveal>
          ))}
        </div>
      </div>
    </div>
  );
};

Builder.registerComponent(VisionPage, {
  name: 'VisionPage',
  inputs: [],
});