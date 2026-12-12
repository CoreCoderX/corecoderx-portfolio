import { useEffect, useState } from 'react';
import { Maximize, Minimize, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { PROFILE } from '../../data/profile';
import SocialIcon from '../icons/SocialIcon';

export default function Navbar() {
  const { isDark, toggleTheme } = useTheme();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsSupported] = useState(
    () =>
      typeof document !== 'undefined' &&
      !!document.fullscreenEnabled &&
      typeof document.documentElement.requestFullscreen === 'function',
  );

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    }
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-transparent">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex w-full items-center justify-between px-5 py-5 sm:px-8 md:px-10 lg:px-12 xl:px-16 2xl:px-24"
      >
        {/* Left: Brand Name */}
        <a
          href="#top"
          className="pointer-events-auto group inline-flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent rounded-lg"
        >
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

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#3f3f46] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3f3f46]/10 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:text-zinc-300 dark:hover:bg-[#71717a]/20 dark:hover:text-white sm:h-10 sm:w-10"
          >
            {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          {fsSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={isFullscreen}
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#3f3f46] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3f3f46]/10 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:text-zinc-300 dark:hover:bg-[#71717a]/20 dark:hover:text-white sm:h-10 sm:w-10"
            >
              {isFullscreen ? <Minimize className="h-[18px] w-[18px]" /> : <Maximize className="h-[18px] w-[18px]" />}
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
