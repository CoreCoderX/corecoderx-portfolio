export interface ExpertiseIcon { id: string; label: string; file: string }
export interface ExpertiseCategory {
  id: string; index: string; shortTitle: string; title: string; body: string;
  highlights: string[]; icons: ExpertiseIcon[];
}
const tools = (items: [string, string][]): ExpertiseIcon[] => items.map(([id, label]) => ({ id, label, file: `/assets/expertise/${id}.svg` }));
export const EXPERTISE: ExpertiseCategory[] = [
  {
    id: 'agentic', index: '01', shortTitle: 'Agentic', title: 'Agentic Development',
    body: 'Why write every line yourself when you have a small army of AI agents waiting for instructions? I experiment with Claude Code, Codex, OpenCode, and Cline to explore codebases, plan features, debug bugs, and build things. I handle the architecture, they handle the typing, and we occasionally disagree on how things should work.',
    highlights: [], icons: tools([['claude','Claude Code'],['codex','OpenAI Codex'],['opencode','OpenCode'],['cline','Cline'],['cursor','Cursor'],['freebuff','Freebuff / Codebuff'],['gemini','Gemini CLI / Antigravity'],['kilocode','Kilo Code']]),
  },
  {
    id: 'application', index: '02', shortTitle: 'Applications', title: 'Application Development',
    body: "Web, mobile, desktop... apparently, I can't settle for just one platform. I experiment with Flutter, React Native, Capacitor, and Tauri to turn ideas into actual applications. Different frameworks, different headaches, same mission: ship something that works.",
    highlights: [], icons: tools([['flutter','Flutter'],['react','React Native'],['capacitor','Capacitor'],['tauri','Tauri'],['electron','Electron'],['android','Android SDK'],['kotlin','Kotlin Multiplatform'],['expo','Expo']]),
  },
  {
    id: 'languages', index: '03', shortTitle: 'Languages', title: 'Programming Languages',
    body: "Java, Python, JavaScript, TypeScript, C, C#, Kotlin, SQL. I've got enough syntax in my head to confuse myself on a daily basis. Each language has its own strengths, quirks, and questionable design decisions. The fun part is figuring out which one gets the job done without starting a new argument.",
    highlights: [], icons: tools([['java','Java'],['python','Python'],['javascript','JavaScript'],['typescript','TypeScript'],['c','C'],['csharp','C#'],['kotlin','Kotlin'],['mysql','SQL']]),
  },
  {
    id: 'backend', index: '04', shortTitle: 'Backend', title: 'Backend & Infrastructure',
    body: "The frontend looks pretty. The backend makes sure it isn't lying. I build APIs, manage databases, handle authentication, and deal with all the invisible things that keep applications alive. Spring Boot, Node.js, FastAPI, Docker, Kubernetes... basically, making sure everything works beyond the magical world of localhost.",
    highlights: [], icons: tools([['springboot','Spring Boot'],['nodedotjs','Node.js'],['fastapi','FastAPI'],['express','Express.js'],['docker','Docker'],['kubernetes','Kubernetes'],['nginx','Nginx'],['oauth','OAuth 2.0']]),
  },
  {
    id: 'tooling', index: '05', shortTitle: 'Tooling', title: 'Developer Tooling & Systems',
    body: 'My terminal is basically my second home. Git saves my mistakes, Postman tests my assumptions, Bash runs my commands, and Docker keeps things from working differently on every machine. A little automation here, a little debugging there. Just trying to keep the development chaos organized.',
    highlights: [], icons: tools([['git','Git'],['github','GitHub'],['postman','Postman'],['gnubash','Bash'],['powershell','PowerShell'],['linux','Linux'],['vscode','VS Code'],['githubactions','GitHub Actions']]),
  },
  {
    id: 'frontend', index: '06', shortTitle: 'Frontend', title: 'Frontend & Creative Engineering',
    body: "Pixels, components, animations, and the occasional unnecessary 3D experiment. I build interfaces with React and Next.js, then disappear down the Three.js, WebGL, and GSAP rabbit hole. Because apparently, making a website responsive wasn't enough; now it needs to move in three dimensions too.",
    highlights: [], icons: tools([['react','React'],['nextdotjs','Next.js'],['vite','Vite'],['tailwindcss','Tailwind CSS'],['threedotjs','Three.js'],['webgl','WebGL'],['gsap','GSAP'],['framer','Framer Motion']]),
  },
  {
    id: 'ai', index: '07', shortTitle: 'AI & ML', title: 'Artificial Intelligence & Machine Learning',
    body: 'Not everything needs to be an LLM, but apparently everything is getting one anyway. I experiment with machine learning, computer vision, model integration, and AI-powered features using tools like OpenCV, MediaPipe, and Python. From detecting objects to making applications a little smarter, occasionally teaching machines something is more difficult than expected.',
    highlights: [], icons: tools([['opencv','OpenCV'],['mediapipe','MediaPipe'],['pytorch','PyTorch'],['tensorflow','TensorFlow'],['yolo','YOLO'],['scikitlearn','Scikit-learn'],['huggingface','Hugging Face'],['onnx','ONNX Runtime']]),
  },
  {
    id: 'database', index: '08', shortTitle: 'Databases', title: 'Database Engineering & Data Management',
    body: 'Somewhere between storing user data and wondering why a query takes forever, I developed an appreciation for databases. PostgreSQL, MongoDB, Redis, Firebase... relational, document-based, or in-memory, they all have their moments. Because apparently, saving data is easy until you actually need to find it.',
    highlights: [], icons: tools([['postgresql','PostgreSQL'],['mongodb','MongoDB'],['redis','Redis'],['firebase','Firebase'],['mysql','MySQL'],['sqlite','SQLite'],['elasticsearch','Elasticsearch'],['prisma','Prisma']]),
  },
  {
    id: 'deployment', index: '09', shortTitle: 'Deployment', title: 'CI/CD & Deployment Engineering',
    body: 'Building an application is one thing; getting it running somewhere outside my laptop is another. I work with deployment workflows, hosting environments, build automation, and containerization to get applications from development to production. Because "it works on my machine" isn\'t exactly a deployment strategy.',
    highlights: [], icons: tools([['docker','Docker'],['githubactions','GitHub Actions'],['vercel','Vercel'],['netlify','Netlify'],['render','Render'],['linux','Linux'],['nginx','Nginx'],['cloudflare','Cloudflare']]),
  },
  {
    id: 'systems', index: '10', shortTitle: 'Systems', title: 'Systems Programming & Reverse Engineering',
    body: "Getting closer to the machine, where things get a little more interesting and a lot less forgiving. I explore low-level programming, memory management, native application development, and reverse engineering to understand how software works beneath the surface. Less hiding behind abstractions, more figuring out what's actually happening under the hood. Because apparently, writing application code wasn't complicated enough.",
    highlights: [], icons: tools([['rust','Rust'],['c','C'],['cplusplus','C++'],['linux','Linux'],['tokio','Tokio'],['slint','Slint'],['ghidra','Ghidra'],['ida','IDA Free']]),
  },
];
