import {
  CSSProperties,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Modern 3D feature cards.
 *
 * <EmergeGrid> watches when its cards scroll into view, then each card
 * "breaks through the ground": a glowing crack opens, the card rises out of
 * it and tips upright, one after another. Styles live in global.css
 * (search for "Emerge cards").
 *
 * <FeatureCard> tilts towards the cursor with a moving light glare, and its
 * icon, title and text float at different depths. Tilt is only on devices
 * with a mouse; motion is skipped for "reduce motion" users and slow phones.
 */

/** Brand accents (RGB) taken from the Tabasamu Africa logo, plus orange. */
const ACCENTS = {
  red: "212 42 48",
  olive: "126 124 62",
  orange: "234 108 28",
  green: "45 90 27",
} as const;
export type Accent = keyof typeof ACCENTS;

const canAnimate = () =>
  typeof window !== "undefined" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !document.documentElement.classList.contains("fx-lite");

export const EmergeGrid = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!canAnimate()) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("emerge-grid", inView && "is-in", className)}
    >
      {children}
    </div>
  );
};

export const FeatureCard = ({
  icon: Icon,
  title,
  description,
  accent = "orange",
  index = 0,
  number,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  accent?: Accent;
  /** Position in the grid: sets the stagger of the entrance. */
  index?: number;
  /** Big faded number in the corner, e.g. "01". Defaults to index + 1. */
  number?: string;
  /** Optional actions (buttons / links) shown at the bottom. */
  children?: ReactNode;
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [tilt, setTilt] = useState(false);

  useEffect(() => {
    setTilt(
      canAnimate() && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
    );
  }, []);

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!tilt) return;
      const el = cardRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        el.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
        el.style.setProperty("--rx", `${(0.5 - y) * 12}deg`);
        el.style.setProperty("--mx", `${x * 100}%`);
        el.style.setProperty("--my", `${y * 100}%`);
      });
    },
    [tilt],
  );

  const onLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }, []);

  return (
    <div
      className="emerge-slot h-full"
      style={
        {
          "--i": index,
          "--accent": ACCENTS[accent],
        } as CSSProperties
      }
    >
      <div className="emerge-rise h-full">
        <div
          ref={cardRef}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          className="feature-card group h-full"
        >
          <div className="feature-card__inner h-full flex flex-col">
            {/* decorations, clipped to the card's rounded corners */}
            <span aria-hidden className="feature-card__deco">
              <span className="feature-card__glow" />
              <span className="feature-card__number">
                {number ?? String(index + 1).padStart(2, "0")}
              </span>
              <span className="feature-card__bar" />
              <span className="feature-card__glare" />
            </span>

            <div className="feature-card__icon">
              <Icon className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <h3 className="feature-card__title text-xl font-bold text-charity-neutral-800 mb-3">
              {title}
            </h3>
            <p className="feature-card__text text-charity-neutral-600 leading-relaxed">
              {description}
            </p>
            {children && (
              <div className="feature-card__actions mt-auto pt-6">{children}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Button style for card actions, in the card's accent colour. */
export const cardActionClass =
  "inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-all duration-300 bg-[rgb(var(--accent))] hover:shadow-[0_10px_24px_-8px_rgb(var(--accent)/0.8)] hover:-translate-y-0.5";
