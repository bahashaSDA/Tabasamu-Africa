import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import About from "./pages/About";
import Programs from "./pages/Programs";
import SchoolVolunteering from "./pages/SchoolVolunteering";
import HospitalInternships from "./pages/HospitalInternships";
import GetInvolved from "./pages/GetInvolved";
import Donate from "./pages/Donate";
import Volunteer from "./pages/Volunteer";
import MeetOurFounder from "./pages/MeetOurFounder";
import Blog from "./pages/Blog";
import Gallery from "./pages/Gallery";
import Resources from "./pages/Resources";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import Admin from "./pages/Admin";
import ScrollToTop from "./components/ScrollToTop";
import { detectLowEndDevice } from "./lib/fx";
import { startSiteContent } from "./lib/site-content";
import SiteEditor from "./components/SiteEditor";
import EditedLinks from "./components/EditedLinks";

detectLowEndDevice();
// Apply the admin's website edits (text, images, links) to every page.
startSiteContent();
import HumanMosaic from "./pages/HumanMosaic";
import HumanMosaicArticles from "./pages/HumanMosaicArticles";
import HumanMosaicGallery from "./pages/HumanMosaicGallery";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <SiteEditor />
        <EditedLinks />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/meet-our-founder" element={<MeetOurFounder />} />
          <Route path="/programs" element={<Programs />} />
          <Route
            path="/programs/school-volunteering"
            element={<SchoolVolunteering />}
          />
          <Route
            path="/programs/hospital-internships"
            element={<HospitalInternships />}
          />
          <Route path="/programs/*" element={<Programs />} />
          <Route path="/get-involved" element={<GetInvolved />} />
          <Route path="/get-involved/donate" element={<Donate />} />
          <Route path="/get-involved/volunteer" element={<Volunteer />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/volunteer" element={<Volunteer />} />
          <Route path="/get-involved/*" element={<GetInvolved />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/human-mosaic" element={<HumanMosaic />} />
          <Route
            path="/human-mosaic/articles"
            element={<HumanMosaicArticles />}
          />
          <Route
            path="/human-mosaic/gallery"
            element={<HumanMosaicGallery />}
          />
          <Route path="/samu" element={<Admin />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
