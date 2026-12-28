export type BuiltInPageId = 'home' | 'about' | 'vision' | 'team' | 'camps' | 'merch';

export type PageTemplateId =
  | 'story'
  | 'programs'
  | 'gallery'
  | 'roster'
  | 'coming_soon'
  | 'info';

export interface FrameworkFeatureItem {
  id: string;
  title: string;
  description: string;
}

export interface ProcessStepItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface PricingCardItem {
  id: string;
  label: string;
  price: string;
  sublabel: string;
  buttonText: string;
  featured?: boolean;
}

export interface PricingCategoryContent {
  title: string;
  description: string;
  cards: PricingCardItem[];
}

export interface LocationItem {
  id: string;
  name: string;
  address: string;
  city: string;
  img: string;
  mapUrl: string;
  objectPosition?: string;
}

export interface SocialItem {
  icon: string;
  href: string;
}

export interface StatCardItem {
  value: string;
  label: string;
}

export interface VisionImageItem {
  image: string;
  chapter: string;
  title: string;
}

export interface VisionSectionItem {
  title: string;
  content: string;
}

export interface TeamMemberItem {
  name: string;
  role: string;
  bio: string;
  img: string;
}

export interface TemplateCardItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  buttonText?: string;
}

export interface TemplateGalleryItem {
  id: string;
  image: string;
  caption: string;
}

export interface TemplateInfoBlock {
  id: string;
  title: string;
  body: string;
}

export interface CustomPageData {
  // Shared header
  eyebrow: string;
  headline: string;
  subheadline: string;
  // Story template
  heroImage: string;
  storyTitle: string;
  storyParagraphs: string[];
  ctaText: string;
  ctaTarget: string; // 'home' | 'pricing' | 'about' | etc.
  // Programs / Roster templates
  cards: TemplateCardItem[];
  // Gallery template
  galleryImages: TemplateGalleryItem[];
  marqueeText: string;
  // Info / Gallery pillars
  infoBlocks: TemplateInfoBlock[];
}

export interface CustomPage {
  id: string;
  navLabel: string;
  showInNav: boolean;
  template: PageTemplateId;
  data: CustomPageData;
}

export interface SiteContent {
  navbar: {
    logo: string;
    ctaText: string;
    pageLabels: Record<BuiltInPageId, string>;
    contactLabel: string;
  };
  hero: {
    backgroundImage: string;
    badgeText: string;
    socialProofBadge?: string;
    rLogo: string;
    soccerBall: string;
    xLogo: string;
    bgGridImages: string[];
    mainTitle: string;
    subtext: string;
    cta1Text: string;
    cta2Text: string;
    mediaShowcase?: {
      videoUrl: string;
      posterImage?: string;
      videoAlt?: string;
      leftImage: string;
      leftCaption: string;
      rightImage: string;
      rightCaption: string;
    };
  };
  logoCarousel: {
    headingBefore: string;
    highlight1: string;
    headingMiddle: string;
    highlight2: string;
    logos: string[];
  };
  framework: {
    badgeText: string;
    title: string;
    subtitle: string;
    mediaType: 'video' | 'image';
    videoUrl: string;
    imageUrl: string;
    centerBadgeLeft: string;
    centerBadgeRight: string;
    features: FrameworkFeatureItem[];
  };
  process: {
    title: string;
    description: string;
    items: ProcessStepItem[];
  };
  pricing: {
    badgeText: string;
    bookingUrl: string;
    privateTab: PricingCategoryContent;
    duoTab: PricingCategoryContent;
    trioTab: PricingCategoryContent;
    groupTab: PricingCategoryContent;
  };
  locations: {
    badgeText: string;
    title: string;
    description: string;
    items: LocationItem[];
  };
  policy: {
    backgroundImage: string;
    duoTitle: string;
    duoText: string;
    rulesTitle: string;
    policies: string[];
    tagline: string;
  };
  footer: {
    logo: string;
    brandName: string;
    phoneNumber: string;
    email: string;
    address: string;
    navTitle: string;
    copyright: string;
    socials: SocialItem[];
  };
  about: {
    topBrand: string;
    watermark: string;
    headline: string;
    subheadline: string;
    section1Title: string;
    section1Paragraphs: string[];
    stats: StatCardItem[];
    coachImage: string;
    section2Image: string;
    section2Badge: string;
    section2Title: string;
    section2Paragraphs: string[];
    ctaText: string;
  };
  vision: {
    title: string;
    marqueeText: string;
    visionImages: VisionImageItem[];
    sections: VisionSectionItem[];
  };
  team: {
    title: string;
    members: TeamMemberItem[];
  };
  camps: {
    title: string;
    subtitle: string;
  };
  merch: {
    title: string;
    subtitle: string;
  };
}

export interface SiteConfigDocument {
  content: SiteContent;
  hiddenPages: BuiltInPageId[];
  customPages: CustomPage[];
}
