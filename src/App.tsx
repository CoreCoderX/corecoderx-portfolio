import { useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import Hero from './components/sections/Hero';
import AboutSection from './components/sections/AboutSection';
import EducationSection from './components/sections/EducationSection';
import JourneyTimeline from './components/sections/JourneyTimeline';
import CertificationsSection from './components/sections/CertificationsSection';
import ContactSection from './components/sections/ContactSection';
import ProjectsSection from './components/sections/ProjectsSection';
import { ThemeProvider } from './context/ThemeContext';
import { primeImmersiveOnFirstGesture, syncImmersive } from './lib/immersive';

export default function App() {
  useEffect(() => {
    syncImmersive();
    const release = primeImmersiveOnFirstGesture();
    document.addEventListener('fullscreenchange', syncImmersive);
    return () => {
      release();
      document.removeEventListener('fullscreenchange', syncImmersive);
    };
  }, []);

  return (
    <ThemeProvider>
      <div className="min-h-[100svh] w-full bg-white text-[#3f3f46] dark:bg-[#09090b] dark:text-zinc-100">
        <Navbar />
        <main>
          <Hero />
          <AboutSection />
          <EducationSection />
          <JourneyTimeline />
          <ProjectsSection />
          <CertificationsSection />
          <ContactSection />
        </main>
      </div>
    </ThemeProvider>
  );
}
