import { useEffect } from "react";
import type { PointerEvent } from "react";
import { motion, useSpring } from "framer-motion";
import type { HTMLMotionProps } from "framer-motion";
import { useSiteMotion } from "./astro/MotionPreference";

function usePhysics() {
  const enabled = useSiteMotion();
  const x = useSpring(0, { stiffness: 260, damping: 16, mass: .55 });
  const y = useSpring(0, { stiffness: 260, damping: 16, mass: .55 });
  const reset = () => { x.set(0); y.set(0); };
  useEffect(() => { if (!enabled) { x.jump(0); y.jump(0); } }, [enabled, x, y]);
  return {
    style: { x, y },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!enabled || event.pointerType !== "mouse") return;
      const rect = event.currentTarget.getBoundingClientRect();
      x.set(Math.max(-9, Math.min(9, (event.clientX - rect.left - rect.width / 2) * .16)));
      y.set(Math.max(-7, Math.min(7, (event.clientY - rect.top - rect.height / 2) * .2)));
    },
    onPointerLeave: reset,
    onPointerCancel: reset,
    onBlur: reset,
    whileTap: enabled ? { scale: .94 } : undefined,
    transition: { type: "spring" as const, stiffness: 360, damping: 19 },
  };
}

export function PhysicsLink(props: HTMLMotionProps<"a">) {
  const physics = usePhysics();
  return <motion.a {...physics} {...props} style={{ ...physics.style, ...props.style }} />;
}

export function PhysicsButton(props: HTMLMotionProps<"button">) {
  const physics = usePhysics();
  return <motion.button type="button" {...physics} {...props} style={{ ...physics.style, ...props.style }} />;
}
