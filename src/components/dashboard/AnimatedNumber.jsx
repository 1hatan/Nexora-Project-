import React, { useEffect, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

export default function AnimatedNumber({ value = 0, formatter, duration = 0.85, decimals = 0 }) {
  const num = Number(value || 0);
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? num : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(num);
      return undefined;
    }
    const controls = animate(display, num, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest)
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [num, duration, reduced]);

  const rounded = decimals > 0 ? Number(display.toFixed(decimals)) : Math.round(display);
  return <>{formatter ? formatter(rounded) : rounded.toLocaleString('en-IN')}</>;
}
