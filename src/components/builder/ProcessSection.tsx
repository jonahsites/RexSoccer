import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Plus, Trash2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SectionReveal } from './common';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableText } from '../console/Editable';

interface StackingCardProps {
  item: { id: string; number: string; title: string; description: string };
  index: number;
  total: number;
  scrollYProgress: any;
  canEdit: boolean;
  onUpdate: (field: 'number' | 'title' | 'description', val: string) => void;
  onRemove: () => void;
  key?: React.Key;
}

const StackingCard = ({ 
  item, 
  index, 
  total, 
  scrollYProgress,
  canEdit,
  onUpdate,
  onRemove,
}: StackingCardProps) => {
  const start = index / Math.max(total, 1);
  const scale = useTransform(scrollYProgress, [start, 1], [1, 1 - (total - index) * 0.03]);
  const topOffset = 130 + index * 18;

  return (
    <div 
      className="sticky w-full mb-[5vh] last:mb-0" 
      style={{ top: `${topOffset}px` }}
    >
      <motion.div
        style={{ scale }}
        className="bg-[#18181b]/95 border border-white/10 rounded-2xl md:rounded-3xl py-6 px-7 md:py-8 md:px-12 shadow-[0_30px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl origin-top transition-colors hover:border-white/20 flex flex-col items-start text-left relative"
      >
        {canEdit && total > 1 && (
          <button
            type="button"
            onClick={onRemove}
            className="absolute top-5 right-5 p-2 rounded-full bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white transition-colors"
            title="Remove Step"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        <EditableText
          as="div"
          label={`Step ${index + 1} Number`}
          value={item.number}
          onSave={(val) => onUpdate('number', val)}
          className="text-ice-blue font-black text-3xl md:text-4xl tracking-tight mb-3 md:mb-4 select-none"
        />

        <EditableText
          as="h3"
          label={`Step ${index + 1} Title`}
          value={item.title}
          onSave={(val) => onUpdate('title', val)}
          className="text-white font-bold text-2xl md:text-3xl tracking-tight leading-snug mb-2"
        />

        <EditableText
          as="p"
          label={`Step ${index + 1} Description`}
          value={item.description}
          multiline
          onSave={(val) => onUpdate('description', val)}
          className="text-zinc-400 text-sm md:text-base font-normal leading-relaxed max-w-4xl"
        />
      </motion.div>
    </div>
  );
};

export const ProcessSection = ({ backgroundColor = "bg-black" }: { backgroundColor?: string; key?: React.Key }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const process = siteConfig.content.process;
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  return (
    <section 
      id="process" 
      ref={containerRef}
      className={cn("py-28 md:py-36 px-6 relative z-10", backgroundColor)}
    >
      <div className="max-w-7xl mx-auto">
        <SectionReveal className="mb-14 md:mb-20 text-center md:text-left">
          <EditableText
            as="h2"
            label="Process Section Title"
            value={process.title}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                process: { ...prev.process, title: val },
              }))
            }
            className="text-4xl md:text-6xl lg:text-7xl font-black leading-[0.95] tracking-tighter text-white uppercase mb-4 block"
          />
          {(process.description || canEdit) && (
            <EditableText
              as="p"
              label="Process Section Description"
              value={process.description}
              multiline
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  process: { ...prev.process, description: val },
                }))
              }
              className="text-white/40 text-sm md:text-base font-light leading-relaxed max-w-3xl block"
            />
          )}
        </SectionReveal>

        <div className="flex flex-col relative pb-[25vh]">
          {process.items.map((item, i) => (
            <StackingCard
              key={item.id}
              item={item}
              index={i}
              total={process.items.length}
              scrollYProgress={scrollYProgress}
              canEdit={canEdit}
              onUpdate={(field, val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  process: {
                    ...prev.process,
                    items: prev.process.items.map((it, idx) =>
                      idx === i ? { ...it, [field]: val } : it
                    ),
                  },
                }))
              }
              onRemove={() =>
                updateDraftContent((prev) => ({
                  ...prev,
                  process: {
                    ...prev.process,
                    items: prev.process.items.filter((_, idx) => idx !== i),
                  },
                }))
              }
            />
          ))}

          {canEdit && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    process: {
                      ...prev.process,
                      items: [
                        ...prev.process.items,
                        {
                          id: `step-${Date.now()}`,
                          number: String(prev.process.items.length + 1).padStart(2, '0'),
                          title: 'New step',
                          description: 'Describe what happens during this phase of training.',
                        },
                      ],
                    },
                  }))
                }
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-xs font-black uppercase tracking-widest transition-all"
              >
                <Plus className="w-4 h-4" /> Add Process Step
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
