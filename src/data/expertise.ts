export interface ExpertiseIcon {
  /** Stable id, also the texture cache key. */
  id: string;
  /** Display label used in chips and the hover tooltip. */
  label: string;
  /** SVG file under `/assets/expertise/`. */
  file: string;
}

export interface ExpertiseCategory {
  id: string;
  /** Two-digit index printed above the title, e.g. "01". */
  index: string;
  title: string;
  /** Explanation paragraph shown on the left. */
  body: string;
  /** Short, concrete notes that fill out the card. */
  highlights: string[];
  /** Icons arranged on the podium, in order. */
  icons: ExpertiseIcon[];
}

/**
 * The Expertise — six categories, scroll-driven.
 * Copy is the author's own; icons are brand SVGs under public/assets/expertise.
 * Icons keep their brand colours and stand on display plinths (see Shelf).
 */
export const EXPERTISE: ExpertiseCategory[] = [
  {
    id: 'agentic',
    index: '01',
    title: 'Agentic Development',
    body: 'Why write every line yourself when you have a small army of AI agents waiting for instructions? I experiment with Claude Code, Codex, OpenCode, and Cline to explore codebases, plan features, debug bugs, and build things. I handle the architecture, they handle the typing, and we occasionally disagree on how things should work.',
    highlights: [
      'Multi-agent code exploration',
      'Spec → plan → implementation',
      'Review, debug, and refactor loops',
    ],
    icons: [
      { id: 'claude', label: 'Claude Code', file: '/assets/expertise/claude.svg' },
      { id: 'codex', label: 'OpenAI Codex', file: '/assets/expertise/codex.svg' },
      { id: 'opencode', label: 'OpenCode', file: '/assets/expertise/opencode.svg' },
      { id: 'cline', label: 'Cline', file: '/assets/expertise/cline.svg' },
    ],
  },
  {
    id: 'application',
    index: '02',
    title: 'Application Development',
    body: "Web, mobile, desktop... apparently, I can't settle for just one platform. I experiment with Flutter, React Native, Capacitor, and Tauri to turn ideas into actual applications. Different frameworks, different headaches, same mission: ship something that works.",
    highlights: [
      'Cross-platform from one codebase',
      'Native feel, shared UI',
      'Ship to web, mobile, desktop',
    ],
    icons: [
      { id: 'androidstudio', label: 'Android Studio', file: '/assets/expertise/androidstudio.svg' },
      { id: 'flutter', label: 'Flutter', file: '/assets/expertise/flutter.svg' },
      { id: 'expo', label: 'Expo / React Native', file: '/assets/expertise/expo.svg' },
      { id: 'capacitor', label: 'Capacitor', file: '/assets/expertise/capacitor.svg' },
      { id: 'tauri', label: 'Tauri', file: '/assets/expertise/tauri.svg' },
    ],
  },
  {
    id: 'languages',
    index: '03',
    title: 'Programming Languages',
    body: "Java, Python, JavaScript, TypeScript, C, C#, Kotlin, SQL. I've got enough syntax in my head to confuse myself on a daily basis. Each language has its own strengths, quirks, and questionable design decisions. The fun part is figuring out which one gets the job done without starting a new argument.",
    highlights: [
      'Typed and dynamic, as needed',
      'From systems code to scripting',
      'Polyglot problem solving',
    ],
    icons: [
      { id: 'java', label: 'Java', file: '/assets/expertise/java.svg' },
      { id: 'python', label: 'Python', file: '/assets/expertise/python.svg' },
      { id: 'javascript', label: 'JavaScript', file: '/assets/expertise/javascript.svg' },
      { id: 'typescript', label: 'TypeScript', file: '/assets/expertise/typescript.svg' },
      { id: 'c', label: 'C', file: '/assets/expertise/c.svg' },
      { id: 'csharp', label: 'C#', file: '/assets/expertise/csharp.svg' },
      { id: 'kotlin', label: 'Kotlin', file: '/assets/expertise/kotlin.svg' },
      { id: 'mysql', label: 'SQL', file: '/assets/expertise/mysql.svg' },
    ],
  },
  {
    id: 'backend',
    index: '04',
    title: 'Backend & Infrastructure',
    body: "The frontend looks pretty. The backend makes sure it isn't lying. I build APIs, manage databases, handle authentication, and deal with all the invisible things that keep applications alive. Spring Boot, Node.js, FastAPI, Docker, Kubernetes... basically, making sure everything works beyond the magical world of localhost.",
    highlights: [
      'REST APIs and auth that scale',
      'Persistence, caching, queues',
      'Containers and deployments',
    ],
    icons: [
      { id: 'springboot', label: 'Spring Boot', file: '/assets/expertise/springboot.svg' },
      { id: 'nodedotjs', label: 'Node.js', file: '/assets/expertise/nodedotjs.svg' },
      { id: 'fastapi', label: 'FastAPI', file: '/assets/expertise/fastapi.svg' },
      { id: 'postgresql', label: 'PostgreSQL', file: '/assets/expertise/postgresql.svg' },
      { id: 'docker', label: 'Docker', file: '/assets/expertise/docker.svg' },
      { id: 'kubernetes', label: 'Kubernetes', file: '/assets/expertise/kubernetes.svg' },
    ],
  },
  {
    id: 'tooling',
    index: '05',
    title: 'Developer Tooling & Systems',
    body: 'My terminal is basically my second home. Git saves my mistakes, Postman tests my assumptions, Bash runs my commands, and Docker keeps things from working differently on every machine. A little automation here, a little debugging there. Just trying to keep the development chaos organized.',
    highlights: [
      'Version control discipline',
      'API testing and automation',
      'Reproducible environments',
    ],
    icons: [
      { id: 'git', label: 'Git', file: '/assets/expertise/git.svg' },
      { id: 'github', label: 'GitHub', file: '/assets/expertise/github.svg' },
      { id: 'postman', label: 'Postman', file: '/assets/expertise/postman.svg' },
      { id: 'gnubash', label: 'Bash', file: '/assets/expertise/gnubash.svg' },
      { id: 'linux', label: 'Linux', file: '/assets/expertise/linux.svg' },
      { id: 'apachemaven', label: 'Maven', file: '/assets/expertise/apachemaven.svg' },
      { id: 'gradle', label: 'Gradle', file: '/assets/expertise/gradle.svg' },
    ],
  },
  {
    id: 'frontend',
    index: '06',
    title: 'Frontend & Creative Engineering',
    body: 'Pixels, components, animations, and the occasional unnecessary 3D experiment. I build interfaces with React and Next.js, then disappear down the Three.js, WebGL, and GSAP rabbit hole. Because apparently, making a website responsive wasn\u2019t enough; now it needs to move in three dimensions too.',
    highlights: [
      'Component systems and design',
      'Motion and 3D interfaces',
      'From mockup to production',
    ],
    icons: [
      { id: 'react', label: 'React', file: '/assets/expertise/react.svg' },
      { id: 'nextdotjs', label: 'Next.js', file: '/assets/expertise/nextdotjs.svg' },
      { id: 'threedotjs', label: 'Three.js', file: '/assets/expertise/threedotjs.svg' },
      { id: 'webgl', label: 'WebGL', file: '/assets/expertise/webgl.svg' },
      { id: 'gsap', label: 'GSAP', file: '/assets/expertise/gsap.svg' },
      { id: 'html5', label: 'HTML/CSS', file: '/assets/expertise/html5.svg' },
    ],
  },
];
