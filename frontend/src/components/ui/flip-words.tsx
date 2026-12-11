"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export function FlipWords({ words }: { words: readonly [string, ...string[]] }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion !== false || words.length < 2) return;

    const timer = window.setInterval(() => {
      setIndex((previous) => (previous + 1) % words.length);
    }, 2500);

    return () => window.clearInterval(timer);
  }, [reduceMotion, words.length]);

  const word = words[reduceMotion ? 0 : index % words.length];

  return (
    <span
      aria-hidden="true"
      className="inline-grid min-w-0 max-w-full grid-cols-1 grid-rows-1 text-cyan-300"
    >
      {words.map((option) => (
        <span key={option} className="invisible col-start-1 row-start-1">
          {option}
        </span>
      ))}
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={word}
          className="col-start-1 row-start-1"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
        >
          {word}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
