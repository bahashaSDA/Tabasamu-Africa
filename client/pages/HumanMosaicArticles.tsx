import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, ChevronDown, PenLine, User } from "lucide-react";
import Footer from "@/components/Footer";
import HumanMosaicHero from "@/components/HumanMosaicHero";
import { humanMosaicArticles } from "@/data/human-mosaic-articles";
import { cn } from "@/lib/utils";

const HumanMosaicArticles = () => {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      <HumanMosaicHero
        eyebrow="Articles"
        image="/human-mosaic/mosaic_03.jpg"
      >
        <p className="mt-6 max-w-2xl text-lg text-white/90 leading-relaxed">
          Stories, reflections and conversations from The Human Mosaic
          community.
        </p>
      </HumanMosaicHero>

      <section className="py-16 bg-white min-h-[40vh]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {humanMosaicArticles.length === 0 ? (
            <div className="text-center py-16 px-6 rounded-2xl bg-charity-neutral-50 border border-charity-neutral-100">
              <div className="mx-auto w-14 h-14 rounded-full bg-[#2d5a1b]/10 text-[#2d5a1b] flex items-center justify-center mb-5">
                <PenLine className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-charity-neutral-800 mb-3">
                Articles are coming soon
              </h2>
              <p className="text-charity-neutral-600 max-w-lg mx-auto mb-8">
                We are putting together stories and reflections from our
                conversations. In the meantime, see moments from our events.
              </p>
              <Link
                to="/human-mosaic/gallery"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#2d5a1b] hover:bg-[#1a3a0f] text-white rounded-lg font-semibold transition-colors"
              >
                View the gallery <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              {humanMosaicArticles.map((a) => {
                const isOpen = open === a.slug;
                return (
                  <article
                    key={a.slug}
                    id={a.slug}
                    className="rounded-2xl border border-charity-neutral-100 shadow-sm overflow-hidden"
                  >
                    {a.image && (
                      <img
                        src={a.image}
                        alt=""
                        loading="lazy"
                        className="w-full h-64 object-cover"
                      />
                    )}
                    <div className="p-6 md:p-8">
                      <div className="flex flex-wrap gap-4 text-sm text-charity-neutral-500 mb-3">
                        <span className="flex items-center gap-1.5">
                          <User className="h-4 w-4" /> {a.author}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" /> {a.date}
                        </span>
                      </div>
                      <h2 className="text-2xl font-bold text-charity-neutral-800 mb-3">
                        {a.title}
                      </h2>
                      {isOpen ? (
                        <div className="space-y-4 text-charity-neutral-700 leading-relaxed">
                          {a.content.map((para, i) => (
                            <p key={i}>{para}</p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-charity-neutral-600 leading-relaxed">
                          {a.excerpt}
                        </p>
                      )}
                      <button
                        onClick={() => setOpen(isOpen ? null : a.slug)}
                        className="mt-5 inline-flex items-center gap-1.5 font-semibold text-[#c53030] hover:text-[#9b2c2c]"
                      >
                        {isOpen ? "Show less" : "Read article"}
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform",
                            isOpen && "rotate-180",
                          )}
                        />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
};

export default HumanMosaicArticles;
