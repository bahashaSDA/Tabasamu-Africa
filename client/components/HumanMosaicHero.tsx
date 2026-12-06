import { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { cn } from "@/lib/utils";

/** The Human Mosaic wordmark, in the style of the event poster. */
export const HumanMosaicWordmark = ({ className }: { className?: string }) => (
  <span className={cn("font-extrabold leading-none", className)}>
    <span className="text-[#e53e3e] italic">The </span>
    <span className="text-white">HUMAN</span>
    <br />
    <span className="text-[#e53e3e] italic">Mo</span>
    <span className="text-white">SAIC</span>
  </span>
);

const tabs = [
  { label: "About", to: "/human-mosaic" },
  { label: "Articles", to: "/human-mosaic/articles" },
  { label: "Gallery", to: "/human-mosaic/gallery" },
];

/** Shared header for the three Human Mosaic pages, with a tab bar between them. */
const HumanMosaicHero = ({
  eyebrow,
  children,
  image = "/human-mosaic/mosaic_06.jpg",
}: {
  eyebrow: string;
  children?: ReactNode;
  image?: string;
}) => (
  <section className="relative overflow-hidden min-h-[60vh] flex flex-col">
    <img
      src={image}
      alt=""
      className="absolute inset-0 w-full h-full object-cover object-[center_30%]"
    />
    <div className="absolute inset-0 bg-gradient-to-br from-[#1a3a0f]/90 via-[#2d5a1b]/80 to-[#6b1111]/85" />
    <Navigation />
    <div className="relative z-10 flex-1 flex items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 w-full">
      <div>
        <p className="text-white/70 text-xs sm:text-sm font-semibold tracking-[0.3em] uppercase mb-4">
          {eyebrow}
        </p>
        <h1>
          <HumanMosaicWordmark className="text-5xl sm:text-6xl md:text-8xl" />
        </h1>
        {children}
      </div>
    </div>
    <nav
      aria-label="The Human Mosaic"
      className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8"
    >
      <div className="flex gap-1">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end
            className={({ isActive }) =>
              cn(
                "px-5 py-3 rounded-t-xl text-sm font-semibold transition-colors",
                isActive
                  ? "bg-white text-charity-neutral-800"
                  : "text-white/80 hover:text-white hover:bg-white/10",
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>
    </nav>
  </section>
);

export default HumanMosaicHero;
