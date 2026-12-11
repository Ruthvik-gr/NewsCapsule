import type { ReactNode } from "react";
import { FlipWords } from "./flip-words";

interface LampProps {
  before?: string;
  words: readonly [string, ...string[]];
  after?: string;
  children?: ReactNode;
}

export default function Lamp({ before, words, after, children }: LampProps) {
  return (
    <section className="relative isolate flex min-h-[26rem] flex-1 flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-28 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[clamp(5.75rem,21%,11rem)] -z-10 mx-auto h-64 w-[min(90%,42rem)] sm:h-80"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.46),rgba(8,145,178,0.16)_43%,transparent_72%)]" />
        <div className="absolute inset-x-[12%] top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_18px_rgba(34,211,238,0.7)]" />
      </div>

      <h1 className="max-w-4xl text-[clamp(2.15rem,5.5vw,4.5rem)] font-semibold leading-[1.12] tracking-tight text-slate-50">
        <span className="sr-only">{[before, words[0], after].filter(Boolean).join(" ")}</span>
        <span aria-hidden="true" className="flex flex-wrap justify-center gap-x-[0.32em]">
          {before && <span>{before}</span>}
          <span className="inline-flex min-w-0 flex-wrap justify-center gap-x-[0.32em]">
            <FlipWords words={words} />
            {after && <span>{after}</span>}
          </span>
        </span>
      </h1>
      {children}
    </section>
  );
}
