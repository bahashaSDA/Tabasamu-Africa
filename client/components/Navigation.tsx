import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  Menu,
  X,
  Home,
  Users,
  GraduationCap,
  Heart,
  BookOpen,
  Phone,
  ArrowRight,
  Puzzle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { redirectToPayment, CAMPAIGN_SOURCES } from "@/lib/payment";

interface SubMenuItem {
  label: string;
  href: string;
  isPayment?: boolean;
  paymentType?: "donationUrl" | "generalUrl" | "volunteerUrl";
}

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // Handle scroll to add background when scrolled
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleDropdown = (menu: string) => {
    setActiveDropdown(activeDropdown === menu ? null : menu);
  };

  const menuItems = [
    { label: "Home", href: "/", icon: Home },
    {
      label: "Who We Are",
      href: "/about",
      icon: Users,
      subItems: [
        { label: "About Us", href: "/about" },
        { label: "Meet Our Founder", href: "/meet-our-founder" },
      ],
    },
    {
      label: "What We Do",
      href: "/programs",
      icon: GraduationCap,
    },
    {
      label: "The Human Mosaic",
      href: "/human-mosaic",
      icon: Puzzle,
      subItems: [
        { label: "About The Human Mosaic", href: "/human-mosaic" },
        { label: "Articles", href: "/human-mosaic/articles" },
        { label: "Gallery", href: "/human-mosaic/gallery" },
      ],
    },
    {
      label: "Get Involved",
      href: "/get-involved",
      icon: Heart,
      subItems: [
        {
          label: "Donate Now",
          href: "/get-involved/donate",
          isPayment: true,
          paymentType: "donationUrl",
        },
        { label: "Volunteer", href: "/volunteer" },
      ],
    },
    {
      label: "Media",
      href: "/blog",
      icon: BookOpen,
      subItems: [
        { label: "Blog", href: "/blog" },
        { label: "Gallery", href: "/gallery" },
        { label: "Resources", href: "/resources" },
      ],
    },
    { label: "Contact Us", href: "/contact", icon: Phone },
  ];

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled || isMenuOpen
          ? "bg-white/95 backdrop-blur-md shadow-lg"
          : "bg-transparent",
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center">
              <img
                src="/logo.png"
                alt="Tabasamu Africa"
                className="h-12 sm:h-14 w-auto drop-shadow-sm"
              />
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden lg:flex items-center space-x-2 xl:space-x-4">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <div key={item.label} className="relative group">
                  {item.subItems ? (
                    <>
                      <button
                        className={cn(
                          "flex items-center space-x-1.5 transition-all duration-300 font-medium px-2 py-1.5 rounded-lg group whitespace-nowrap",
                          isScrolled || isMenuOpen
                            ? "text-charity-neutral-800 hover:text-charity-orange-600 hover:bg-charity-orange-50"
                            : "text-white hover:text-charity-orange-200 hover:bg-white/10",
                        )}
                        onClick={() => toggleDropdown(item.label)}
                      >
                        <IconComponent className="h-3.5 w-3.5 group-hover:scale-110 transition-transform duration-200" />
                        <span className="group-hover:translate-x-0.5 transition-transform duration-200 text-sm">
                          {item.label}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-all duration-200",
                            activeDropdown === item.label
                              ? "rotate-180" +
                                  (isScrolled || isMenuOpen
                                    ? " text-charity-orange-600"
                                    : " text-charity-orange-200")
                              : "group-hover:rotate-12",
                          )}
                        />
                      </button>
                      {activeDropdown === item.label && (
                        <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 animate-in slide-in-from-top-2 duration-200">
                          {item.subItems.map((subItem) =>
                            subItem.isPayment ? (
                              <button
                                key={subItem.label}
                                onClick={() => {
                                  redirectToPayment(subItem.paymentType, {
                                    source: CAMPAIGN_SOURCES.navigation,
                                    campaign: subItem.label
                                      .toLowerCase()
                                      .replace(" ", "-"),
                                  });
                                  setActiveDropdown(null);
                                }}
                                className="block w-full text-left px-4 py-3 text-charity-neutral-600 hover:text-charity-orange-600 hover:bg-charity-orange-50 hover:translate-x-1 transition-all duration-200 mx-2 rounded-lg"
                              >
                                {subItem.label}
                              </button>
                            ) : (
                              <Link
                                key={subItem.label}
                                to={subItem.href}
                                className="block px-4 py-3 text-charity-neutral-600 hover:text-charity-orange-600 hover:bg-charity-orange-50 hover:translate-x-1 transition-all duration-200 mx-2 rounded-lg"
                                onClick={() => setActiveDropdown(null)}
                              >
                                {subItem.label}
                              </Link>
                            ),
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <Link
                      to={item.href}
                      className={cn(
                        "flex items-center space-x-1.5 transition-all duration-300 font-medium px-2 py-1.5 rounded-lg group whitespace-nowrap",
                        isScrolled || isMenuOpen
                          ? "text-charity-neutral-800 hover:text-charity-orange-600 hover:bg-charity-orange-50"
                          : "text-white hover:text-charity-orange-200 hover:bg-white/10",
                      )}
                    >
                      <IconComponent className="h-3.5 w-3.5 group-hover:scale-110 transition-transform duration-200" />
                      <span className="group-hover:translate-x-0.5 transition-transform duration-200 text-sm">
                        {item.label}
                      </span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile menu button */}
          <div className="lg:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={cn(
                "p-2 rounded-md transition-colors duration-200",
                isScrolled || isMenuOpen
                  ? "text-charity-neutral-800 hover:text-charity-orange-600 hover:bg-charity-orange-50"
                  : "text-white hover:text-charity-orange-200 hover:bg-white/10",
              )}
            >
              {isMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Sidebar */}
        {isMenuOpen && (
          <>
            {/* Backdrop */}
            <div
              className="lg:hidden fixed inset-0 bg-black/50 z-40 animate-in fade-in duration-300"
              onClick={() => setIsMenuOpen(false)}
            />

            {/* Sidebar */}
            <div className="lg:hidden fixed top-20 left-0 h-[calc(100vh-5rem)] w-64 bg-white shadow-2xl z-50 transform transition-all duration-300 ease-out animate-in slide-in-from-left-full rounded-tr-2xl rounded-br-2xl border-r border-charity-neutral-200">
              {/* Sidebar Header */}
              <div className="flex items-center justify-between p-4 border-b border-charity-neutral-100 bg-charity-orange-50/30">
                <h3 className="font-bold text-charity-neutral-800 text-lg">
                  Menu
                </h3>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="p-2 hover:bg-charity-orange-100 rounded-full transition-colors duration-200"
                >
                  <X className="h-5 w-5 text-charity-neutral-600" />
                </button>
              </div>

              {/* Navigation items */}
              <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
                {menuItems.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <div key={item.label}>
                      {item.subItems ? (
                        <>
                          <button
                            className="flex items-center justify-between w-full text-left text-charity-neutral-700 hover:text-charity-orange-600 transition-all duration-200 font-medium px-3 py-2 rounded-lg hover:bg-charity-orange-50"
                            onClick={() => toggleDropdown(item.label)}
                          >
                            <div className="flex items-center space-x-2">
                              <IconComponent className="h-4 w-4" />
                              <span>{item.label}</span>
                            </div>
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 transition-transform duration-200",
                                activeDropdown === item.label && "rotate-180",
                              )}
                            />
                          </button>
                          {activeDropdown === item.label && (
                            <div className="mt-2 pl-8 space-y-1">
                              {item.subItems.map((subItem) =>
                                subItem.isPayment ? (
                                  <button
                                    key={subItem.label}
                                    onClick={() => {
                                      redirectToPayment(subItem.paymentType, {
                                        source: CAMPAIGN_SOURCES.navigation,
                                        campaign: subItem.label
                                          .toLowerCase()
                                          .replace(" ", "-"),
                                      });
                                      setIsMenuOpen(false);
                                      setActiveDropdown(null);
                                    }}
                                    className="block w-full text-left text-charity-neutral-600 hover:text-charity-orange-600 transition-colors duration-200 px-3 py-2 rounded-lg hover:bg-charity-orange-50"
                                  >
                                    {subItem.label}
                                  </button>
                                ) : (
                                  <Link
                                    key={subItem.label}
                                    to={subItem.href}
                                    className="block text-charity-neutral-600 hover:text-charity-orange-600 transition-colors duration-200 px-3 py-2 rounded-lg hover:bg-charity-orange-50"
                                    onClick={() => {
                                      setIsMenuOpen(false);
                                      setActiveDropdown(null);
                                    }}
                                  >
                                    {subItem.label}
                                  </Link>
                                ),
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <Link
                          to={item.href}
                          className="flex items-center space-x-2 text-charity-neutral-700 hover:text-charity-orange-600 transition-all duration-200 font-medium px-3 py-2 rounded-lg hover:bg-charity-orange-50"
                          onClick={() => setIsMenuOpen(false)}
                        >
                          <IconComponent className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
