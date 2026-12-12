export interface SocialLink {
  id: 'github' | 'linkedin' | 'instagram' | 'email';
  label: string;
  href: string;
  handle: string;
}

export interface IdCardMetadata {
  label: string;
  value: string;
}

export const GRAPHITE_COLORS = {
  primary: '#3f3f46',
  secondary: '#71717a',
} as const;

/**
 * The shared AeroShards backdrop. Every section spreads this so its
 * shard field reads exactly like the Hero's; only `placement` (and the
 * theme / error handler) is set per section. Hold-to-gather is off
 * everywhere — the field is a calm backdrop, never a toy.
 */
export const SHARD_BACKDROP = {
  shardColor: GRAPHITE_COLORS.primary,
  accentColor: GRAPHITE_COLORS.secondary,
  backgroundColor: 'transparent',
  material: 'glass',
  markers: 'plus',
  mouseInteraction: true,
  pulseOnClick: true,
  holdToGather: false,
  intro: true,
} as const;

export const PROFILE = {
  brand: 'CoreCoderX',
  name: 'Sivaprakash J',
  role: 'College Student',
  headline: 'Computer Science Undergraduate & Software Developer',
  careerStatus:
    'Looking forward to contribute, learning and building impactful software with great teams',
  badgeStatus: 'OPEN TO OPPORTUNITY',
  institution: 'Anand Institute of Higher Technology',
  location: 'Chennai, India',
  email: 'sivaprakash.profile@gmail.com',
  githubUrl: 'https://github.com/CoreCoderX',
  githubShort: 'github.com/CoreCoderX',
  footerQuote: 'See you in the next commit',
  assets: {
    logo: '/assets/logo.png',
    bandLogo: '/assets/band-logo.png',
    idCard: {
      frontLight: '/assets/id-front-light.png',
      backLight: '/assets/id-back-light.png?v=2',
      frontDark: '/assets/id-front-dark.png',
      backDark: '/assets/id-back-dark.png?v=2',
      strapLight: '/assets/strap-light.png?v=2',
      strapDark: '/assets/strap-dark.png?v=2',
    },
  },
  idCard: {
    barcodeValue: '23UCSE93',
    details: [
      { label: 'ID No', value: '23UCSE93' },
      { label: 'Degree', value: 'B.E. CSE' },
      { label: 'Batch', value: '2023 – 2027' },
      { label: 'Email', value: 'sivaprakash.profile@gmail.com' },
      { label: 'Phone', value: '+91 63693 14163' },
    ] satisfies IdCardMetadata[],
    instructions: [
      'Handle all bugs with caution',
      'Connect for collaboration or opportunity',
      'Scan QR for digital verification',
    ],
  },
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      href: 'https://github.com/CoreCoderX',
      handle: 'CoreCoderX',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/sivaprakash-dev/',
      handle: 'sivaprakash-dev',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      href: 'https://www.instagram.com/sivaprakash.insta/',
      handle: 'sivaprakash.insta',
    },
  ] satisfies SocialLink[],
} as const;
