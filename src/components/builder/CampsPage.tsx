import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableText } from '../console/Editable';

export const CampsPage = ({
  onBack = () => window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' })),
  backgroundColor = "bg-black",
}: {
  onBack?: () => void;
  backgroundColor?: string;
}) => {
  const { siteConfig, updateDraftContent } = useSiteContent();
  const camps = siteConfig.content.camps;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`min-h-screen ${backgroundColor} flex items-center justify-center px-6`}
    >
      <div className="text-center">
        <button onClick={onBack} className="mb-12 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-ice-blue transition-all cursor-pointer">
          <ArrowRight className="w-4 h-4 rotate-180" /> Back to Home
        </button>
        <EditableText
          as="h2"
          label="Camps Headline"
          value={camps.title}
          onSave={(val) =>
            updateDraftContent((prev) => ({
              ...prev,
              camps: { ...prev.camps, title: val },
            }))
          }
          className="text-6xl md:text-9xl font-black tracking-tighter text-white uppercase mb-4 whitespace-nowrap block"
        />
        <EditableText
          as="p"
          label="Camps Subtitle"
          value={camps.subtitle}
          onSave={(val) =>
            updateDraftContent((prev) => ({
              ...prev,
              camps: { ...prev.camps, subtitle: val },
            }))
          }
          className="text-ice-blue font-black uppercase tracking-[0.4em] text-xs block"
        />
      </div>
    </motion.div>
  );
};

Builder.registerComponent(CampsPage, {
  name: 'CampsPage',
  inputs: [],
});
