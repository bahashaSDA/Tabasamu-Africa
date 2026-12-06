/*
 * Photo lists for the galleries.
 *
 * NEWEST PHOTOS GO FIRST. To add a new batch of photos:
 *   1. Put the files in a new folder, e.g. public/gallery/2027-03/
 *      named photo_01.jpg, photo_02.jpg, ...
 *   2. Add a line for that folder at the TOP of `galleryPhotos` below.
 * Older photos stay in the gallery, they just move further down.
 */

const numbered = (folder: string, prefix: string, count: number, digits = 2) =>
  Array.from(
    { length: count },
    (_, i) => `${folder}/${prefix}${String(i + 1).padStart(digits, "0")}.jpg`,
  );

/** Main gallery (Media → Gallery). */
export const galleryPhotos: string[] = [
  // December 2026
  ...numbered("/gallery/2026-12", "photo_", 26),
  // Earlier photos
  ...numbered("/gallery", "photo_", 50, 3),
];

/** The Human Mosaic → Gallery. */
export const humanMosaicPhotos: string[] = numbered(
  "/human-mosaic",
  "mosaic_",
  26,
);
