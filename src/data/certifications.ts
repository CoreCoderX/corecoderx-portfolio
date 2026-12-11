/* Certificates shown in the Certifications tri-panel slider.
   Titles/meta are cleaned-up versions of the asset filenames — edit here
   (like `data/projects.ts`) if the wording should change. */

export interface Certificate {
  id: string;
  title: string;
  meta: string;
  year?: string;
  /** One dry line about the certificate — the section's voice. */
  text: string;
  src: string;
  alt: string;
}

export const CERTIFICATES: Certificate[] = [
  {
    id: 'google-genesis-thinkathon',
    title: 'Google Genesis Thinkathon',
    meta: 'Thinkathon',
    text: 'A thinkathon: a hackathon where the laptops stay shut for the first hour while everyone “aligns”. Then we built anyway.',
    src: '/assets/certs/cert-google-genesis-thinkathon.webp',
    alt: 'Google Genesis Thinkathon certificate',
  },
  {
    id: 'innov-2025',
    title: 'Innov 2025',
    meta: 'Innov',
    year: '2025',
    text: 'A full year of innovating, which mostly meant renaming the roadmap every quarter. The certificate never asked for proof.',
    src: '/assets/certs/cert-innov-2025.webp',
    alt: 'Innov 2025 certificate',
  },
  {
    id: 'innov-2026',
    title: 'Innov 2026',
    meta: 'Innov',
    year: '2026',
    text: 'The sequel. Fewer bugs in the demos, better slides, identical caffeine dependency.',
    src: '/assets/certs/cert-innov-2026.webp',
    alt: 'Innov 2026 certificate',
  },
  {
    id: 'dvein-internship',
    title: 'Dvein Internship',
    meta: 'Internship',
    text: 'The internship that officially promoted “watching tutorials at 2×” to professional development.',
    src: '/assets/certs/cert-dvein-internship.webp',
    alt: 'Dvein internship completion certificate',
  },
  {
    id: 'motion-cut-internship',
    title: 'Motion Cut Internship',
    meta: 'Internship',
    text: 'Shipped real work and learned that motion design is ten percent animation and ninety percent waiting for renders.',
    src: '/assets/certs/cert-motion-cut-internship.webp',
    alt: 'Motion Cut internship certificate',
  },
  {
    id: 'rit-participation',
    title: 'RIT — Participation',
    meta: 'Participation',
    text: 'Participation certificates are underrated — they mean you showed up, which is step one of every good story.',
    src: '/assets/certs/cert-rit-participation.webp',
    alt: 'RIT participation certificate',
  },
  {
    id: 'rit-winner',
    title: 'RIT — Winner',
    meta: 'Winner',
    text: 'The winning one. I keep both RIT certificates side by side so the participation one doesn’t get lonely.',
    src: '/assets/certs/cert-rit-winner-2026.webp',
    alt: 'RIT winner certificate',
  },
  {
    id: 'ssn-springboot-workshop',
    title: 'SSN Spring Boot Workshop',
    meta: 'Workshop',
    text: 'A full day of Spring Boot, microservices and containers. I understood all of it for about eleven minutes.',
    src: '/assets/certs/cert-ssn-springboot-workshop.webp',
    alt: 'SSN Spring Boot, microservice and containerization workshop certificate',
  },
  {
    id: 'zoho-hackathon',
    title: 'Zoho Hackathon',
    meta: 'Hackathon',
    text: 'Thirty hours, one idea, zero sleep. Zoho handed out certificates; my brain handed out a warning.',
    src: '/assets/certs/cert-zoho-hackathon.webp',
    alt: 'Zoho hackathon certificate',
  },
  {
    id: 'bangalore-sanganram',
    title: 'Bangalore Code Sanganram',
    meta: 'Hackathon',
    text: 'Three days of hackathon in Bangalore. The certificate survived the trip home considerably better than I did.',
    src: '/assets/certs/cert-bangalore-sanganram.webp',
    alt: 'Bangalore Code Sanganram three-day hackathon certificate',
  },
];
