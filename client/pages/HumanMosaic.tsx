import { Link } from "react-router-dom";
import { ArrowRight, Eye, Target, Puzzle } from "lucide-react";
import Footer from "@/components/Footer";
import AnimatedSection from "@/components/AnimatedSection";
import HumanMosaicHero from "@/components/HumanMosaicHero";

const themes = [
  "Mental health",
  "Identity",
  "Leadership",
  "Purpose",
  "Wealth",
  "Digital influence",
];

const pillars = [
  {
    icon: Eye,
    title: "Our Vision",
    text: "To build a society where every human story is valued, every voice matters, and everyone has a sense of purpose, dignity and belonging.",
    accent: "bg-[#2d5a1b]",
  },
  {
    icon: Target,
    title: "Our Mission",
    text: "To create inclusive spaces for authentic storytelling, meaningful conversations and collective learning that inspire personal growth, strengthen human connections and drive positive change.",
    accent: "bg-[#c53030]",
  },
  {
    icon: Puzzle,
    title: "Our Philosophy",
    text: "We believe our differences make humanity richer. Like pieces of a mosaic, every individual contributes something unique to the bigger picture.",
    accent: "bg-charity-orange-600",
  },
];

const strip = [5, 11, 13, 14, 21, 26].map(
  (n) => `/human-mosaic/mosaic_${String(n).padStart(2, "0")}.jpg`,
);

const HumanMosaic = () => (
  <>
    <HumanMosaicHero eyebrow="A Tabasamu Africa platform">
      <p className="mt-6 max-w-2xl text-lg md:text-xl text-white/90 leading-relaxed">
        Every story adds to the picture.
      </p>
    </HumanMosaicHero>

    {/* About */}
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
        <AnimatedSection animation="slideRight">
          <h2 className="text-3xl md:text-4xl font-bold text-charity-neutral-800 mb-6">
            About The Human Mosaic
          </h2>
          <div className="space-y-5 text-lg text-charity-neutral-600 leading-relaxed">
            <p>
              The Human Mosaic is a people-centred platform that brings
              individuals from diverse backgrounds together through meaningful
              conversations, authentic storytelling and shared experiences.
              Founded on the belief that every person carries a story and every
              story adds value to the bigger picture of humanity, the platform
              creates spaces to explore mental health, identity, leadership,
              purpose, wealth and digital influence.
            </p>
            <p>
              Beyond conversations and events, The Human Mosaic seeks to build a
              community where people are seen beyond societal labels, their
              voices are valued, and their experiences inspire connection,
              understanding and positive social change.
            </p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2">
            {themes.map((t) => (
              <li
                key={t}
                className="px-4 py-1.5 rounded-full bg-[#2d5a1b]/10 text-[#2d5a1b] text-sm font-semibold"
              >
                {t}
              </li>
            ))}
          </ul>
        </AnimatedSection>
        <AnimatedSection animation="slideLeft">
          <div className="grid grid-cols-2 gap-3">
            <img
              src="/human-mosaic/mosaic_02.jpg"
              alt="Audience listening to a speaker at The Human Mosaic"
              className="col-span-2 w-full h-64 object-cover rounded-2xl shadow-lg"
            />
            <img
              src="/human-mosaic/mosaic_10.jpg"
              alt="A young speaker sharing their story"
              className="w-full h-48 object-cover rounded-2xl shadow-lg"
            />
            <img
              src="/human-mosaic/mosaic_15.jpg"
              alt="Panel conversation at The Human Mosaic"
              className="w-full h-48 object-cover rounded-2xl shadow-lg"
            />
          </div>
        </AnimatedSection>
      </div>
    </section>

    {/* Vision, Mission, Philosophy */}
    <section className="py-20 bg-charity-neutral-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((p, i) => (
            <AnimatedSection key={p.title} animation="slideUp" delay={i * 120}>
              <div className="h-full bg-white rounded-2xl p-8 shadow-sm border border-charity-neutral-100">
                <div
                  className={`w-12 h-12 rounded-xl ${p.accent} text-white flex items-center justify-center mb-5`}
                >
                  <p.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-charity-neutral-800 mb-3">
                  {p.title}
                </h3>
                <p className="text-charity-neutral-600 leading-relaxed">
                  {p.text}
                </p>
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>

    {/* Tagline + photo strip */}
    <section className="bg-gradient-to-br from-[#1a3a0f] via-[#2d5a1b] to-[#6b1111] py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-3xl md:text-5xl font-extrabold text-white italic">
          “Every story adds to the picture.”
        </p>
        <div className="mt-10 grid grid-cols-3 md:grid-cols-6 gap-2">
          {strip.map((src) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className="w-full aspect-square object-cover rounded-xl"
            />
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            to="/human-mosaic/gallery"
            className="inline-flex items-center gap-2 px-7 py-3 bg-white text-charity-neutral-800 rounded-lg font-semibold hover:bg-charity-neutral-100 transition-colors"
          >
            View the gallery <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/human-mosaic/articles"
            className="inline-flex items-center gap-2 px-7 py-3 border-2 border-white text-white rounded-lg font-semibold hover:bg-white/10 transition-colors"
          >
            Read articles
          </Link>
        </div>
      </div>
    </section>

    <Footer />
  </>
);

export default HumanMosaic;
