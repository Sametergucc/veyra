"use client";
import {
  motion, animate,
  useReducedMotion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { useRef } from "react";
export function Swipe({
  children,
  deck = false,
  label = "Discovery card",
  left,
  right,
}: {
  deck?: boolean;
  label?: string;
  children: React.ReactNode;
  left: () => void;
  right: () => void;
}) {
  const reduce = useReducedMotion(),
    x = useMotionValue(0),
    rotate = useTransform(x, [-180, 0, 180], [-6, 0, 6]);
  const tint = useTransform(x, [-90, 0, 90], ["#ff2981", "#ab65ff", "#00dccd"]);
  const printShift = useTransform(x, [-160, 0, 160], ["12px", "0px", "-12px"]);
  const busy = useRef(false);
  const previewOpacity = useTransform(x, [8, 60], [0, 1]);
  const skipOpacity = useTransform(x, [-60, -8], [1, 0]);
  async function choose(direction: number) {
    if (busy.current) return;
    busy.current = true;
    try {
      if (deck && !reduce) await animate(x, direction * 500, { duration: 0.17, ease: "easeIn" });
      if (direction < 0) left(); else right();
      x.jump(0);
    } finally { busy.current = false; }
  }
  return (
    <motion.article
      tabIndex={0}
      aria-label={label}
      className={"panel discovery-card" + (deck ? " swipe-deck-card" : "")}
      style={{ ...(deck ? { "--tint": tint, "--print-shift": reduce ? "0px" : printShift } : {}), x, rotate: reduce ? 0 : rotate, touchAction: "pan-y" }}
      initial={deck && !reduce ? { opacity: 0, scale: 0.965, y: 9 } : false}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      drag="x"
      dragMomentum={false}
      dragConstraints={deck ? undefined : { left: 0, right: 0 }}
      dragElastic={0.65}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.14 }}
      onDragEnd={(_, i) => {
        if (Math.abs(i.offset.x) >= 60) void choose(Math.sign(i.offset.x));
        else if (deck) animate(x, 0, { duration: reduce ? 0 : 0.16 });
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          void choose(-1);
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          void choose(1);
        }
      }}
    >
      {deck && <div className="swipe-signals" aria-hidden="true"><motion.b style={{opacity:skipOpacity}}>← Skip</motion.b><motion.b style={{opacity:previewOpacity}}>Inspect →</motion.b></div>}
      {children}
      {deck && <div className="swipe-choices"><button onClick={() => void choose(-1)}>← Skip</button><button onClick={() => void choose(1)}>Inspect →</button></div>}
    </motion.article>
  );
}



