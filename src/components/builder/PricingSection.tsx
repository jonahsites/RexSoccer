import React, { useState } from 'react';
import { Builder } from '@builder.io/react';
import { X, ExternalLink, ChevronRight, Link2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SectionReveal } from './common';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableText } from '../console/Editable';
import { PricingCategoryContent } from '../../types/siteContent';

export const PricingSection = ({ backgroundColor = "bg-black" }: { backgroundColor?: string; key?: React.Key }) => {
  const [activeTab, setActiveTab] = useState<'private' | 'duo' | 'trio' | 'group'>('private');
  const [showCalendar, setShowCalendar] = useState(false);

  const { siteConfig, updateDraftContent, canEdit, openTextEditor } = useSiteContent();
  const pricing = siteConfig.content.pricing;

  const handleBook = () => {
    if (canEdit) return;
    setShowCalendar(true);
  };

  const tabKeyMap: Record<'private' | 'duo' | 'trio' | 'group', 'privateTab' | 'duoTab' | 'trioTab' | 'groupTab'> = {
    private: 'privateTab',
    duo: 'duoTab',
    trio: 'trioTab',
    group: 'groupTab',
  };

  const currentTabKey = tabKeyMap[activeTab];
  const currentTab: PricingCategoryContent = pricing[currentTabKey];

  const updateCurrentTab = (updater: (prev: PricingCategoryContent) => PricingCategoryContent) => {
    updateDraftContent((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        [currentTabKey]: updater(prev.pricing[currentTabKey]),
      },
    }));
  };

  const updateCard = (cardId: string, field: 'label' | 'price' | 'sublabel' | 'buttonText', value: string) => {
    updateCurrentTab((tab) => ({
      ...tab,
      cards: tab.cards.map((c) => (c.id === cardId ? { ...c, [field]: value } : c)),
    }));
  };

  return (
    <section id="pricing" className={`relative py-32 px-6 ${backgroundColor} overflow-hidden`}>
      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Header & Tabs */}
        <SectionReveal className="text-center mb-16">
          <EditableText
            as="span"
            label="Pricing Eyebrow"
            value={pricing.badgeText}
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                pricing: { ...prev.pricing, badgeText: val },
              }))
            }
            className="text-ice-blue font-black uppercase tracking-[0.25em] text-xs mb-6 block"
          />

          {/* Tab Selector */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            {(['private', 'duo', 'trio', 'group'] as const).map((tabId) => (
              <button
                key={tabId}
                onClick={() => setActiveTab(tabId)}
                className={`px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all duration-300 ${
                  activeTab === tabId
                    ? 'bg-white text-black shadow-lg shadow-white/10 scale-105'
                    : 'bg-zinc-900/90 text-white/50 border border-white/5 hover:text-white hover:border-white/20'
                }`}
              >
                {tabId.charAt(0).toUpperCase() + tabId.slice(1)}
              </button>
            ))}
          </div>

          {canEdit && (
            <div className="mb-6">
              <button
                type="button"
                onClick={() =>
                  openTextEditor({
                    label: 'Square Booking URL',
                    value: pricing.bookingUrl,
                    hint: 'URL opened when users click BOOK NOW.',
                    onSave: (val) =>
                      updateDraftContent((prev) => ({
                        ...prev,
                        pricing: { ...prev.pricing, bookingUrl: val },
                      })),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-ice-blue hover:text-black text-ice-blue border border-ice-blue/30 text-[10px] font-black uppercase tracking-widest transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" /> Edit Booking URL
              </button>
            </div>
          )}

          {/* Dynamic Headline & Subtitle */}
          <motion.div
            key={`${activeTab}-header`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <EditableText
              as="h2"
              label={`${activeTab} Headline`}
              value={currentTab.title}
              onSave={(val) => updateCurrentTab((tab) => ({ ...tab, title: val }))}
              className="text-5xl md:text-8xl font-black mb-6 tracking-tight text-white uppercase font-display block"
            />
            <EditableText
              as="p"
              label={`${activeTab} Description`}
              value={currentTab.description}
              multiline
              onSave={(val) => updateCurrentTab((tab) => ({ ...tab, description: val }))}
              className="text-white/60 text-base md:text-lg font-normal max-w-2xl mx-auto leading-relaxed block"
            />
          </motion.div>
        </SectionReveal>

        {/* Pricing Cards */}
        <motion.div
          key={`${activeTab}-cards`}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className={
            currentTab.cards.length > 1
              ? 'grid md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-24'
              : 'max-w-md mx-auto mb-24'
          }
        >
          {currentTab.cards.map((card, idx) => {
            const isDark = Boolean(card.featured);
            return (
              <div
                key={card.id}
                className={
                  isDark
                    ? 'p-8 md:p-10 rounded-[2.5rem] bg-[#141416] text-white border border-ice-blue/30 shadow-[0_0_25px_rgba(125,211,252,0.18)] flex flex-col justify-between items-center text-center transition-all duration-300 hover:-translate-y-1 hover:border-ice-blue/50 hover:shadow-[0_0_35px_rgba(125,211,252,0.28)] min-h-[380px]'
                    : 'p-7 md:p-9 rounded-[2.5rem] bg-[#f5f5f7] text-black shadow-2xl flex flex-col justify-between items-center text-center transition-all duration-300 hover:-translate-y-1 min-h-[370px]'
                }
              >
                <EditableText
                  as="span"
                  label={`Card ${idx + 1} Label`}
                  value={card.label}
                  onSave={(val) => updateCard(card.id, 'label', val)}
                  className={isDark ? 'text-zinc-400 font-bold text-sm tracking-tight' : 'text-zinc-600 font-bold text-sm tracking-tight'}
                />
                <div className="my-6">
                  <EditableText
                    as="span"
                    label={`Card ${idx + 1} Price`}
                    value={card.price}
                    onSave={(val) => updateCard(card.id, 'price', val)}
                    className={
                      isDark
                        ? 'text-6xl md:text-7xl font-black font-display tracking-tight text-white block'
                        : 'text-6xl md:text-7xl font-black font-display tracking-tight text-black block'
                    }
                  />
                  <EditableText
                    as="span"
                    label={`Card ${idx + 1} Sublabel`}
                    value={card.sublabel}
                    onSave={(val) => updateCard(card.id, 'sublabel', val)}
                    className={
                      isDark
                        ? 'block text-[11px] font-bold text-zinc-400 uppercase tracking-widest mt-2'
                        : 'block text-[11px] font-bold text-zinc-500 uppercase tracking-widest mt-2'
                    }
                  />
                </div>
                <button
                  onClick={handleBook}
                  className={
                    isDark
                      ? 'w-full py-4 px-6 rounded-full font-black text-xs uppercase tracking-widest bg-ice-blue text-black hover:bg-white hover:text-black transition-all duration-300 flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(125,211,252,0.45)] hover:shadow-[0_0_28px_rgba(125,211,252,0.7)] group'
                      : 'w-full py-4 px-6 rounded-full font-black text-xs uppercase tracking-widest bg-ice-blue text-black hover:bg-black hover:text-white transition-all duration-300 flex items-center justify-center gap-1.5 shadow-md group'
                  }
                >
                  <EditableText
                    label={`Card ${idx + 1} Button`}
                    value={card.buttonText}
                    onSave={(val) => updateCard(card.id, 'buttonText', val)}
                  />
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            );
          })}
        </motion.div>

      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {showCalendar && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCalendar(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md cursor-pointer"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl h-full max-h-[90vh] bg-zinc-900 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col border border-white/5"
            >
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-zinc-900">
                <h3 className="text-xl font-black uppercase tracking-tight text-white">Book Your Session</h3>
                <div className="flex items-center gap-3">
                  <a
                    href={pricing.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-white/10 text-white/70 hover:text-white rounded-full transition-colors flex items-center gap-2 text-xs font-bold"
                    title="Open Square in new tab"
                  >
                    <ExternalLink className="w-5 h-5" />
                  </a>
                  <button
                    onClick={() => setShowCalendar(false)}
                    className="p-2 hover:bg-white/5 rounded-full transition-colors text-white"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <div className="flex-grow w-full h-full bg-white">
                <iframe
                  src={pricing.bookingUrl}
                  className="w-full h-full border-none"
                  title="Square Appointment Booking"
                />
              </div>
              <div className="p-4 bg-zinc-900 border-t border-white/5 text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/30">
                  Secure booking via Square Appointments
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

Builder.registerComponent(PricingSection, {
  name: 'PricingSection',
  inputs: [],
});