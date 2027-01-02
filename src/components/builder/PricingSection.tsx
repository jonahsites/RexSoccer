import React, { useState } from 'react';
import { Builder } from '@builder.io/react';
import { X, ChevronRight, CheckCircle2, Loader2, MapPin, Calendar, Clock, FileSignature } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { SectionReveal } from './common';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableText } from '../console/Editable';
import { PricingCardItem, PricingCategoryContent } from '../../types/siteContent';

const TIME_WINDOWS = [
  'Morning (8:00 AM – 11:30 AM)',
  'Midday (12:00 PM – 3:00 PM)',
  'Afternoon (3:30 PM – 6:00 PM)',
  'Evening (6:00 PM – 8:30 PM)',
];

export const PricingSection = ({ backgroundColor = "bg-black" }: { backgroundColor?: string; key?: React.Key }) => {
  const [activeTab, setActiveTab] = useState<'private' | 'duo' | 'trio' | 'group'>('private');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedPackageLabel, setSelectedPackageLabel] = useState('');

  // Booking request form state
  const [playerName, setPlayerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState(TIME_WINDOWS[2]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [bookingReceipt, setBookingReceipt] = useState<{
    bookingRef: string;
    email: string;
    packageLabel: string;
    preferredLocation: string;
    preferredDate: string;
    preferredTime: string;
    emailed: boolean;
  } | null>(null);

  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const pricing = siteConfig.content.pricing;
  const locations = siteConfig.content.locations.items;
  const footer = siteConfig.content.footer;

  const tabKeyMap: Record<'private' | 'duo' | 'trio' | 'group', 'privateTab' | 'duoTab' | 'trioTab' | 'groupTab'> = {
    private: 'privateTab',
    duo: 'duoTab',
    trio: 'trioTab',
    group: 'groupTab',
  };

  const currentTabKey = tabKeyMap[activeTab];
  const currentTab: PricingCategoryContent = pricing[currentTabKey];

  const allPackages = (['private', 'duo', 'trio', 'group'] as const).flatMap((tabId) => {
    const tab = pricing[tabKeyMap[tabId]];
    return tab.cards.map((c) => ({
      id: c.id,
      summary: `${tab.title.replace(' TRAINING', '')} — ${c.label} (${c.price})`,
    }));
  });

  const handleBook = (card: PricingCardItem) => {
    if (canEdit) return;
    const summary = `${currentTab.title.replace(' TRAINING', '')} — ${card.label} (${card.price})`;
    setSelectedPackageLabel(summary);
    setPreferredLocation(locations[0]?.city || locations[0]?.address || 'Port St. Lucie, FL');
    setSubmitError(null);
    setSubmitted(false);
    setBookingReceipt(null);
    setShowBookingModal(true);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const cleanedName = playerName.trim();
    const cleanedEmail = email.trim();
    if (!cleanedName || cleanedName.length > 100) {
      setSubmitError('Please enter a valid player or parent name.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanedEmail)) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (!preferredDate) {
      setSubmitError('Please choose a preferred training date.');
      return;
    }

    const bookingRef = `REX-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const messageLines = [
      `Reference: ${bookingRef}`,
      `Session Request: ${selectedPackageLabel}`,
      `Preferred Location: ${preferredLocation}`,
      `Preferred Date: ${preferredDate}`,
      `Preferred Time: ${preferredTime}`,
      phone.trim() ? `Phone: ${phone.trim()}` : null,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
    ].filter(Boolean);

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'contact_messages'), {
        name: cleanedName,
        email: cleanedEmail,
        message: messageLines.join('\n').slice(0, 5000),
        createdAt: serverTimestamp(),
      });

      let emailed = false;
      try {
        const emailRes = await fetch('/api/bookings/confirm-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingRef,
            playerName: cleanedName,
            email: cleanedEmail,
            packageLabel: selectedPackageLabel,
            preferredLocation,
            preferredDate,
            preferredTime,
            phone: phone.trim(),
            notes: notes.trim(),
          }),
        });
        if (emailRes.ok) {
          const data = (await emailRes.json()) as { emailed?: boolean };
          emailed = Boolean(data.emailed);
        }
      } catch {
        emailed = false;
      }

      setBookingReceipt({
        bookingRef,
        email: cleanedEmail,
        packageLabel: selectedPackageLabel,
        preferredLocation,
        preferredDate,
        preferredTime,
        emailed,
      });
      setSubmitted(true);
      setPlayerName('');
      setEmail('');
      setPhone('');
      setPreferredDate('');
      setNotes('');
    } catch {
      setSubmitError(
        `We couldn't submit your request right now. Please call ${footer.phoneNumber} or email ${footer.email}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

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

  const todayIso = new Date().toISOString().split('T')[0];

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
                className={`px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                  activeTab === tabId
                    ? 'bg-white text-black shadow-lg shadow-white/10 scale-105'
                    : 'bg-zinc-900/90 text-white/50 border border-white/5 hover:text-white hover:border-white/20'
                }`}
              >
                {tabId.charAt(0).toUpperCase() + tabId.slice(1)}
              </button>
            ))}
          </div>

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
                  type="button"
                  onClick={() => handleBook(card)}
                  className={
                    isDark
                      ? 'w-full py-4 px-6 rounded-full font-black text-xs uppercase tracking-widest bg-ice-blue text-black hover:bg-white hover:text-black transition-all duration-300 flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(125,211,252,0.45)] hover:shadow-[0_0_28px_rgba(125,211,252,0.7)] group cursor-pointer'
                      : 'w-full py-4 px-6 rounded-full font-black text-xs uppercase tracking-widest bg-ice-blue text-black hover:bg-black hover:text-white transition-all duration-300 flex items-center justify-center gap-1.5 shadow-md group cursor-pointer'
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

      {/* Native REX Soccer Booking Modal (no Square branding or iframe) */}
      <AnimatePresence>
        {showBookingModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBookingModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md cursor-pointer"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ duration: 0.22 }}
              className="relative w-full max-w-2xl max-h-[92vh] bg-zinc-950 rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-white/15"
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-white/10 flex justify-between items-center bg-zinc-950">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ice-blue">
                    REX Soccer Training
                  </p>
                  <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
                    Book Your Session
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  aria-label="Close booking form"
                  className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="overflow-y-auto p-6 sm:p-7">
                {submitted ? (
                  <div className="py-6 sm:py-8 text-center space-y-5">
                    <div className="w-14 h-14 mx-auto rounded-full bg-ice-blue/15 border border-ice-blue/40 flex items-center justify-center">
                      <CheckCircle2 className="w-7 h-7 text-ice-blue" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-2xl font-black uppercase tracking-tight text-white">
                        Booking Confirmed
                      </h4>
                      <p className="text-sm text-white/65 max-w-md mx-auto leading-relaxed">
                        {bookingReceipt?.emailed ? (
                          <>
                            Thank you for booking with REX Soccer Training! We emailed a confirmation with all your session details and the waiver link to{' '}
                            <span className="text-white font-semibold">{bookingReceipt.email}</span>.
                          </>
                        ) : (
                          <>
                            Thank you for booking with REX Soccer Training! Your request has been received. Please sign the Participant Waiver before your first session using the button below.
                          </>
                        )}
                      </p>
                      {bookingReceipt && (
                        <p className="text-xs font-mono text-ice-blue tracking-widest uppercase pt-1">
                          Ref: {bookingReceipt.bookingRef}
                        </p>
                      )}
                    </div>

                    {bookingReceipt && (
                      <div className="text-left rounded-2xl bg-black/60 border border-white/10 p-4 space-y-1.5 text-xs text-white/75 max-w-md mx-auto">
                        <p><span className="text-white/45 font-semibold uppercase tracking-wider mr-1.5">Package:</span><span className="text-white">{bookingReceipt.packageLabel}</span></p>
                        <p><span className="text-white/45 font-semibold uppercase tracking-wider mr-1.5">Location:</span><span className="text-white">{bookingReceipt.preferredLocation}</span></p>
                        <p><span className="text-white/45 font-semibold uppercase tracking-wider mr-1.5">Date:</span><span className="text-white">{bookingReceipt.preferredDate}</span></p>
                        <p><span className="text-white/45 font-semibold uppercase tracking-wider mr-1.5">Time:</span><span className="text-white">{bookingReceipt.preferredTime}</span></p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowBookingModal(false);
                          window.dispatchEvent(new CustomEvent('navigatePath', { detail: '/contract' }));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-ice-blue hover:bg-white text-black font-black uppercase tracking-widest text-xs transition-colors cursor-pointer"
                      >
                        <FileSignature className="w-4 h-4" />
                        Sign Participant Waiver
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBookingModal(false)}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold uppercase tracking-widest text-xs transition-colors cursor-pointer"
                      >
                        Done
                      </button>
                    </div>

                    <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3 text-xs text-white/55">
                      <a href={`tel:${footer.phoneNumber.replace(/[^0-9+]/g, '')}`} className="hover:text-ice-blue underline underline-offset-4">
                        {footer.phoneNumber}
                      </a>
                      <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>
                      <a href={`mailto:${footer.email}`} className="hover:text-ice-blue underline underline-offset-4">
                        {footer.email}
                      </a>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitBooking} className="space-y-5">
                    {/* Package Select */}
                    <div className="space-y-1.5">
                      <label htmlFor="booking-package" className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                        Training Package
                      </label>
                      <select
                        id="booking-package"
                        value={selectedPackageLabel}
                        onChange={(e) => setSelectedPackageLabel(e.target.value)}
                        className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
                      >
                        {allPackages.map((pkg) => (
                          <option key={pkg.id} value={pkg.summary}>
                            {pkg.summary}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Location */}
                    <div className="space-y-1.5">
                      <label htmlFor="booking-location" className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                        <MapPin className="w-3.5 h-3.5 text-ice-blue" /> Preferred Location
                      </label>
                      <select
                        id="booking-location"
                        value={preferredLocation}
                        onChange={(e) => setPreferredLocation(e.target.value)}
                        className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
                      >
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.city}>
                            {loc.address} — {loc.city}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Date & Time */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="booking-date" className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                          <Calendar className="w-3.5 h-3.5 text-ice-blue" /> Preferred Date
                        </label>
                        <input
                          id="booking-date"
                          type="date"
                          min={todayIso}
                          required
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="booking-time" className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                          <Clock className="w-3.5 h-3.5 text-ice-blue" /> Time Window
                        </label>
                        <select
                          id="booking-time"
                          value={preferredTime}
                          onChange={(e) => setPreferredTime(e.target.value)}
                          className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
                        >
                          {TIME_WINDOWS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Contact info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="booking-name" className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                          Player / Parent Name
                        </label>
                        <input
                          id="booking-name"
                          type="text"
                          required
                          maxLength={100}
                          placeholder="Full name"
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="booking-email" className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                          Email Address
                        </label>
                        <input
                          id="booking-email"
                          type="email"
                          required
                          maxLength={256}
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="booking-phone" className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                        Phone Number <span className="text-white/35 normal-case font-normal">(optional)</span>
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        maxLength={32}
                        placeholder="(772) 555-0199"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="booking-notes" className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                        Player Age / Goals <span className="text-white/35 normal-case font-normal">(optional)</span>
                      </label>
                      <textarea
                        id="booking-notes"
                        rows={3}
                        maxLength={1000}
                        placeholder="Share age group, position, or any scheduling notes."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none resize-none"
                      />
                    </div>

                    {submitError && (
                      <p className="text-xs text-red-400 font-medium">{submitError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[48px] py-3.5 px-6 rounded-xl bg-ice-blue hover:bg-white disabled:opacity-60 text-black font-black uppercase tracking-[0.16em] text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {submitting ? 'Sending Request...' : 'Request Training Slot'}
                    </button>
                  </form>
                )}
              </div>

              {/* Clean REX-only footer */}
              <div className="px-6 py-4 bg-zinc-950 border-t border-white/10 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
                  Direct booking with REX Soccer Training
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