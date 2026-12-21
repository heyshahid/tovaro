"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;
export const spring = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.8,
} as const;
export const entrance = (step: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.36, delay: step * 0.055, ease },
});
export function RevealCard({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  return (
    <motion.article
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -2, transition: spring }}
      transition={{ duration: 0.4, ease }}
    >
      {children}
    </motion.article>
  );
}
export function Indicator({ id }: { id: string }) {
  return (
    <motion.span
      aria-hidden
      layoutId={id}
      transition={spring}
      className="absolute inset-0 -z-10 rounded-lg border border-black/[0.06] bg-white shadow-[0_1px_3px_#11111012]"
    />
  );
}
export function SwitchView({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={name}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{
          opacity: 0,
          y: -4,
          transition: { duration: reduced ? 0 : 0.1 },
        }}
        transition={{ duration: reduced ? 0 : 0.23, ease }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
