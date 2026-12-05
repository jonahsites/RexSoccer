import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Builder } from '@builder.io/react';
import { cn } from '../../lib/utils';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { BUILT_IN_PAGES } from '../../data/defaultSiteContent';
import { EditableMediaOverlay, EditableText } from '../console/Editable';

export const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { siteConfig, updateDraftContent, canEdit } = useSiteContent();

  const navContent = siteConfig.content.navbar;
  const hiddenPages = siteConfig.hiddenPages;
  const customPages = siteConfig.customPages;

  const navLinks = useMemo(() => {
    const builtInLinks = BUILT_IN_PAGES
      .filter((p) => !hiddenPages.includes(p.id))
      .map((p) => ({
        name: navContent.pageLabels?.[p.id] || p.defaultLabel,
        pageId: p.id as string,
        href: p.id === 'home' ? '#' : `#${p.id}`,
        isPage: true,
      }));

    const customLinks = customPages
      .filter((cp) => cp.showInNav)
      .map((cp) => ({
        name: cp.navLabel,
        pageId: cp.id,
        href: `#${cp.id}`,
        isPage: true,
      }));

    return [
      ...builtInLinks,
      ...customLinks,
      {
        name: navContent.contactLabel || 'Contact',
        pageId: 'contact',
        href: '#contact',
        isPage: false,
      },
    ];
  }, [navContent, hiddenPages, customPages]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigateTo = (link: { pageId: string; href: string; isPage: boolean }) => {
    if (link.isPage) {
      window.dispatchEvent(new CustomEvent('changePage', { detail: link.pageId }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (link.href.startsWith('#')) {
      window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
      setTimeout(() => {
        const element = document.getElementById(link.href.replace('#', ''));
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  };

  return (
    <nav className={cn(
      "fixed top-0 left-0 w-full z-50 transition-all duration-700 px-6 py-8",
      isScrolled ? "bg-black/80 backdrop-blur-sm py-5 border-b border-white/5" : "bg-transparent"
    )}>
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative flex items-center gap-4 group cursor-pointer"
          onClick={() => {
            window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <img 
            src={navContent.logo} 
            alt="REX Logo" 
            className="h-8 md:h-10 brightness-0 invert"
            referrerPolicy="no-referrer"
          />
          <EditableMediaOverlay
            src={navContent.logo}
            label="Logo"
            positionClass="-bottom-3 -right-12 scale-90"
            onSave={(nextUrl) =>
              updateDraftContent((prev) => ({
                ...prev,
                navbar: { ...prev.navbar, logo: nextUrl },
              }))
            }
          />
        </motion.div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-12">
          {navLinks.map((link, i) => (
            <motion.a
              key={link.pageId}
              href={link.href}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="text-xs font-black uppercase tracking-[0.3em] text-white/40 hover:text-white transition-all relative group/link"
              onClick={(e) => {
                e.preventDefault();
                navigateTo(link);
              }}
            >
              {link.name}
              <span className="absolute -bottom-2 left-0 w-0 h-[2px] bg-ice-blue transition-all duration-300 group-hover/link:w-full" />
            </motion.a>
          ))}
          
          <div className="flex items-center gap-6">
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (canEdit) return;
                const element = document.getElementById('pricing');
                if (element) {
                  element.scrollIntoView({ behavior: 'smooth' });
                } else {
                  window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
                  setTimeout(() => {
                    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }
              }}
              className="bg-white text-black px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-ice-blue hover:text-black transition-all duration-500 shadow-2xl shadow-white/10"
            >
              <EditableText
                label="Nav CTA Button"
                value={navContent.ctaText}
                onSave={(val) =>
                  updateDraftContent((prev) => ({
                    ...prev,
                    navbar: { ...prev.navbar, ctaText: val },
                  }))
                }
              />
            </motion.button>
          </div>
        </div>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden text-white"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-zinc-900 border-t border-white/5 mt-4 overflow-hidden"
          >
            <div className="flex flex-col p-6 gap-6">
              {navLinks.map((link) => (
                <a 
                  key={link.pageId} 
                  href={link.href} 
                  onClick={(e) => {
                    setIsMobileMenuOpen(false);
                    e.preventDefault();
                    navigateTo(link);
                  }}
                  className="text-lg font-bold uppercase tracking-tighter text-white/80 hover:text-white transition-colors"
                >
                  {link.name}
                </a>
              ))}
              <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  const element = document.getElementById('pricing');
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    window.dispatchEvent(new CustomEvent('changePage', { detail: 'home' }));
                    setTimeout(() => {
                      document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
                    }, 100);
                  }
                }}
                className="bg-white text-black hover:bg-ice-blue w-full py-4 rounded-xl font-black uppercase tracking-widest transition-all duration-300 mt-2"
              >
                {navContent.ctaText}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

Builder.registerComponent(Navbar, {
  name: 'Navbar',
  inputs: [],
});
