export interface Fact {
  label: string;
  value: string;
}

export interface SkillGroup {
  label: string;
  items: string[];
}

/* Copy is the same voice as the resume — practical, production-oriented, no hype. */
export const ABOUT_PARAGRAPHS: string[] = [
  'I’m Sivaprakash J, a software developer and Computer Science undergraduate at Anand Institute of Higher Technology, Chennai. Most of my curiosity ends up somewhere between an editor, a terminal, and an idea that I can’t leave alone. I enjoy exploring how things work beneath the surface, experimenting with different technologies, and taking on projects that push me beyond what I already know.',
  'My work sits across the stack: backend systems in Java, Spring Boot and FastAPI; interfaces in React, Next.js and Svelte; mobile in Flutter and React Native. Along the way I’ve shipped hackathon builds, interned on real product teams, and learned to move quickly without breaking the things that matter.',
  'Right now I’m focused on reliable systems and AI-assisted development — designing APIs that hold up under load, and using agents and tooling to shorten the distance between an idea and a working build.',
];

export const ABOUT_FACTS: Fact[] = [
  { label: 'Degree', value: 'B.E. CSE' },
  { label: 'Institution', value: 'AIHT, Chennai' },
  { label: 'Batch', value: '2023 – 2027' },
  { label: 'CGPA', value: '8.12 / 10' },
];

export const SKILL_GROUPS: SkillGroup[] = [
  { label: 'Languages', items: ['Java', 'JavaScript', 'TypeScript', 'Python', 'Dart', 'SQL'] },
  { label: 'Backend', items: ['Spring Boot', 'FastAPI', 'Node.js', 'REST', 'OAuth 2.0', 'Microservices'] },
  { label: 'Frontend', items: ['React', 'Next.js', 'Svelte', 'HTML', 'CSS'] },
  { label: 'Mobile', items: ['Flutter', 'React Native', 'Capacitor'] },
  { label: 'Data', items: ['PostgreSQL', 'MySQL', 'MongoDB'] },
  { label: 'AI & Tooling', items: ['LLMs', 'Agentic Workflows', 'Docker', 'Git', 'Linux'] },
];

export const RESUME = {
  pdfUrl: '/assets/resume-sivaprakash.pdf',
  pdfFilename: 'Sivaprakash_Resume.pdf',
  imageUrl: '/assets/Sivaprakash_Resume_2026.jpg',
  imageFilename: 'Sivaprakash_Resume_2026.jpg',
};
