import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import PhotoGallery from "@/components/PhotoGallery";
import { galleryPhotos } from "@/data/gallery";

const Gallery = () => (
  <>
    {/* Dark bar behind the (transparent) menu so it stays readable */}
    <div className="h-20 bg-charity-neutral-800">
      <Navigation />
    </div>
    <PhotoGallery photos={galleryPhotos} altPrefix="Tabasamu Africa photo" />
    <Footer />
  </>
);

export default Gallery;
