import React from 'react';
import { Builder } from '@builder.io/react';
import { Plus, Trash2 } from 'lucide-react';
import { SectionReveal } from './common';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const PolicySection = ({ backgroundColor = "bg-black" }: { backgroundColor?: string }) => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const policySection = siteConfig.content.policy;

  return (
    <section id="policy" className={`relative py-24 px-6 ${backgroundColor} overflow-hidden`}>
      {policySection.backgroundImage && (
        <img 
          src={policySection.backgroundImage}
          alt=""
          className="absolute -right-10 md:right-0 top-1/2 -translate-y-1/2 h-[110%] md:h-[130%] max-h-[750px] w-auto max-w-none opacity-30 md:opacity-40 pointer-events-none object-contain object-right select-none z-0"
          referrerPolicy="no-referrer"
        />
      )}

      <EditableMediaOverlay
        src={policySection.backgroundImage}
        label="Policy Graphic"
        positionClass="top-6 right-6"
        onSave={(nextUrl) =>
          updateDraftContent((prev) => ({
            ...prev,
            policy: { ...prev.policy, backgroundImage: nextUrl },
          }))
        }
      />

      <div className="max-w-7xl mx-auto relative z-10">
        <SectionReveal>
          <div className="max-w-5xl mx-auto bg-zinc-900/50 backdrop-blur-[2px] border border-white/5 rounded-[3rem] p-12 md:p-20 flex flex-col gap-16">
            <div className="grid md:grid-cols-2 gap-16">
              <div>
                <EditableText
                  as="h3"
                  label="Duo Policy Title"
                  value={policySection.duoTitle}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      policy: { ...prev.policy, duoTitle: val },
                    }))
                  }
                  className="text-3xl font-black tracking-tighter text-white mb-8 uppercase block"
                />
                <EditableText
                  as="p"
                  label="Duo Policy Text"
                  value={policySection.duoText}
                  multiline
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      policy: { ...prev.policy, duoText: val },
                    }))
                  }
                  className="text-white/40 text-sm font-medium leading-relaxed block"
                />
              </div>

              <div>
                <EditableText
                  as="h3"
                  label="Academy Rules Title"
                  value={policySection.rulesTitle}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      policy: { ...prev.policy, rulesTitle: val },
                    }))
                  }
                  className="text-3xl font-black tracking-tighter text-white mb-8 uppercase block"
                />
                <div className="space-y-6">
                  {policySection.policies.map((rule, i) => (
                    <div key={i} className="flex items-start gap-4 group/rule">
                      <div className="w-1.5 h-1.5 rounded-full bg-ice-blue mt-2 shrink-0" />
                      <EditableText
                        as="p"
                        label={`Rule ${i + 1}`}
                        value={rule}
                        multiline
                        onSave={(val) =>
                          updateDraftContent((prev) => ({
                            ...prev,
                            policy: {
                              ...prev.policy,
                              policies: prev.policy.policies.map((r, idx) => (idx === i ? val : r)),
                            },
                          }))
                        }
                        className="text-white/40 text-xs font-bold uppercase tracking-wider leading-relaxed flex-1"
                      />
                      {canEdit && policySection.policies.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftContent((prev) => ({
                              ...prev,
                              policy: {
                                ...prev.policy,
                                policies: prev.policy.policies.filter((_, idx) => idx !== i),
                              },
                            }))
                          }
                          className="text-red-400 hover:text-red-300 p-1"
                          title="Remove Rule"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraftContent((prev) => ({
                          ...prev,
                          policy: {
                            ...prev.policy,
                            policies: [...prev.policy.policies, 'New academy policy rule.'],
                          },
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-ice-blue hover:text-black text-ice-blue text-[10px] font-black uppercase tracking-widest border border-ice-blue/30 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Rule
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-16 border-t border-white/10 text-center">
              <EditableText
                as="p"
                label="Policy Tagline"
                value={policySection.tagline}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    policy: { ...prev.policy, tagline: val },
                  }))
                }
                className="text-3xl font-black tracking-widest uppercase text-white/10 italic block"
              />
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
};

Builder.registerComponent(PolicySection, {
  name: 'PolicySection',
  inputs: [],
});
