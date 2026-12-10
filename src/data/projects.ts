export interface Project {
  id: string;
  /** Two-digit index printed on the card, e.g. "01". */
  index: string;
  name: string;
  tagline: string;
  body: string;
  stack: string[];
  github: string;
}

/**
 * Selected work — four projects, ordered newest to oldest.
 * Copy is the author's own; links point at the public repositories.
 */
export const PROJECTS: Project[] = [
  {
    id: 'keymontr',
    index: '01',
    name: 'Keymontr',
    tagline: 'Intelligent Secret Detection & Prevention',
    body: 'Hardcoding API keys is easy. Accidentally pushing them to GitHub is even easier. Keymontr is a VS Code extension I built to catch secrets before they leave the editor. It combines regex matching, entropy analysis, contextual scoring, and multiple detection layers to identify exposed credentials while you type. It also provides one-click fixes, .env migration, and Git pre-commit protection. Because finding out your API key is public from an unexpected cloud bill is not exactly a fun debugging session.',
    stack: ['TypeScript', 'VS Code Extension API', 'Node.js', 'Gitleaks Rules', 'Shannon Entropy', 'StringGroup', 'Jest', 'esbuild'],
    github: 'https://github.com/CoreCoderX/Keymontr',
  },
  {
    id: 'zenxchat',
    index: '02',
    name: 'ZenXChat',
    tagline: 'A Multi-Model AI Chat Application',
    body: 'I wanted an AI chat application where I could switch between models without juggling different platforms, so I built one myself. ZenXChat connects to OpenRouter to support multiple AI models, with BYOK, real-time streaming, conversation management, and file attachments. It also includes side-by-side model comparisons, live reasoning traces, and a native Android experience. Basically, one chat interface, dozens of models, and absolutely no shortage of things to experiment with.',
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'OpenRouter API', 'Capacitor', 'Zustand', 'Framer Motion'],
    github: 'https://github.com/CoreCoderX/ZenXChat',
  },
  {
    id: 'bankbackend',
    index: '03',
    name: 'BankBackendApp',
    tagline: 'A Modular Digital Banking Backend',
    body: "Banking applications aren't just about checking balances and transferring money. There's authentication, transaction processing, account management, KYC, and a whole lot of security to worry about. I built a modular banking REST API with Spring Boot, covering everything from email OTP and device verification to TOTP authentication, UPI payments, and card management. With audit logging, database migrations, and role-based access, there's quite a bit happening behind that simple \u201cTransfer Money\u201d button.",
    stack: ['Java 21', 'Spring Boot', 'Spring Security', 'PostgreSQL', 'Spring Data JPA', 'JWT', 'Flyway', 'SpringDoc OpenAPI'],
    github: 'https://github.com/CoreCoderX/BankBackendApp',
  },
  {
    id: 'crashpulse',
    index: '04',
    name: 'CrashPulse',
    tagline: 'AI-Powered Traffic Accident Detection & Emergency Response',
    body: 'An accident detection system is only useful if someone actually gets notified. CrashPulse combines computer vision-based accident detection with a native Android application that delivers evidence-backed emergency alerts. I worked on the Android client, which receives incident notifications, displays full-screen alarms with the actual evidence frame, and lets people review and decide what happens next. No automatic emergency calls, no machine making life-changing decisions. Just making sure the right information reaches a human when it matters.',
    stack: ['Kotlin', 'Jetpack Compose', 'Retrofit', 'OkHttp', 'Firebase Cloud Messaging', 'Android Keystore', 'FastAPI', 'YOLO'],
    github: 'https://github.com/CoreCoderX/CrashPulse-accident-detection',
  },
];
