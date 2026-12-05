import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const TeamPage = ({
  onBack = () => window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' })),
  backgroundColor = "bg-black",
}: {
  onBack?: () => void;
  backgroundColor?: string;
}) => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const teamData = siteConfig.content.team;

  const updateMember = (index: number, field: 'name' | 'role' | 'bio' | 'img', value: string) => {
    updateDraftContent((prev) => ({
      ...prev,
      team: {
        ...prev.team,
        members: prev.team.members.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
      },
    }));
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`min-h-screen ${backgroundColor} pt-40 pb-32`}
    >
      <div className="w-full px-6 md:px-12 lg:px-20">
        <button onClick={onBack} className="mb-12 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-white transition-all group">
          <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" /> Back to Home
        </button>
        
        <EditableText
          as="h2"
          label="Team Page Title"
          value={teamData.title}
          richAccent
          onSave={(val) =>
            updateDraftContent((prev) => ({
              ...prev,
              team: { ...prev.team, title: val },
            }))
          }
          className="text-4xl md:text-8xl font-black mb-16 tracking-tighter text-white uppercase block"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 lg:gap-16 xl:gap-24">
          {teamData.members.map((member, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative aspect-[4/5] overflow-hidden border border-white/10 group bg-zinc-900"
            >
              {canEdit && teamData.members.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      team: {
                        ...prev.team,
                        members: prev.team.members.filter((_, idx) => idx !== i),
                      },
                    }))
                  }
                  className="absolute top-3 left-3 z-40 p-2 rounded-full bg-red-600/90 hover:bg-red-500 text-white shadow-lg"
                  title="Remove Team Member"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              <img 
                src={member.img} 
                alt={member.name} 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                referrerPolicy="no-referrer"
              />

              <EditableMediaOverlay
                src={member.img}
                label={`Member ${i + 1} Photo`}
                onSave={(nextUrl) => updateMember(i, 'img', nextUrl)}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black from-5% via-black/80 via-22% to-transparent to-42% flex flex-col justify-end p-6 md:p-8 opacity-90 group-hover:opacity-100 transition-all duration-300">
                <div className="mb-3">
                  <EditableText
                    as="span"
                    label={`Member ${i + 1} Role`}
                    value={member.role}
                    onSave={(val) => updateMember(i, 'role', val)}
                    className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1"
                  />
                  <EditableText
                    as="h3"
                    label={`Member ${i + 1} Name`}
                    value={member.name}
                    onSave={(val) => updateMember(i, 'name', val)}
                    className="text-xl md:text-2xl font-black text-white leading-tight uppercase tracking-tight block"
                  />
                </div>
                <EditableText
                  as="p"
                  label={`Member ${i + 1} Bio`}
                  value={member.bio}
                  multiline
                  onSave={(val) => updateMember(i, 'bio', val)}
                  className="text-xs text-white/50 font-medium leading-relaxed line-clamp-3 block"
                />
              </div>
            </motion.div>
          ))}
        </div>

        {canEdit && (
          <div className="mt-10">
            <button
              type="button"
              onClick={() =>
                updateDraftContent((prev) => ({
                  ...prev,
                  team: {
                    ...prev.team,
                    members: [
                      ...prev.team.members,
                      {
                        name: 'New Coach',
                        role: 'Technical Trainer',
                        bio: 'Collegiate and academy coaching experience focused on player development.',
                        img: 'https://lh3.googleusercontent.com/d/1jdej0iD9FEi54lTyWgxPqBndBoXH7nMa',
                      },
                    ],
                  },
                }))
              }
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-xs font-black uppercase tracking-widest transition-all"
            >
              <Plus className="w-4 h-4" /> Add Team Member
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

Builder.registerComponent(TeamPage, {
  name: 'TeamPage',
  inputs: [],
});