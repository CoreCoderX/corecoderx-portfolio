import { ArrowUpRight } from 'lucide-react';
import type { Project } from '../../data/projects';

interface ProjectCardProps {
  project: Project;
}

/**
 * Card face for the Projects scroll stack. Chrome mirrors the Expertise
 * deck card: mono index row with hairline, display title, graphite body,
 * mono tech pills. Corner plus markers echo the AeroShards marker motif.
 */
export default function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="relative flex min-h-[clamp(460px,62vh,660px)] w-full flex-col overflow-hidden rounded-2xl border border-[#71717a]/25 bg-white/96 p-6 shadow-sm backdrop-blur-md transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8 lg:p-10 dark:border-[#71717a]/30 dark:bg-[#09090b]/96">
      {/* ghost index watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-7 right-2 font-[var(--font-display)] text-[120px] leading-none font-bold text-[#71717a]/8 select-none sm:text-[160px] dark:text-zinc-300/8"
      >
        {project.index}
      </span>

      {/* corner markers — same plus motif as the AeroShards field */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 left-3 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-3 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-3 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 bottom-2.5 font-[var(--font-mono)] text-[10px] text-[#71717a]/50 dark:text-zinc-500/70"
      >
        +
      </span>

      {/* mono index row: 01 —— + —————————— GitHub */}
      <div className="relative z-10 flex items-center gap-3 font-[var(--font-mono)] text-[10.5px] font-medium tracking-[0.18em] text-[#71717a] uppercase dark:text-zinc-400">
        <span>{project.index}</span>
        <span aria-hidden="true" className="h-px w-6 bg-[#71717a]/40" />
        <span aria-hidden="true">+</span>
        <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-[#71717a]/30 to-transparent" />
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View ${project.title} on GitHub`}
          className="group inline-flex items-center gap-1.5 rounded-full border border-[#71717a]/30 bg-white/60 px-3 py-1 text-[10px] tracking-[0.16em] text-[#3f3f46] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3f3f46] hover:bg-[#3f3f46] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#71717a] dark:border-[#71717a]/35 dark:bg-[#09090b]/60 dark:text-zinc-300 dark:hover:border-zinc-100 dark:hover:bg-zinc-100 dark:hover:text-[#09090b]"
        >
          <span>GitHub</span>
          <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>

      {/* title */}
      <h3 className="relative z-10 mt-5 font-[var(--font-display)] text-2xl leading-[1.08] font-bold tracking-tight text-[#3f3f46] sm:text-3xl lg:text-[38px] dark:text-zinc-100">
        {project.title}
      </h3>

      <p className="relative z-10 mt-4 max-w-[70ch] text-[13.5px] leading-relaxed text-[#71717a] sm:text-[15px] dark:text-zinc-400">
        {project.body}
      </p>

      {/* tech pills */}
      <div className="relative z-10 mt-auto flex flex-wrap gap-1.5 pt-6">
        {project.tech.map((item) => (
          <span
            key={item}
            className="cursor-default rounded-full border border-[#71717a]/25 px-2.5 py-1 font-[var(--font-mono)] text-[11px] tracking-[0.03em] text-[#71717a] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#71717a]/45 hover:bg-[#3f3f46]/8 hover:text-[#3f3f46] dark:border-[#71717a]/30 dark:text-zinc-400 dark:hover:border-[#71717a]/50 dark:hover:bg-[#71717a]/15 dark:hover:text-zinc-100"
          >
            {item}
          </span>
        ))}
      </div>
    </article>
  );
}
