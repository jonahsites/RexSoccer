import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// Contexts
import { FirebaseProvider } from './contexts/FirebaseContext';
import { SiteContentProvider, useSiteContent } from './contexts/SiteContentContext';

// Builder & Site Components
import { Navbar } from './components/builder/Navbar';
import { Hero } from './components/builder/Hero';
import { TrainingMediaSection } from './components/builder/TrainingMediaSection';
import { FrameworkSection } from './components/builder/FrameworkSection';
import { PricingSection } from './components/builder/PricingSection';
import { LocationsSection } from './components/builder/LocationsSection';
import { PolicySection } from './components/builder/PolicySection';
import { ProcessSection } from './components/builder/ProcessSection';
import { LogoCarousel } from './components/builder/LogoCarousel';
import { Footer } from './components/builder/Footer';
import { AboutPage } from './components/builder/AboutPage';
import { TeamPage } from './components/builder/TeamPage';
import { VisionPage } from './components/builder/VisionPage';
import { MerchPage } from './components/builder/MerchPage';

// Console & Custom Templates
import { CustomTemplatePage } from './components/console/CustomTemplatePage';
import { ConsoleGateAndStudio } from './components/console/ConsoleStudioBar';
import { ContractPage } from './components/contract/ContractPage';
import { BuiltInPageId } from './types/siteContent';

function isContractLocation(): boolean {
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    pathname === '/contract' ||
    pathname.startsWith('/contract/') ||
    hash === '#/contract' ||
    hash.startsWith('#/contract/') ||
    params.get('contract') === '1'
  );
}

function isConsoleLocation(): boolean {
  const pathname = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    pathname === '/console' ||
    pathname.startsWith('/console/') ||
    hash === '#/console' ||
    hash.startsWith('#/console/') ||
    params.get('console') === '1'
  );
}

const SiteShell: React.FC<{
  isConsoleMode: boolean;
  onExitConsole: () => void;
}> = ({ isConsoleMode, onExitConsole }) => {
  const [currentPage, setCurrentPage] = useState<string>('home');
  const { siteConfig } = useSiteContent();

  useEffect(() => {
    const handlePageChange = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      setCurrentPage(customEvent.detail || 'home');
      window.scrollTo(0, 0);
    };
    window.addEventListener('changePage', handlePageChange);
    return () => {
      window.removeEventListener('changePage', handlePageChange);
    };
  }, []);

  // Ensure removed/hidden built-in pages redirect cleanly to Home
  const effectivePage = (() => {
    if (
      ['about', 'vision', 'team', 'merch'].includes(currentPage) &&
      siteConfig.hiddenPages.includes(currentPage as BuiltInPageId)
    ) {
      return 'home';
    }
    if (
      !['home', 'about', 'vision', 'team', 'merch'].includes(currentPage) &&
      !siteConfig.customPages.some((cp) => cp.id === currentPage)
    ) {
      return 'home';
    }
    return currentPage;
  })();

  const activeCustomPage = siteConfig.customPages.find((cp) => cp.id === effectivePage);

  return (
    <div className="bg-black selection:bg-ice-blue selection:text-black text-white min-h-screen">
      <Navbar />

      <AnimatePresence mode="wait">
        {effectivePage === 'home' && (
          <motion.main
            key="home"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Hero />
            <TrainingMediaSection />
            <FrameworkSection backgroundColor="bg-black" />
            <LogoCarousel />
            <ProcessSection backgroundColor="bg-black" />
            <PricingSection backgroundColor="bg-black" />
            <LocationsSection backgroundColor="bg-black" />
            <PolicySection backgroundColor="bg-black" />
            <Footer backgroundColor="bg-black" />
          </motion.main>
        )}

        {effectivePage === 'about' && (
          <motion.div
            key="about"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <AboutPage onBack={() => setCurrentPage('home')} backgroundColor="bg-black" />
          </motion.div>
        )}

        {effectivePage === 'team' && (
          <motion.div
            key="team"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <TeamPage onBack={() => setCurrentPage('home')} backgroundColor="bg-black" />
          </motion.div>
        )}

        {effectivePage === 'vision' && (
          <motion.div
            key="vision"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <VisionPage onBack={() => setCurrentPage('home')} backgroundColor="bg-black" />
          </motion.div>
        )}

        {effectivePage === 'merch' && (
          <motion.div
            key="merch"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <MerchPage onBack={() => setCurrentPage('home')} backgroundColor="bg-black" />
          </motion.div>
        )}

        {activeCustomPage && (
          <motion.div
            key={activeCustomPage.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <CustomTemplatePage page={activeCustomPage} onBack={() => setCurrentPage('home')} />
          </motion.div>
        )}
      </AnimatePresence>

      {isConsoleMode && (
        <ConsoleGateAndStudio
          currentPage={effectivePage}
          onSelectPage={(pid) => {
            setCurrentPage(pid);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onExitConsole={onExitConsole}
        />
      )}
    </div>
  );
};

function App() {
  const [isConsoleMode, setIsConsoleMode] = useState<boolean>(() => isConsoleLocation());
  const [isContractRoute, setIsContractRoute] = useState<boolean>(() => isContractLocation());

  useEffect(() => {
    const syncPath = () => {
      setIsConsoleMode(isConsoleLocation());
      setIsContractRoute(isContractLocation());
    };

    const handleNavigatePath = (e: Event) => {
      const nextPath = (e as CustomEvent<string>).detail || '/';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setIsConsoleMode(isConsoleLocation());
      setIsContractRoute(isContractLocation());
    };

    window.addEventListener('popstate', syncPath);
    window.addEventListener('hashchange', syncPath);
    window.addEventListener('navigatePath', handleNavigatePath);
    return () => {
      window.removeEventListener('popstate', syncPath);
      window.removeEventListener('hashchange', syncPath);
      window.removeEventListener('navigatePath', handleNavigatePath);
    };
  }, []);

  const handleExitConsole = () => {
    window.history.pushState({}, '', '/');
    setIsConsoleMode(false);
    setIsContractRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitContract = () => {
    window.history.pushState({}, '', '/');
    setIsContractRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <FirebaseProvider>
      <SiteContentProvider isConsoleMode={isConsoleMode}>
        {isContractRoute ? (
          <ContractPage onBackHome={handleExitContract} />
        ) : (
          <SiteShell isConsoleMode={isConsoleMode} onExitConsole={handleExitConsole} />
        )}
      </SiteContentProvider>
    </FirebaseProvider>
  );
}

export default App;
