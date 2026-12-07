export type JourneySide = 'left' | 'right';

export interface JourneyEntry {
  /** Short year label, e.g. "2023" or "Present". */
  year: string;
  /** Chapter title, e.g. "Genesis". */
  title: string;
  /** Bold opening statement. */
  lead: string;
  /** Body paragraphs. */
  body: string[];
  /** Bold closing statement. */
  closing: string;
  /** Which side of the viewport the content card sits on. */
  side: JourneySide;
}

/**
 * The Journey — 2023 → Present.
 * Copy is intentionally tight: one lead, two short paragraphs, one closing line.
 */
export const JOURNEY: JourneyEntry[] = [
  {
    year: '2023',
    title: 'Genesis',
    lead: 'Every journey begins with an idea. Mine began with curiosity.',
    body: [
      'This was the year I started exploring technology, design, and development. What began as curiosity slowly became a passion for building digital experiences — learning, experimenting, breaking things, and discovering how creativity and code could meet to make something meaningful.',
    ],
    closing: "It wasn't just the beginning of learning. It was the beginning of creating.",
    side: 'left',
  },
  {
    year: '2024',
    title: 'Ignition',
    lead: 'Ideas were no longer just ideas. It was time to bring them to life.',
    body: [
      'I moved beyond exploring and started putting knowledge into practice — building projects, experimenting with new technologies, and turning concepts in my head into real, working experiences. Every challenge became a lesson, every mistake a reason to think differently, and every small win fuel to build more.',
    ],
    closing: 'It wasn\'t just about writing code anymore. It was about turning imagination into reality.',
    side: 'right',
  },
  {
    year: '2025',
    title: 'Expansion',
    lead: 'Learning had a new dimension. It was time to step beyond the screen.',
    body: [
      'I stepped into the tech community — hackathons, workshops, and conversations with people who shared the same curiosity. I started to see the power of collaboration and learning through real-world experience. Every challenge brought a new perspective, every interaction sparked a new idea, and every experience pushed me past my comfort zone.',
    ],
    closing: "It wasn't just about learning anymore. It was about growing through people, experiences, and collaboration.",
    side: 'left',
  },
  {
    year: '2026',
    title: 'Breakthrough',
    lead: 'The experiences started turning into milestones. The hard work began to pay off.',
    body: [
      "I stepped into the professional world with an internship at Dvein and got my first taste of real-world development. Along the way came my first hackathon win — countless hours of learning and experimentation turning into a moment worth remembering. Every opportunity brought new responsibility, every challenge more confidence, and every achievement a reminder of how far I'd come.",
    ],
    closing: "It wasn't just about learning and exploring anymore. It was about proving to myself what I could achieve.",
    side: 'right',
  },
  {
    year: 'Present',
    title: 'Frontier',
    lead: 'A new chapter, where curiosity meets ambition and possibilities have no boundaries.',
    body: [
      "I'm exploring beyond the familiar — building real-world products, diving deeper into 3D web experiences, systems engineering, and the evolving world of AI. Every new technology pushes me to think differently; every project pushes me to turn ambitious ideas into something meaningful. As I keep learning, experimenting, and looking for opportunities to grow, I'm excited about what lies ahead.",
    ],
    closing: "It's no longer just about discovering what I can build. It's about discovering how far I can go.",
    side: 'left',
  },
];

/** Arc-length parameter (0..1) for each journey stop along the ribbon. */
export const JOURNEY_NODE_T = [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6];
