import Footer from "@/components/Footer";
import HumanMosaicHero from "@/components/HumanMosaicHero";
import PhotoGallery from "@/components/PhotoGallery";
import { humanMosaicPhotos } from "@/data/gallery";

const HumanMosaicGallery = () => (
  <>
    <HumanMosaicHero eyebrow="Gallery" image="/human-mosaic/mosaic_04.jpg">
      <p className="mt-6 max-w-2xl text-lg text-white/90 leading-relaxed">
        Faces, stories and smiles from The Human Mosaic.
      </p>
    </HumanMosaicHero>
    <PhotoGallery photos={humanMosaicPhotos} altPrefix="The Human Mosaic photo" />
    <Footer />
  </>
);

export default HumanMosaicGallery;
