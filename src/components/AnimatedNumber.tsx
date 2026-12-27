"use client";

import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  format: (value: number) => string;
  className?: string;
}

/**
 * Smoothly tweens between numeric values while letting React leave the
 * animated text node alone (so streaming ticks never snap).
 */
export function AnimatedNumber({
  value,
  format,
  className,
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const displayed = useRef(value);
  const formatRef = useRef(format);
  const [initialText] = useState(() => format(value));

  useEffect(() => {
    formatRef.current = format;
  }, [format]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = displayed.current;
    if (from === value) {
      node.textContent = formatRef.current(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.85,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        displayed.current = latest;
        node.textContent = formatRef.current(latest);
      },
      onComplete: () => {
        displayed.current = value;
        node.textContent = formatRef.current(value);
      },
    });
    return () => controls.stop();
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {initialText}
    </span>
  );
}
