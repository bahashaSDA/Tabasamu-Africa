/*
 * Articles shown on The Human Mosaic → Articles page.
 *
 * To add an article, add an entry at the TOP of the list (newest first):
 *
 *   {
 *     slug: "every-story-matters",               // short id, no spaces
 *     title: "Every Story Matters",
 *     author: "Jane Doe",
 *     date: "December 6, 2026",
 *     image: "/human-mosaic/mosaic_02.jpg",      // optional
 *     excerpt: "One or two sentences shown on the card.",
 *     content: [
 *       "First paragraph.",
 *       "Second paragraph.",
 *     ],
 *   },
 */

export interface HumanMosaicArticle {
  slug: string;
  title: string;
  author: string;
  date: string;
  image?: string;
  excerpt: string;
  content: string[];
}

export const humanMosaicArticles: HumanMosaicArticle[] = [];
