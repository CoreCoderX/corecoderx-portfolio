import { Suspense, lazy, useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import Hero from './components/sections/Hero';
import AboutSection from './components/sections/AboutSection';
import EducationSection from './components/sections/EducationSection';
import { ThemeProvider } from './context/ThemeContext';
import { syncImmersive } from './lib/immersive';
import { finishPortfolioLoading } from './lib/loader';
import { PROFILE } from './data/profile';

/* Below-the-fold sections (and their heavy deps — Three.js journey,
   certificate strip, footer plates) load as separate chunks after the
   first paint, so the initial bundle is just the hero shell. */
const JourneyTimeline = lazy(() => import('./components/sections/JourneyTimeline'));
const ProjectsSection = lazy(() => import('./components/sections/ProjectsSection'));
const CertificationsSection = lazy(() => import('./components/sections/CertificationsSection'));
const ContactSection = lazy(() => import('./components/sections/ContactSection'));
const FooterSection = lazy(() => import('./components/sections/FooterSection'));

/* Skeleton fallbacks sized to each section's real track height, so a
   lazy chunk arriving mid-scroll swaps in with zero layout shift. */
function Skel({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-[#3f3f46]/10 dark:bg-white/10 ${className}`} aria-hidden="true" />;
}
function JourneySkeleton() {
  return (
    <div className="relative h-[1500vh]" aria-hidden="true">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center gap-6 px-6">
        <Skel className="h-10 w-64 max-w-[70vw]" />
        <Skel className="h-3 w-40" />
        <Skel className="mt-6 h-28 w-28 rounded-full" />
        <Skel className="mt-10 h-2 w-3/4 max-w-xl" />
      </div>
    </div>
  );
}
function ProjectsSkeleton() {
  return (
    <div className="relative h-[340vh]" aria-hidden="true">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center gap-8 px-6">
        <Skel className="h-10 w-56 max-w-[70vw]" />
        <Skel className="h-[46vh] w-full max-w-5xl rounded-2xl" />
      </div>
    </div>
  );
}
function CertSkeleton() {
  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center gap-10 px-6 py-[14vh]" aria-hidden="true">
      <Skel className="h-10 w-72 max-w-[80vw]" />
      <div className="flex w-full max-w-6xl items-end justify-center gap-6">
        <Skel className="hidden h-[34vh] flex-1 md:block" />
        <Skel className="h-[44vh] w-full max-w-2xl" />
        <Skel className="hidden h-[34vh] flex-1 md:block" />
      </div>
    </div>
  );
}
function ContactSkeleton() {
  return (
    <div className="flex min-h-[90svh] items-center justify-center px-5 py-[10vh]" aria-hidden="true">
      <Skel className="h-[480px] w-full max-w-[1240px] rounded-[28px]" />
    </div>
  );
}

/** Warm the hero badge textures while the loader is still up. */
function preloadHeroImages(): Promise<void> {
  let dark = false;
  try {
    dark = localStorage.getItem('corecoderx-theme') === 'dark';
  } catch {
    dark = false;
  }
  const id = dark ? PROFILE.assets.idCard.frontDark : PROFILE.assets.idCard.frontLight;
  const strap = dark ? PROFILE.assets.idCard.strapDark : PROFILE.assets.idCard.strapLight;
  const load = (src: string) =>
    new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = src;
    });
  return Promise.all([load(id), load(strap)]).then(() => undefined);
}

export default function App() {
  useEffect(() => {
    // mirrors the browser's fullscreen state; never asks for it itself
    syncImmersive();
    document.addEventListener('fullscreenchange', syncImmersive);
    return () => document.removeEventListener('fullscreenchange', syncImmersive);
  }, []);

  useEffect(() => {
    // Cloudflare Web Analytics (site-wide, no cookies/fingerprinting).
    // Loads only when VITE_CLOUDFLARE_ANALYTICS_TOKEN is configured in
    // Vercel — the token is public site config, not a secret. See
    // api-worker/README.md for how to obtain and verify it.
    const token = ((import.meta.env.VITE_CLOUDFLARE_ANALYTICS_TOKEN as string | undefined) ?? '').trim();
    if (!token || document.querySelector('script[data-cf-beacon]')) return;
    const script = document.createElement('script');
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.defer = true;
    script.dataset.cfBeacon = JSON.stringify({ token });
    document.head.appendChild(script);
    return () => script.remove();
  }, []);

  /* Hold the loader until the hero's heavy layers have *actually*
     rendered their first frames (AeroShards WebGPU compile + Lanyard
     first frame, reported via 'ccx:part-ready'). Fonts/images warm in
     parallel. A hard cap guarantees the loader can never trap the page
     if a canvas fails to ever signal. */
  useEffect(() => {
    let cancelled = false;
    const parts = new Set<string>();
    let done = false;
    const maybeFinish = () => {
      if (cancelled || done) return;
      if (parts.has('shards') && parts.has('lanyard')) {
        done = true;
        finishPortfolioLoading();
      }
    };
    const onPart = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail) parts.add(detail);
      maybeFinish();
    };
    window.addEventListener('ccx:part-ready', onPart as EventListener);
    const cap = window.setTimeout(() => {
      if (!cancelled) finishPortfolioLoading();
    }, 3800);
    // Warm fonts + badge textures in parallel with the canvas compiles.
    void document.fonts?.load('700 100px "Space Grotesk"');
    void preloadHeroImages();
    return () => {
      cancelled = true;
      window.removeEventListener('ccx:part-ready', onPart as EventListener);
      window.clearTimeout(cap);
    };
  }, []);

  /* Warm the lazy chunks during idle time after the loader lifts, so
     scrolling down meets real sections instead of skeletons. */
  useEffect(() => {
    let scheduled = false;
    const prefetch = () => {
      if (scheduled) return;
      scheduled = true;
      void import('./components/sections/JourneyTimeline');
      void import('./components/sections/ProjectsSection');
      void import('./components/sections/CertificationsSection');
      void import('./components/sections/ContactSection');
      void import('./components/sections/FooterSection');
    };
    const schedule = () => {
      const ric = window.requestIdleCallback?.bind(window);
      if (ric) ric(prefetch, { timeout: 5000 });
      else window.setTimeout(prefetch, 1500);
    };
    window.addEventListener('ccx:ready', schedule, { once: true });
    const fallback = window.setTimeout(schedule, 4000);
    return () => {
      window.removeEventListener('ccx:ready', schedule);
      window.clearTimeout(fallback);
    };
  }, []);

  return (
    <ThemeProvider>
      <div className="min-h-[100svh] w-full bg-white text-[#3f3f46] dark:bg-[#09090b] dark:text-zinc-100">
        <Navbar />
        <main id="site-main" className="relative z-10 mb-[50dvh]">
          <Hero />
          <AboutSection />
          <EducationSection />
          <Suspense fallback={<JourneySkeleton />}>
            <JourneyTimeline />
          </Suspense>
          <Suspense fallback={<ProjectsSkeleton />}>
            <ProjectsSection />
          </Suspense>
          <Suspense fallback={<CertSkeleton />}>
            <CertificationsSection />
          </Suspense>
          <Suspense fallback={<ContactSkeleton />}>
            <ContactSection />
          </Suspense>
        </main>
        {/* Parallax reveal footer: fixed behind <main>; main's bottom
            margin (half a viewport) is the space it reveals into. */}
        <Suspense fallback={null}>
          <FooterSection />
        </Suspense>
      </div>
    </ThemeProvider>
  );
}
