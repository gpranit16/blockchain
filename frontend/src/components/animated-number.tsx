import { animate, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  formatter?: (value: number) => string;
}

export function AnimatedNumber({ value, formatter = (v) => Math.round(v).toString() }: Readonly<AnimatedNumberProps>) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (latest) => formatter(latest));
  const [display, setDisplay] = useState<string>(formatter(0));

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: 0.8,
      ease: "easeOut",
    });

    return () => controls.stop();
  }, [motionValue, value]);

  useEffect(() => {
    const unsubscribe = rounded.on("change", (latest) => {
      setDisplay(latest);
    });

    return () => unsubscribe();
  }, [rounded]);

  return <span>{display}</span>;
}
