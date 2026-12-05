import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { CustomPage, TemplateCardItem, TemplateGalleryItem, TemplateInfoBlock } from '../../types/siteContent';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from './Editable';
import { RichAccentText } from './RichAccentText';
import { SectionReveal } from '../builder/common';
import { Footer } from '../builder/Footer';

export const CustomTemplatePage: React.FC<{
  page: CustomPage;
  onBack: () => void;
}> = ({ page, onBack }) => {
  const { canEdit, updateCustomPage } = useSiteContent();
  const { template, data } = page;

  const updateData = (updater: (prev: CustomPage['data']) => CustomPage['data']) => {
    updateCustomPage(page.id, (prev) => ({
      ...prev,
      data: updater(prev.data),
    }));
  };

  const handleCtaAction = () => {
    const target = data.ctaTarget || 'home';
    if (target === 'pricing' || target === 'locations' || target === 'contact') {
      window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
      setTimeout(() => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      window.dispatchEvent(new CustomEvent('changePage', { detail: target }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // 1. Coming Soon Template (Matches MerchPage & CampsPage)
  if (template === 'coming_soon') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="min-h-screen bg-black flex items-center justify-center px-6"
      >
        <div className="text-center">
          <button
            onClick={onBack}
            className="mb-12 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-ice-blue transition-all cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 rotate-180" /> Back to Home
          </button>
          <EditableText
            as="h2"
            label="Page Headline"
            value={data.headline}
            onSave={(val) => updateData((d) => ({ ...d, headline: val }))}
            className="text-6xl md:text-9xl font-black tracking-tighter text-white uppercase mb-4 whitespace-nowrap block"
          />
          <EditableText
            as="p"
            label="Blue Subtitle"
            value={data.subheadline}
            onSave={(val) => updateData((d) => ({ ...d, subheadline: val }))}
            className="text-ice-blue font-black uppercase tracking-[0.4em] text-xs block"
          />
        </div>
      </motion.div>
    );
  }

  return (
    <div className="min-h-screen bg-black overflow-hidden font-sans text-white selection:bg-ice-blue selection:text-black">
      {/* Header */}
      <div className="max-w-7xl mx-auto px-6 relative z-10 pt-36 pb-12">
        <div className="flex items-center justify-between mb-10">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-white/50 hover:text-white transition-all group cursor-pointer bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/10"
          >
            <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform text-ice-blue" /> Back to Home
          </button>

          <EditableText
            as="span"
            label="Eyebrow Label"
            value={data.eyebrow || 'REX SOCCER'}
            onSave={(val) => updateData((d) => ({ ...d, eyebrow: val }))}
            className="text-[11px] font-mono tracking-widest text-ice-blue uppercase font-bold"
          />
        </div>

        <SectionReveal>
          <div className="text-center max-w-4xl mx-auto">
            <EditableText
              as="h2"
              label="Page Headline"
              value={data.headline}
              richAccent
              onSave={(val) => updateData((d) => ({ ...d, headline: val }))}
              className="text-4xl md:text-7xl font-black mb-5 tracking-tight text-white uppercase leading-none block"
            />
            <EditableText
              as="p"
              label="Page Subheadline"
              value={data.subheadline}
              multiline
              onSave={(val) => updateData((d) => ({ ...d, subheadline: val }))}
              className="text-white/55 text-base md:text-lg font-light max-w-2xl mx-auto block"
            />
          </div>
        </SectionReveal>
      </div>

      {/* 2. Story Template */}
      {template === 'story' && (
        <section className="max-w-7xl mx-auto px-6 py-12 md:py-20">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 space-y-6">
              <EditableText
                as="h3"
                label="Story Heading"
                value={data.storyTitle}
                richAccent
                onSave={(val) => updateData((d) => ({ ...d, storyTitle: val }))}
                className="text-3xl md:text-5xl font-black tracking-tighter text-white uppercase leading-tight block"
              />
              <div className="space-y-4">
                {data.storyParagraphs.map((para, idx) => (
                  <div key={idx} className="relative group/para">
                    <EditableText
                      as="p"
                      label={`Paragraph ${idx + 1}`}
                      value={para}
                      multiline
                      onSave={(val) =>
                        updateData((d) => ({
                          ...d,
                          storyParagraphs: d.storyParagraphs.map((p, i) => (i === idx ? val : p)),
                        }))
                      }
                      className="text-white/70 text-base md:text-lg leading-relaxed block"
                    />
                    {canEdit && data.storyParagraphs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateData((d) => ({
                            ...d,
                            storyParagraphs: d.storyParagraphs.filter((_, i) => i !== idx),
                          }))
                        }
                        className="mt-1 text-[10px] font-bold uppercase tracking-wider text-red-400 hover:text-red-300 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Remove paragraph
                      </button>
                    )}
                  </div>
                ))}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({
                        ...d,
                        storyParagraphs: [...d.storyParagraphs, 'New paragraph content...'],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-ice-blue hover:text-black text-ice-blue text-xs font-bold uppercase tracking-wider border border-ice-blue/30 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Paragraph
                  </button>
                )}
              </div>

              {data.ctaText && (
                <div className="pt-4">
                  <button
                    onClick={handleCtaAction}
                    className="bg-white text-black hover:bg-ice-blue px-8 py-4 rounded-full font-black uppercase tracking-widest text-xs transition-all shadow-xl inline-flex items-center gap-2.5 cursor-pointer"
                  >
                    <EditableText
                      label="CTA Button Text"
                      value={data.ctaText}
                      onSave={(val) => updateData((d) => ({ ...d, ctaText: val }))}
                    />
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/5] rounded-[2.5rem] overflow-hidden bg-zinc-950 border border-white/10 shadow-2xl">
                <img
                  src={data.heroImage}
                  alt={page.navLabel}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <EditableMediaOverlay
                  src={data.heroImage}
                  label="Story Photo"
                  onSave={(nextUrl) => updateData((d) => ({ ...d, heroImage: nextUrl }))}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Programs Cards Template */}
      {template === 'programs' && (
        <section className="max-w-7xl mx-auto px-6 py-10 pb-24">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {data.cards.map((card, idx) => (
              <div
                key={card.id}
                className="group relative rounded-[2rem] bg-zinc-900/70 border border-white/10 overflow-hidden flex flex-col justify-between shadow-2xl"
              >
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({
                        ...d,
                        cards: d.cards.filter((c) => c.id !== card.id),
                      }))
                    }
                    className="absolute top-3 left-3 z-40 p-2 rounded-full bg-red-600/90 hover:bg-red-500 text-white shadow-lg"
                    title="Remove Card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="relative aspect-[16/10] bg-zinc-950 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                  <EditableMediaOverlay
                    src={card.image}
                    label={`Card ${idx + 1} Image`}
                    onSave={(nextUrl) =>
                      updateData((d) => ({
                        ...d,
                        cards: d.cards.map((c) => (c.id === card.id ? { ...c, image: nextUrl } : c)),
                      }))
                    }
                  />
                </div>

                <div className="p-7 flex flex-col flex-grow justify-between space-y-5">
                  <div>
                    <EditableText
                      as="span"
                      label={`Card ${idx + 1} Badge`}
                      value={card.badge}
                      onSave={(val) =>
                        updateData((d) => ({
                          ...d,
                          cards: d.cards.map((c) => (c.id === card.id ? { ...c, badge: val } : c)),
                        }))
                      }
                      className="text-ice-blue text-[10px] font-black uppercase tracking-[0.25em] block mb-2"
                    />
                    <EditableText
                      as="h3"
                      label={`Card ${idx + 1} Title`}
                      value={card.title}
                      onSave={(val) =>
                        updateData((d) => ({
                          ...d,
                          cards: d.cards.map((c) => (c.id === card.id ? { ...c, title: val } : c)),
                        }))
                      }
                      className="text-2xl font-black text-white uppercase tracking-tight mb-1 block"
                    />
                    <EditableText
                      as="p"
                      label={`Card ${idx + 1} Subtitle`}
                      value={card.subtitle}
                      onSave={(val) =>
                        updateData((d) => ({
                          ...d,
                          cards: d.cards.map((c) => (c.id === card.id ? { ...c, subtitle: val } : c)),
                        }))
                      }
                      className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3 block"
                    />
                    <EditableText
                      as="p"
                      label={`Card ${idx + 1} Description`}
                      value={card.description}
                      multiline
                      onSave={(val) =>
                        updateData((d) => ({
                          ...d,
                          cards: d.cards.map((c) => (c.id === card.id ? { ...c, description: val } : c)),
                        }))
                      }
                      className="text-white/65 text-sm leading-relaxed block"
                    />
                  </div>

                  <button
                    onClick={handleCtaAction}
                    className="w-full py-3.5 px-5 rounded-full bg-white text-black hover:bg-ice-blue font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                  >
                    <EditableText
                      label={`Card ${idx + 1} Button`}
                      value={card.buttonText || 'Book Now'}
                      onSave={(val) =>
                        updateData((d) => ({
                          ...d,
                          cards: d.cards.map((c) => (c.id === card.id ? { ...c, buttonText: val } : c)),
                        }))
                      }
                    />
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {canEdit && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => {
                  const newCard: TemplateCardItem = {
                    id: `card-${Date.now()}`,
                    badge: 'NEW MODULE',
                    title: 'New Program',
                    subtitle: 'Training Focus',
                    description: 'Describe this training program and how it develops elite habits.',
                    image: 'https://lh3.googleusercontent.com/d/17-WgHpcVvqkbPtU_buTkk-NECbX4vrCy',
                    buttonText: 'Book Session',
                  };
                  updateData((d) => ({ ...d, cards: [...d.cards, newCard] }));
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-xs font-black uppercase tracking-widest transition-all"
              >
                <Plus className="w-4 h-4" /> Add Program Card
              </button>
            </div>
          )}
        </section>
      )}

      {/* 4. Roster Grid Template */}
      {template === 'roster' && (
        <section className="max-w-7xl mx-auto px-6 py-10 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {data.cards.map((card, idx) => (
              <div
                key={card.id}
                className="relative aspect-[4/5] overflow-hidden border border-white/10 group bg-zinc-900 rounded-2xl"
              >
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      updateData((d) => ({
                        ...d,
                        cards: d.cards.filter((c) => c.id !== card.id),
                      }))
                    }
                    className="absolute top-3 left-3 z-40 p-2 rounded-full bg-red-600/90 hover:bg-red-500 text-white shadow-lg"
                    title="Remove Card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <img
                  src={card.image}
                  alt={card.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <EditableMediaOverlay
                  src={card.image}
                  label={`Card ${idx + 1} Photo`}
                  onSave={(nextUrl) =>
                    updateData((d) => ({
                      ...d,
                      cards: d.cards.map((c) => (c.id === card.id ? { ...c, image: nextUrl } : c)),
                    }))
                  }
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent flex flex-col justify-end p-6 md:p-8">
                  <EditableText
                    as="span"
                    label={`Card ${idx + 1} Role`}
                    value={card.subtitle}
                    onSave={(val) =>
                      updateData((d) => ({
                        ...d,
                        cards: d.cards.map((c) => (c.id === card.id ? { ...c, subtitle: val } : c)),
                      }))
                    }
                    className="text-[10px] font-bold text-ice-blue uppercase tracking-widest mb-1 block"
                  />
                  <EditableText
                    as="h3"
                    label={`Card ${idx + 1} Name`}
                    value={card.title}
                    onSave={(val) =>
                      updateData((d) => ({
                        ...d,
                        cards: d.cards.map((c) => (c.id === card.id ? { ...c, title: val } : c)),
                      }))
                    }
                    className="text-2xl font-black text-white uppercase tracking-tight mb-2 block"
                  />
                  <EditableText
                    as="p"
                    label={`Card ${idx + 1} Bio`}
                    value={card.description}
                    multiline
                    onSave={(val) =>
                      updateData((d) => ({
                        ...d,
                        cards: d.cards.map((c) => (c.id === card.id ? { ...c, description: val } : c)),
                      }))
                    }
                    className="text-xs text-white/60 leading-relaxed block"
                  />
                </div>
              </div>
            ))}
          </div>

          {canEdit && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => {
                  const newMember: TemplateCardItem = {
                    id: `roster-${Date.now()}`,
                    badge: 'STAFF',
                    title: 'New Member',
                    subtitle: 'Coach / Trainer',
                    description: 'Playing background and training specialty.',
                    image: 'https://lh3.googleusercontent.com/d/1xmV6bXMQPDeDCGxdxBDsZh-Au6IHe__N',
                  };
                  updateData((d) => ({ ...d, cards: [...d.cards, newMember] }));
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-xs font-black uppercase tracking-widest transition-all"
              >
                <Plus className="w-4 h-4" /> Add Roster Card
              </button>
            </div>
          )}
        </section>
      )}

      {/* 5. Gallery & Pillars Template */}
      {template === 'gallery' && (
        <>
          <div className="w-full mb-12 px-4 sm:px-6 max-w-sm sm:max-w-2xl md:max-w-4xl lg:max-w-5xl mx-auto">
            <div className="grid grid-cols-2 gap-2 sm:gap-1.5 rounded-2xl overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-zinc-950 p-1 sm:p-1.5">
              {data.galleryImages.map((item, i) => (
                <div key={item.id} className="group relative overflow-hidden bg-zinc-900 aspect-[16/10] rounded-lg sm:rounded-xl">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        updateData((d) => ({
                          ...d,
                          galleryImages: d.galleryImages.filter((g) => g.id !== item.id),
                        }))
                      }
                      className="absolute top-3 left-3 z-40 p-1.5 rounded-full bg-red-600/90 hover:bg-red-500 text-white shadow-lg"
                      title="Remove Image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <img
                    src={item.image}
                    alt={item.caption}
                    className="w-full h-full object-cover block transition-transform duration-[2000ms] group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <EditableMediaOverlay
                    src={item.image}
                    label={`Photo ${i + 1}`}
                    onSave={(nextUrl) =>
                      updateData((d) => ({
                        ...d,
                        galleryImages: d.galleryImages.map((g) =>
                          g.id === item.id ? { ...g, image: nextUrl } : g
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            {canEdit && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    const nextImg: TemplateGalleryItem = {
                      id: `gal-${Date.now()}`,
                      image: '/vision_turf_facility.webp',
                      caption: 'New Photo',
                    };
                    updateData((d) => ({ ...d, galleryImages: [...d.galleryImages, nextImg] }));
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-[11px] font-black uppercase tracking-widest transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Gallery Image
                </button>
              </div>
            )}
          </div>

          {data.marqueeText && (
            <div className="relative w-full py-4 overflow-hidden bg-white mb-16">
              <div className="flex whitespace-nowrap">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex items-center">
                    <EditableText
                      as="span"
                      label="Marquee Text"
                      value={data.marqueeText}
                      onSave={(val) => updateData((d) => ({ ...d, marqueeText: val }))}
                      className="text-3xl md:text-5xl font-black text-black uppercase tracking-tighter mx-8"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="max-w-7xl mx-auto px-6 pb-20">
            <div className="grid md:grid-cols-3 gap-12">
              {data.infoBlocks.map((block, idx) => (
                <div key={block.id} className="relative">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        updateData((d) => ({
                          ...d,
                          infoBlocks: d.infoBlocks.filter((b) => b.id !== block.id),
                        }))
                      }
                      className="mb-2 text-[10px] font-bold uppercase tracking-wider text-red-400 hover:text-red-300 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Remove Pillar
                    </button>
                  )}
                  <EditableText
                    as="h3"
                    label={`Pillar ${idx + 1} Title`}
                    value={block.title}
                    richAccent
                    onSave={(val) =>
                      updateData((d) => ({
                        ...d,
                        infoBlocks: d.infoBlocks.map((b) => (b.id === block.id ? { ...b, title: val } : b)),
                      }))
                    }
                    className="text-2xl font-black text-white mb-4 uppercase tracking-tighter border-b border-white/10 pb-3 block"
                  />
                  <EditableText
                    as="p"
                    label={`Pillar ${idx + 1} Content`}
                    value={block.body}
                    multiline
                    onSave={(val) =>
                      updateData((d) => ({
                        ...d,
                        infoBlocks: d.infoBlocks.map((b) => (b.id === block.id ? { ...b, body: val } : b)),
                      }))
                    }
                    className="text-white/55 text-lg leading-relaxed block"
                  />
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* 6. Info / FAQ Template */}
      {template === 'info' && (
        <section className="max-w-4xl mx-auto px-6 py-8 pb-24 space-y-6">
          {data.infoBlocks.map((block, idx) => (
            <div
              key={block.id}
              className="p-8 rounded-3xl bg-zinc-900/60 border border-white/10 relative"
            >
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    updateData((d) => ({
                      ...d,
                      infoBlocks: d.infoBlocks.filter((b) => b.id !== block.id),
                    }))
                  }
                  className="absolute top-5 right-5 p-2 rounded-full bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white transition-colors"
                  title="Remove Info Block"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <EditableText
                as="h3"
                label={`Block ${idx + 1} Heading`}
                value={block.title}
                onSave={(val) =>
                  updateData((d) => ({
                    ...d,
                    infoBlocks: d.infoBlocks.map((b) => (b.id === block.id ? { ...b, title: val } : b)),
                  }))
                }
                className="text-xl md:text-2xl font-black text-white uppercase tracking-tight mb-3 block"
              />
              <EditableText
                as="p"
                label={`Block ${idx + 1} Body`}
                value={block.body}
                multiline
                onSave={(val) =>
                  updateData((d) => ({
                    ...d,
                    infoBlocks: d.infoBlocks.map((b) => (b.id === block.id ? { ...b, body: val } : b)),
                  }))
                }
                className="text-white/65 text-base leading-relaxed block"
              />
            </div>
          ))}

          {canEdit && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  const nextBlock: TemplateInfoBlock = {
                    id: `info-${Date.now()}`,
                    title: 'New Section Heading',
                    body: 'Add helpful details, policies, or answers here.',
                  };
                  updateData((d) => ({ ...d, infoBlocks: [...d.infoBlocks, nextBlock] }));
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-xs font-black uppercase tracking-widest transition-all"
              >
                <Plus className="w-4 h-4" /> Add Info Block
              </button>
            </div>
          )}

          {data.ctaText && (
            <div className="pt-8 text-center">
              <button
                onClick={handleCtaAction}
                className="bg-white text-black hover:bg-ice-blue px-8 py-4 rounded-full font-black uppercase tracking-widest text-xs transition-all shadow-xl inline-flex items-center gap-2.5 cursor-pointer"
              >
                <EditableText
                  label="CTA Button Text"
                  value={data.ctaText}
                  onSave={(val) => updateData((d) => ({ ...d, ctaText: val }))}
                />
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      )}

      <Footer backgroundColor="bg-black" />
    </div>
  );
};
