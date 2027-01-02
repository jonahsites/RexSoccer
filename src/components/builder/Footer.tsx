import React, { useMemo } from 'react';
import { Builder } from '@builder.io/react';
import { Instagram, Facebook } from 'lucide-react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { BUILT_IN_PAGES } from '../../data/defaultSiteContent';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const Footer = ({ backgroundColor = "bg-black" }: { backgroundColor?: string; backgroundImage?: string }) => {
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();
  const footer = siteConfig.content.footer;
  const hiddenPages = siteConfig.hiddenPages;
  const customPages = siteConfig.customPages;
  const pageLabels = siteConfig.content.navbar.pageLabels;

  const navItems = useMemo(() => {
    const items: { label: string; href: string; isPage?: boolean; page?: string }[] = [
      { label: pageLabels?.home || "Home", href: "#", isPage: false },
    ];
    if (!hiddenPages.includes('about')) {
      items.push({ label: pageLabels?.about || "About", href: "#about", isPage: true, page: "about" });
    }
    items.push(
      { label: "In-Person Training", href: "#pricing", isPage: false },
      { label: "Pricing", href: "#pricing", isPage: false },
      { label: "Locations", href: "#locations", isPage: false }
    );
    (['vision', 'team', 'merch'] as const).forEach((pid) => {
      if (!hiddenPages.includes(pid)) {
        items.push({
          label: pageLabels?.[pid] || BUILT_IN_PAGES.find((p) => p.id === pid)?.defaultLabel || pid,
          href: `#${pid}`,
          isPage: true,
          page: pid,
        });
      }
    });
    customPages
      .filter((cp) => cp.showInNav)
      .forEach((cp) => {
        items.push({ label: cp.navLabel, href: `#${cp.id}`, isPage: true, page: cp.id });
      });
    return items;
  }, [hiddenPages, customPages, pageLabels]);

  const getIcon = (iconName: string) => {
    switch (iconName.toLowerCase()) {
      case 'facebook':
        return <Facebook className="w-5 h-5 text-[#8c93a0] hover:text-white transition-colors" />;
      case 'instagram':
      default:
        return <Instagram className="w-5 h-5 text-[#8c93a0] hover:text-white transition-colors" />;
    }
  };

  const handleNavClick = (item: { label: string; href: string; isPage?: boolean; page?: string }) => {
    if (item.isPage && item.page) {
      window.dispatchEvent(new CustomEvent('changePage', { detail: item.page }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (item.href === '#' || item.href === '') {
      window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (item.href.startsWith('#')) {
      window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
      setTimeout(() => {
        const element = document.getElementById(item.href.replace('#', ''));
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  };

  return (
    <footer id="contact" className={`relative pt-12 md:pt-16 pb-8 px-4 sm:px-6 md:px-10 ${backgroundColor} overflow-hidden`}>
      <div className="w-full max-w-[92rem] mx-auto relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-start gap-12 md:gap-8 mb-6 md:mb-8">
          
          {/* Left Column */}
          <div className="flex flex-col items-start max-w-lg scale-[0.98] origin-top-left">
            <div 
              className="relative mb-7 md:mb-8 cursor-pointer" 
              onClick={() => handleNavClick({ label: 'Home', href: '#' })}
            >
              <img 
                src={footer.logo} 
                alt="REX Logo" 
                className="h-14 md:h-18 brightness-0 invert object-contain"
                referrerPolicy="no-referrer"
              />
              <EditableMediaOverlay
                src={footer.logo}
                label="Footer Logo"
                positionClass="-top-2 -right-24 scale-90"
                onSave={(nextUrl) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, logo: nextUrl },
                  }))
                }
              />
            </div>

            <h2 
              className="text-2xl md:text-3xl font-normal uppercase tracking-[-0.04em] leading-none mb-6 text-[#b4b9c2]"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              <EditableText
                label="Footer Brand Name"
                value={footer.brandName}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, brandName: val },
                  }))
                }
              />
            </h2>

            <div className="flex flex-col items-start space-y-3.5">
              <a 
                href={`tel:${footer.phoneNumber.replace(/[^0-9+]/g, '')}`}
                onClick={(e) => { if (canEdit) e.preventDefault(); }}
                className="text-[#5e6674] hover:text-[#9ea5b3] text-[15px] md:text-base font-sans underline underline-offset-[5px] decoration-[#454c5a] hover:decoration-[#858c9a] transition-all"
              >
                <EditableText
                  label="Footer Phone Number"
                  value={footer.phoneNumber}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, phoneNumber: val },
                    }))
                  }
                />
              </a>

              <a 
                href={`mailto:${footer.email}`}
                onClick={(e) => { if (canEdit) e.preventDefault(); }}
                className="text-[#5e6674] hover:text-[#9ea5b3] text-[15px] md:text-base font-sans underline underline-offset-[5px] decoration-[#454c5a] hover:decoration-[#858c9a] transition-all"
              >
                <EditableText
                  label="Footer Email"
                  value={footer.email}
                  onSave={(val) =>
                    updateDraftContent((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, email: val },
                    }))
                  }
                />
              </a>
            </div>
          </div>

          {/* Right Column */}
          <div className="w-full md:w-auto flex flex-col md:items-end text-left md:text-right">
            <h4 className="text-[15px] md:text-base font-normal text-[#8c93a0] mb-4 md:mb-5">
              <EditableText
                label="Footer Nav Header"
                value={footer.navTitle}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, navTitle: val },
                  }))
                }
              />
            </h4>

            <ul className="space-y-3 flex flex-col md:items-end">
              {navItems.map((item, i) => (
                <li key={i}>
                  <button 
                    onClick={() => handleNavClick(item)}
                    className="text-[#5e6674] hover:text-[#9ea5b3] text-[14px] md:text-[15px] font-sans font-normal underline underline-offset-[5px] decoration-[#454c5a] hover:decoration-[#858c9a] transition-all cursor-pointer text-left md:text-right block"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="w-full border-t border-white/60 mb-6 md:mb-7" />

        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <EditableText
              as="p"
              label="Footer Copyright"
              value={footer.copyright}
              onSave={(val) =>
                updateDraftContent((prev) => ({
                  ...prev,
                  footer: { ...prev.footer, copyright: val },
                }))
              }
              className="text-[#555c69] text-xs"
            />
            <a
              href="/contract"
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('navigatePath', { detail: '/contract' }));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[#555c69] hover:text-ice-blue text-[11px] uppercase tracking-widest transition-colors"
            >
              Waiver
            </a>
            <a
              href="/console"
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('navigatePath', { detail: '/console' }));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[#555c69] hover:text-ice-blue text-[11px] uppercase tracking-widest transition-colors"
            >
              Console
            </a>
          </div>

          <div className="flex items-center gap-5">
            {footer.socials.map((social, i) => (
              <a
                key={i}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 hover:opacity-100 transition-opacity opacity-75"
                aria-label={social.icon}
              >
                {getIcon(social.icon)}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

Builder.registerComponent(Footer, {
  name: 'Footer',
  inputs: [],
});