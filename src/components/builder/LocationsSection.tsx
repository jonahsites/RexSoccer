import React from 'react';
import { Builder } from '@builder.io/react';
import { Plus, Trash2, Link2 } from 'lucide-react';
import { SectionReveal } from './common';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const LocationsSection = ({ backgroundColor = "bg-black" }: { backgroundColor?: string; key?: React.Key }) => {
  const { siteConfig, updateDraftContent, canEdit, openTextEditor } = useSiteContent();
  const locSection = siteConfig.content.locations;

  const updateLocation = (id: string, field: 'name' | 'address' | 'city' | 'img' | 'mapUrl', value: string) => {
    updateDraftContent((prev) => ({
      ...prev,
      locations: {
        ...prev.locations,
        items: prev.locations.items.map((l) => (l.id === id ? { ...l, [field]: value } : l)),
      },
    }));
  };

  return (
    <section id="locations" className={`py-32 px-6 ${backgroundColor} overflow-hidden`}>
      <div className="max-w-7xl mx-auto">
        <SectionReveal className="flex flex-col lg:flex-row lg:items-start justify-between mb-24 gap-12">
          <div className="max-w-2xl">
              <EditableText
                as="span"
                label="Locations Eyebrow"
                value={locSection.badgeText}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    locations: { ...prev.locations, badgeText: val },
                  }))
                }
                className="text-ice-blue font-black uppercase tracking-[0.25em] text-xs mb-6 block"
              />
              <EditableText
                as="h2"
                label="Locations Headline"
                value={locSection.title}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    locations: { ...prev.locations, title: val },
                  }))
                }
                className="text-5xl md:text-7xl font-black mb-10 leading-[0.9] tracking-tighter text-white uppercase block"
              />
          </div>
          <EditableText
            as="p"
            label="Locations Description"
            value={locSection.description}
            multiline
            onSave={(val) =>
              updateDraftContent((prev) => ({
                ...prev,
                locations: { ...prev.locations, description: val },
              }))
            }
            className="max-w-md text-white/40 text-xl font-light leading-relaxed lg:mt-32 block"
          />
        </SectionReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
          {locSection.items.map((loc, index) => (
            <SectionReveal key={loc.id}>
              <div className="group relative h-[600px] overflow-hidden bg-zinc-900 border border-white/5 shadow-2xl">
                <img 
                  src={loc.img} 
                  alt={loc.name}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-[2000ms] opacity-60"
                  style={{ objectPosition: loc.objectPosition || 'center' }}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                <EditableMediaOverlay
                  src={loc.img}
                  label={`Location ${index + 1} Photo`}
                  onSave={(nextUrl) => updateLocation(loc.id, 'img', nextUrl)}
                />

                {canEdit && locSection.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftContent((prev) => ({
                        ...prev,
                        locations: {
                          ...prev.locations,
                          items: prev.locations.items.filter((l) => l.id !== loc.id),
                        },
                      }))
                    }
                    className="absolute top-3 left-3 z-40 p-2 rounded-full bg-red-600/90 hover:bg-red-500 text-white shadow-lg"
                    title="Remove Location"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                
                <div className="absolute inset-0 p-8 flex flex-col justify-end">
                  <div className="mb-6">
                    <EditableText
                      as="span"
                      label={`Location ${index + 1} Name`}
                      value={loc.name}
                      onSave={(val) => updateLocation(loc.id, 'name', val)}
                      className="text-ice-blue font-bold uppercase tracking-[0.2em] text-[10px] mb-4 block"
                    >
                      // {loc.name}
                    </EditableText>
                    <EditableText
                      as="h3"
                      label={`Location ${index + 1} City`}
                      value={loc.address}
                      onSave={(val) => updateLocation(loc.id, 'address', val)}
                      className="text-4xl md:text-5xl font-black mb-4 tracking-tighter text-white uppercase leading-none block"
                    />
                    <EditableText
                      as="div"
                      label={`Location ${index + 1} Street Address`}
                      value={loc.city}
                      onSave={(val) => updateLocation(loc.id, 'city', val)}
                      className="space-y-1 text-white/50 font-medium text-sm max-w-xs mb-8 leading-tight block"
                    >
                      {loc.city.split(',').map((part, idx) => (
                        <p key={idx}>{part.trim()}</p>
                      ))}
                    </EditableText>
                  </div>
                  
                  <div className="flex items-center justify-between gap-2">
                    <a 
                      href={/^https?:\/\//i.test(loc.mapUrl) ? loc.mapUrl : '#locations'}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (canEdit) e.preventDefault();
                      }}
                      className="inline-flex items-center gap-2 text-ice-blue font-black uppercase tracking-[0.1em] text-[10px] hover:text-white transition-colors"
                    >
                      BOOK IN {loc.address.split(' ')[0]} <span className="text-lg">→</span>
                    </a>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          openTextEditor({
                            label: `Location ${index + 1} Google Maps Link`,
                            value: loc.mapUrl,
                            onSave: (val) => updateLocation(loc.id, 'mapUrl', val),
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-ice-blue text-white hover:text-black text-[9px] font-bold uppercase tracking-wider"
                      >
                        <Link2 className="w-3 h-3" /> Link
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </SectionReveal>
          ))}
        </div>

        {canEdit && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() =>
                updateDraftContent((prev) => ({
                  ...prev,
                  locations: {
                    ...prev.locations,
                    items: [
                      ...prev.locations.items,
                      {
                        id: `loc-${Date.now()}`,
                        name: `Location ${prev.locations.items.length + 1}`,
                        address: 'New City FL',
                        city: '123 Training Ave, Florida',
                        img: 'https://lh3.googleusercontent.com/d/1C_KDuCuYRNrdgVx8bMBVyKNpk7rYTc1k',
                        mapUrl: 'https://maps.google.com',
                        objectPosition: 'center',
                      },
                    ],
                  },
                }))
              }
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/40 text-xs font-black uppercase tracking-widest transition-all"
            >
              <Plus className="w-4 h-4" /> Add Location
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

Builder.registerComponent(LocationsSection, {
  name: 'LocationsSection',
  inputs: [],
});