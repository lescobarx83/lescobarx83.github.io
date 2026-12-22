import { useState, useEffect, useRef } from "react";

/**
 * Smoothly animates a numeric score toward targetValue using requestAnimationFrame.
 * Honors prefers-reduced-motion (snaps immediately) and tracks the live mid-flight
 * value per frame so rapid subject/week/day switches never jump backward.
 */
export const useAnimatedScore = (
  targetValue: number | null,
  duration: number = 800
): number | null => {
  const [displayValue, setDisplayValue] = useState<number | null>(targetValue);
  const currentRef = useRef<number | null>(targetValue);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (targetValue === null) {
      currentRef.current = null;
      setDisplayValue(null);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || duration <= 0 || currentRef.current === null) {
      currentRef.current = targetValue;
      setDisplayValue(targetValue);
      return;
    }

    const startValue = currentRef.current;
    if (Math.abs(targetValue - startValue) < 0.01) {
      currentRef.current = targetValue;
      setDisplayValue(targetValue);
      return;
    }

    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = progress * (2 - progress); // easeOutQuad
      const next = startValue + (targetValue - startValue) * eased;

      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        currentRef.current = targetValue;
        setDisplayValue(targetValue);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetValue, duration]);

  return displayValue;
};
