import { Maximize2, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { enterImmersive, isImmersive } from '../../lib/immersive';
import { PROFILE } from '../../data/profile';
import SocialIcon from '../icons/SocialIcon';

export default function Navbar() {
  const { isDark, toggleTheme } = useTheme();
  // the fullscreen button only appears on a touch-first device, and only
  // while the browser bars are still there
  const [chrome, setChrome] = useState(
    () => (window.matchMedia?.('(pointer: coarse)').matches ?? false) && !isImmersive(),
  );
  useEffect(() => {
    // touch-first only; the state value above already reflects the device
    if (!window.matchMedia?.('(pointer: coarse)').matches) return;
    const update = () => setChrome(!isImmersive());
    document.addEventListener('fullscreenchange', update);
    window.addEventListener('resize', update);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-transparent">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex w-full items-center justify-between px-5 py-5 sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
      >
        {/* Left: Logo + Brand Name */}
        <a
          href="#top"
          className="pointer-events-auto group inline-flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent rounded-lg"
        >
          <img
            src={PROFILE.assets.logo}
            alt={`${PROFILE.brand} logo`}
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <span className="font-[var(--font-display)] text-base font-bold tracking-tight text-[#3f3f46] transition-colors duration-200 group-hover:text-black dark:text-zinc-100 dark:group-hover:text-white sm:text-lg">
            {PROFILE.brand}
          </span>
        </a>

        {/* Right: Social Links + Theme Toggle */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2">
          <div className="flex items-center gap-0.5 sm:gap-1">
            {PROFILE.socials.map((social) => (
              <a
                key={social.id}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                title={social.label}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#3f3f46] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3f3f46]/10 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:text-zinc-300 dark:hover:bg-[#71717a]/20 dark:hover:text-white sm:h-10 sm:w-10"
              >
                <SocialIcon id={social.id} />
              </a>
            ))}
          </div>

          <span
            aria-hidden="true"
            className="mx-1 h-4 w-px bg-[#71717a]/35 dark:bg-[#71717a]/40 sm:mx-1.5"
          />

          {chrome && (
            <button
              type="button"
              onClick={() => enterImmersive()}
              aria-label="Full screen"
              title="Full screen"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#3f3f46] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3f3f46]/10 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:text-zinc-300 dark:hover:bg-[#71717a]/20 dark:hover:text-white sm:h-10 sm:w-10"
            >
              <Maximize2 className="h-[17px] w-[17px]" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#3f3f46] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3f3f46]/10 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:text-zinc-300 dark:hover:bg-[#71717a]/20 dark:hover:text-white sm:h-10 sm:w-10"
          >
            {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </nav>
    </header>
  );
}
