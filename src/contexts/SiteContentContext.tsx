import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { DEFAULT_SITE_CONFIG, DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent';
import { BuiltInPageId, CustomPage, SiteConfigDocument, SiteContent } from '../types/siteContent';

export interface TextEditorRequest {
  label: string;
  value: string;
  multiline?: boolean;
  hint?: string;
  onSave: (nextValue: string) => void;
}

export interface ImageEditorRequest {
  label: string;
  src: string;
  allowVideo?: boolean;
  mediaType?: 'image' | 'video';
  videoUrl?: string;
  onSave: (nextUrl: string) => void;
  onSaveMedia?: (mediaType: 'image' | 'video', nextUrl: string) => void;
}

function mergeContentWithDefaults(loaded?: Partial<SiteContent> | null): SiteContent {
  if (!loaded) return structuredClone(DEFAULT_SITE_CONTENT);
  return {
    navbar: {
      ...DEFAULT_SITE_CONTENT.navbar,
      ...(loaded.navbar || {}),
      pageLabels: {
        ...DEFAULT_SITE_CONTENT.navbar.pageLabels,
        ...(loaded.navbar?.pageLabels || {}),
      },
    },
    hero: {
      ...DEFAULT_SITE_CONTENT.hero,
      ...(loaded.hero || {}),
      socialProofBadge: loaded.hero?.socialProofBadge?.trim()
        ? loaded.hero.socialProofBadge
        : DEFAULT_SITE_CONTENT.hero.socialProofBadge,
      mainTitle: loaded.hero?.mainTitle?.trim()
        ? loaded.hero.mainTitle
        : DEFAULT_SITE_CONTENT.hero.mainTitle,
      subtext: loaded.hero?.subtext?.trim()
        ? loaded.hero.subtext
        : DEFAULT_SITE_CONTENT.hero.subtext,
      bgGridImages: loaded.hero?.bgGridImages?.length
        ? loaded.hero.bgGridImages
        : DEFAULT_SITE_CONTENT.hero.bgGridImages,
      mediaShowcase: {
        ...DEFAULT_SITE_CONTENT.hero.mediaShowcase!,
        ...(loaded.hero?.mediaShowcase || {}),
        posterImage:
          loaded.hero?.mediaShowcase?.posterImage &&
          loaded.hero.mediaShowcase.videoUrl !== '/framework_training.mp4'
            ? loaded.hero.mediaShowcase.posterImage
            : DEFAULT_SITE_CONTENT.hero.mediaShowcase!.posterImage,
        rightImage:
          !loaded.hero?.mediaShowcase?.rightImage ||
          loaded.hero.mediaShowcase.rightImage ===
            'https://lh3.googleusercontent.com/d/14IUgfSeBycgOC2gys21SPMFOV6fUzaTC'
            ? DEFAULT_SITE_CONTENT.hero.mediaShowcase!.rightImage
            : loaded.hero.mediaShowcase.rightImage,
      },
    },
    logoCarousel: {
      ...DEFAULT_SITE_CONTENT.logoCarousel,
      ...(loaded.logoCarousel || {}),
      logos: Array.isArray(loaded.logoCarousel?.logos)
        ? loaded.logoCarousel.logos
        : DEFAULT_SITE_CONTENT.logoCarousel.logos,
    },
    framework: {
      ...DEFAULT_SITE_CONTENT.framework,
      ...(loaded.framework || {}),
      mediaType:
        !loaded.framework?.videoUrl
          ? 'video'
          : (loaded.framework?.mediaType || DEFAULT_SITE_CONTENT.framework.mediaType),
      videoUrl:
        loaded.framework?.videoUrl?.trim()
          ? loaded.framework.videoUrl
          : DEFAULT_SITE_CONTENT.framework.videoUrl,
      imageUrl:
        !loaded.framework?.imageUrl ||
        loaded.framework.imageUrl ===
          'https://lh3.googleusercontent.com/d/12DZSzJvEIHWLiaFVy76PR-nx2S35kGom'
          ? DEFAULT_SITE_CONTENT.framework.imageUrl
          : loaded.framework.imageUrl,
      features: Array.isArray(loaded.framework?.features) && loaded.framework.features.length
        ? loaded.framework.features
        : DEFAULT_SITE_CONTENT.framework.features,
    },
    process: {
      ...DEFAULT_SITE_CONTENT.process,
      ...(loaded.process || {}),
      items: Array.isArray(loaded.process?.items)
        ? loaded.process.items
        : DEFAULT_SITE_CONTENT.process.items,
    },
    pricing: {
      ...DEFAULT_SITE_CONTENT.pricing,
      ...(loaded.pricing || {}),
      privateTab: {
        ...DEFAULT_SITE_CONTENT.pricing.privateTab,
        ...(loaded.pricing?.privateTab || {}),
        cards: Array.isArray(loaded.pricing?.privateTab?.cards)
          ? loaded.pricing.privateTab.cards
          : DEFAULT_SITE_CONTENT.pricing.privateTab.cards,
      },
      duoTab: {
        ...DEFAULT_SITE_CONTENT.pricing.duoTab,
        ...(loaded.pricing?.duoTab || {}),
        cards: Array.isArray(loaded.pricing?.duoTab?.cards)
          ? loaded.pricing.duoTab.cards
          : DEFAULT_SITE_CONTENT.pricing.duoTab.cards,
      },
      trioTab: {
        ...DEFAULT_SITE_CONTENT.pricing.trioTab,
        ...(loaded.pricing?.trioTab || {}),
        cards: Array.isArray(loaded.pricing?.trioTab?.cards)
          ? loaded.pricing.trioTab.cards
          : DEFAULT_SITE_CONTENT.pricing.trioTab.cards,
      },
      groupTab: {
        ...DEFAULT_SITE_CONTENT.pricing.groupTab,
        ...(loaded.pricing?.groupTab || {}),
        cards: Array.isArray(loaded.pricing?.groupTab?.cards)
          ? loaded.pricing.groupTab.cards
          : DEFAULT_SITE_CONTENT.pricing.groupTab.cards,
      },
    },
    locations: {
      ...DEFAULT_SITE_CONTENT.locations,
      ...(loaded.locations || {}),
      items: Array.isArray(loaded.locations?.items)
        ? loaded.locations.items
        : DEFAULT_SITE_CONTENT.locations.items,
    },
    policy: {
      ...DEFAULT_SITE_CONTENT.policy,
      ...(loaded.policy || {}),
      policies: Array.isArray(loaded.policy?.policies)
        ? loaded.policy.policies
        : DEFAULT_SITE_CONTENT.policy.policies,
    },
    footer: {
      ...DEFAULT_SITE_CONTENT.footer,
      ...(loaded.footer || {}),
      socials: Array.isArray(loaded.footer?.socials)
        ? loaded.footer.socials
        : DEFAULT_SITE_CONTENT.footer.socials,
    },
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      ...(loaded.about || {}),
      section1Paragraphs: Array.isArray(loaded.about?.section1Paragraphs)
        ? loaded.about.section1Paragraphs
        : DEFAULT_SITE_CONTENT.about.section1Paragraphs,
      stats: Array.isArray(loaded.about?.stats)
        ? loaded.about.stats
        : DEFAULT_SITE_CONTENT.about.stats,
      section2Paragraphs: Array.isArray(loaded.about?.section2Paragraphs)
        ? loaded.about.section2Paragraphs
        : DEFAULT_SITE_CONTENT.about.section2Paragraphs,
    },
    vision: {
      ...DEFAULT_SITE_CONTENT.vision,
      ...(loaded.vision || {}),
      visionImages: Array.isArray(loaded.vision?.visionImages)
        ? loaded.vision.visionImages
        : DEFAULT_SITE_CONTENT.vision.visionImages,
      sections: Array.isArray(loaded.vision?.sections)
        ? loaded.vision.sections
        : DEFAULT_SITE_CONTENT.vision.sections,
    },
    team: {
      ...DEFAULT_SITE_CONTENT.team,
      ...(loaded.team || {}),
      members: Array.isArray(loaded.team?.members)
        ? loaded.team.members
        : DEFAULT_SITE_CONTENT.team.members,
    },
    camps: {
      ...DEFAULT_SITE_CONTENT.camps,
      ...(loaded.camps || {}),
    },
    merch: {
      ...DEFAULT_SITE_CONTENT.merch,
      ...(loaded.merch || {}),
    },
  };
}

interface SiteContentContextValue {
  siteConfig: SiteConfigDocument;
  publishedConfig: SiteConfigDocument;
  draftConfig: SiteConfigDocument;
  isLoadingSite: boolean;
  isConsoleMode: boolean;
  isEditMode: boolean;
  canEdit: boolean;
  setIsEditMode: (val: boolean) => void;
  hasUnsavedChanges: boolean;
  isPublishing: boolean;
  publishError: string | null;
  lastPublishedAt: number | null;
  updateDraftContent: (updater: (prev: SiteContent) => SiteContent) => void;
  setDraftConfig: React.Dispatch<React.SetStateAction<SiteConfigDocument>>;
  hideBuiltInPage: (pageId: BuiltInPageId) => void;
  restoreBuiltInPage: (pageId: BuiltInPageId) => void;
  addCustomPage: (page: CustomPage) => void;
  updateCustomPage: (pageId: string, updater: (prev: CustomPage) => CustomPage) => void;
  removeCustomPage: (pageId: string) => void;
  publishChanges: () => Promise<boolean>;
  discardChanges: () => void;
  resetToDefaults: () => void;
  refreshLiveSite: () => Promise<void>;
  textEditorRequest: TextEditorRequest | null;
  openTextEditor: (req: TextEditorRequest) => void;
  closeTextEditor: () => void;
  imageEditorRequest: ImageEditorRequest | null;
  openImageEditor: (req: ImageEditorRequest) => void;
  closeImageEditor: () => void;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export const SiteContentProvider: React.FC<{
  children: React.ReactNode;
  isConsoleMode: boolean;
}> = ({ children, isConsoleMode }) => {
  const { user, isAdmin } = useFirebase();
  const [publishedConfig, setPublishedConfig] = useState<SiteConfigDocument>(() =>
    structuredClone(DEFAULT_SITE_CONFIG)
  );
  const [draftConfig, setDraftConfig] = useState<SiteConfigDocument>(() =>
    structuredClone(DEFAULT_SITE_CONFIG)
  );
  const [isLoadingSite, setIsLoadingSite] = useState(true);
  const [isEditMode, setIsEditMode] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [lastPublishedAt, setLastPublishedAt] = useState<number | null>(null);

  const [textEditorRequest, setTextEditorRequest] = useState<TextEditorRequest | null>(null);
  const [imageEditorRequest, setImageEditorRequest] = useState<ImageEditorRequest | null>(null);

  const fetchSiteConfig = useCallback(async () => {
    setIsLoadingSite(true);
    try {
      const ref = doc(db, 'site_settings', 'live');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const raw = snap.data() as Partial<SiteConfigDocument>;
        const normalized: SiteConfigDocument = {
          content: mergeContentWithDefaults(raw.content),
          hiddenPages: Array.isArray(raw.hiddenPages) ? raw.hiddenPages : [],
          customPages: Array.isArray(raw.customPages) ? raw.customPages : [],
        };
        setPublishedConfig(normalized);
        setDraftConfig(structuredClone(normalized));
      } else {
        const fallback = structuredClone(DEFAULT_SITE_CONFIG);
        setPublishedConfig(fallback);
        setDraftConfig(structuredClone(fallback));
      }
    } catch (err) {
      console.warn('Using default site content (live settings unavailable):', err);
    } finally {
      setIsLoadingSite(false);
    }
  }, []);

  useEffect(() => {
    fetchSiteConfig();
  }, [fetchSiteConfig]);

  const canEdit = isConsoleMode && isEditMode && isAdmin;

  const siteConfig = useMemo(
    () => (isConsoleMode ? draftConfig : publishedConfig),
    [isConsoleMode, draftConfig, publishedConfig]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!isConsoleMode) return false;
    return JSON.stringify(draftConfig) !== JSON.stringify(publishedConfig);
  }, [isConsoleMode, draftConfig, publishedConfig]);

  const updateDraftContent = useCallback((updater: (prev: SiteContent) => SiteContent) => {
    setDraftConfig((prev) => ({
      ...prev,
      content: updater(prev.content),
    }));
  }, []);

  const hideBuiltInPage = useCallback((pageId: BuiltInPageId) => {
    if (pageId === 'home') return;
    setDraftConfig((prev) => ({
      ...prev,
      hiddenPages: prev.hiddenPages.includes(pageId) ? prev.hiddenPages : [...prev.hiddenPages, pageId],
    }));
  }, []);

  const restoreBuiltInPage = useCallback((pageId: BuiltInPageId) => {
    setDraftConfig((prev) => ({
      ...prev,
      hiddenPages: prev.hiddenPages.filter((p) => p !== pageId),
    }));
  }, []);

  const addCustomPage = useCallback((page: CustomPage) => {
    setDraftConfig((prev) => ({
      ...prev,
      customPages: [...prev.customPages, page],
    }));
  }, []);

  const updateCustomPage = useCallback((pageId: string, updater: (prev: CustomPage) => CustomPage) => {
    setDraftConfig((prev) => ({
      ...prev,
      customPages: prev.customPages.map((p) => (p.id === pageId ? updater(p) : p)),
    }));
  }, []);

  const removeCustomPage = useCallback((pageId: string) => {
    setDraftConfig((prev) => ({
      ...prev,
      customPages: prev.customPages.filter((p) => p.id !== pageId),
    }));
  }, []);

  const publishChanges = useCallback(async (): Promise<boolean> => {
    if (!user || !isAdmin) {
      setPublishError('You must be signed in as an admin to publish changes.');
      return false;
    }

    setIsPublishing(true);
    setPublishError(null);
    const targetPath = 'site_settings/live';
    try {
      const payload = {
        content: draftConfig.content,
        hiddenPages: draftConfig.hiddenPages.slice(0, 20),
        customPages: draftConfig.customPages.slice(0, 20),
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      };
      await setDoc(doc(db, 'site_settings', 'live'), payload);
      setPublishedConfig(structuredClone(draftConfig));
      setLastPublishedAt(Date.now());
      return true;
    } catch (err: any) {
      setPublishError(err?.message || 'Failed to publish changes.');
      try {
        handleFirestoreError(err, OperationType.WRITE, targetPath);
      } catch {
        // Error logged by handleFirestoreError; state already captures user-facing message
      }
      return false;
    } finally {
      setIsPublishing(false);
    }
  }, [user, isAdmin, draftConfig]);

  const discardChanges = useCallback(() => {
    setDraftConfig(structuredClone(publishedConfig));
    setPublishError(null);
  }, [publishedConfig]);

  const resetToDefaults = useCallback(() => {
    setDraftConfig(structuredClone(DEFAULT_SITE_CONFIG));
    setPublishError(null);
  }, []);

  return (
    <SiteContentContext.Provider
      value={{
        siteConfig,
        publishedConfig,
        draftConfig,
        isLoadingSite,
        isConsoleMode,
        isEditMode,
        canEdit,
        setIsEditMode,
        hasUnsavedChanges,
        isPublishing,
        publishError,
        lastPublishedAt,
        updateDraftContent,
        setDraftConfig,
        hideBuiltInPage,
        restoreBuiltInPage,
        addCustomPage,
        updateCustomPage,
        removeCustomPage,
        publishChanges,
        discardChanges,
        resetToDefaults,
        refreshLiveSite: fetchSiteConfig,
        textEditorRequest,
        openTextEditor: setTextEditorRequest,
        closeTextEditor: () => setTextEditorRequest(null),
        imageEditorRequest,
        openImageEditor: setImageEditorRequest,
        closeImageEditor: () => setImageEditorRequest(null),
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
};

export const useSiteContent = () => {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used inside SiteContentProvider');
  }
  return ctx;
};
