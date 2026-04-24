import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingCart, User, Menu, X, Search, LogOut, LayoutDashboard, Store, MapPin, Heart, Package, Flame, MessageSquare, Globe, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";
import NavbarVisitorCounter from "./NavbarVisitorCounter";

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { totalItems } = useCart();
  const { user, profile, signOut, isSeller, isAdmin, isDriver, isStaff, isSupplier, isSupervisor, isServiceProvider } = useAuth();
  const { lang, setLang, t, dir } = useLanguage();

  const navLinks = [
    { to: "/", label: t.nav.home },
    { to: "/categories", label: t.nav.categories },
    { to: "/deals", label: t.nav.deals, icon: Flame, highlight: true },
    { to: "/stores", label: t.nav.stores },
    { to: "/services", label: t.nav.services },
    { to: "/business-types", label: t.nav.businessTypes },
    { to: "/catalog", label: t.nav.allProducts },
    { to: "/tracking", label: t.nav.trackOrder, icon: Package },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
      setMobileOpen(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const toggleLang = () => setLang(lang === "ar" ? "fr" : "ar");

  return (
    <header className="sticky top-0 z-50">
      {/* Top announcement bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="container flex h-8 items-center justify-center gap-2 text-xs font-medium">
          <Flame className="h-3 w-3" />
          <span>{t.nav.sellOnSouk} — {lang === "ar" ? "شحن مجاني للطلبات فوق 200 د.م" : "Livraison gratuite à partir de 200 DH"}</span>
          <Flame className="h-3 w-3" />
        </div>
      </div>

      {/* Main Bar */}
      <div className="bg-card border-b border-border shadow-card">
        <div className="container flex h-14 md:h-16 items-center gap-3 md:gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="h-9 w-9 md:h-10 md:w-10 rounded-xl gradient-accent flex items-center justify-center text-accent-foreground font-bold text-lg">S</div>
            <div className="hidden sm:block">
              <span className="text-lg md:text-xl font-bold text-foreground leading-none">Souk-HN</span>
              <p className="text-[9px] text-muted-foreground leading-none mt-0.5">Fast · Reliable · Local</p>
            </div>
          </Link>

          {/* Delivery Location - Desktop */}
          <button className="hidden lg:flex items-center gap-1.5 text-xs shrink-0 hover:bg-secondary rounded-lg px-2 py-1.5 transition-colors">
            <MapPin className="h-4 w-4 text-accent" />
            <div className="text-start">
              <p className="text-[10px] text-muted-foreground leading-none">{t.nav.deliverTo}</p>
              <p className="font-semibold text-foreground text-xs leading-none mt-0.5">{t.nav.morocco}</p>
            </div>
          </button>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl hidden md:flex">
            <div className="relative w-full flex">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="h-10 rounded-e-none border-e-0 bg-secondary/50 text-foreground placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-primary border-border"
                dir={dir}
              />
              <Button type="submit" className="gradient-accent text-accent-foreground rounded-s-none px-5 h-10 font-semibold hover:opacity-90">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-0.5 md:gap-1 shrink-0">
            <button onClick={toggleLang} className="hidden md:flex flex-col items-center justify-center hover:bg-secondary rounded-lg px-2 py-1 transition-colors" title={lang === "ar" ? "Français" : "العربية"}>
              <Globe className="h-5 w-5 text-foreground" />
              <span className="text-[9px] text-muted-foreground font-semibold">{lang === "ar" ? "FR" : "AR"}</span>
            </button>

            {user && (
              <Link to="/messages" className="hidden md:flex flex-col items-center justify-center hover:bg-secondary rounded-lg px-2 py-1 transition-colors">
                <MessageSquare className="h-5 w-5 text-foreground" />
                <span className="text-[9px] text-muted-foreground">{t.nav.messages}</span>
              </Link>
            )}

            <Link to="/wishlist" className="hidden md:flex flex-col items-center justify-center hover:bg-secondary rounded-lg px-2 py-1 transition-colors">
              <Heart className="h-5 w-5 text-foreground" />
              <span className="text-[9px] text-muted-foreground">{t.nav.wishlist}</span>
            </Link>

            <NavbarVisitorCounter />

            <Link to="/cart" className="relative flex flex-col items-center justify-center hover:bg-secondary rounded-lg px-2 py-1 transition-colors">
              <div className="relative">
                <ShoppingCart className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-2 h-5 w-5 rounded-full gradient-accent text-[10px] font-bold text-accent-foreground flex items-center justify-center shadow-sm">
                    {totalItems}
                  </span>
                )}
              </div>
              <span className="text-[9px] text-muted-foreground hidden md:block">{t.nav.cart}</span>
            </Link>

            {user ? (
              <div className="hidden md:flex items-center gap-0.5">
                <Link to="/dashboard" className="flex flex-col items-center justify-center hover:bg-secondary rounded-lg px-2 py-1 transition-colors">
                  <User className="h-5 w-5 text-foreground" />
                  <span className="text-[9px] text-muted-foreground truncate max-w-[60px]">{profile?.full_name || t.nav.myAccount}</span>
                </Link>
                {isSeller && <Link to="/seller/dashboard"><Button variant="ghost" size="icon" title={t.nav.sellerPanel} className="h-8 w-8"><Store className="h-4 w-4" /></Button></Link>}
                {isStaff && <Link to="/staff"><Button variant="ghost" size="icon" title={t.nav.staffPanel} className="h-8 w-8"><LayoutDashboard className="h-4 w-4" /></Button></Link>}
                {isSupplier && <Link to="/supplier"><Button variant="ghost" size="icon" title={t.nav.supplierPanel} className="h-8 w-8"><Package className="h-4 w-4" /></Button></Link>}
                {isServiceProvider && <Link to="/service-provider/dashboard"><Button variant="ghost" size="icon" title={t.nav.serviceProviderPanel} className="h-8 w-8"><Store className="h-4 w-4" /></Button></Link>}
                {isSupervisor && <Link to="/supervisor"><Button variant="ghost" size="icon" title={t.nav.supervisorPanel} className="h-8 w-8"><LayoutDashboard className="h-4 w-4" /></Button></Link>}
                {isAdmin && <Link to="/admin"><Button variant="ghost" size="icon" title={t.nav.adminPanel} className="h-8 w-8"><LayoutDashboard className="h-4 w-4" /></Button></Link>}
                <Button variant="ghost" size="icon" onClick={handleLogout} title={t.nav.logout} className="h-8 w-8"><LogOut className="h-4 w-4" /></Button>
              </div>
            ) : (
              <Link to="/login" className="hidden md:flex flex-col items-center justify-center hover:bg-secondary rounded-lg px-2 py-1 transition-colors">
                <User className="h-5 w-5 text-foreground" />
                <span className="text-[9px] text-muted-foreground">{t.nav.login}</span>
              </Link>
            )}

            <Button variant="ghost" size="icon" className="md:hidden text-foreground h-9 w-9" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation Bar - Desktop */}
      <div className="bg-card border-b border-border hidden md:block">
        <div className="container">
          <nav className="flex items-center gap-0 h-10 overflow-x-auto" dir={dir}>
            {navLinks.map((link) => (
              <Link key={link.label} to={link.to}>
                <button className={`h-10 px-3 text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1 border-b-2 ${
                  isActive(link.to)
                    ? "border-accent text-accent"
                    : link.highlight
                    ? "border-transparent text-destructive hover:text-destructive/80"
                    : "border-transparent text-foreground/70 hover:text-foreground hover:border-primary/40"
                }`}>
                  {link.icon && <link.icon className="h-3.5 w-3.5" />}
                  {link.label}
                </button>
              </Link>
            ))}
            {user && (
              <Link to="/dashboard">
                <button className={`h-10 px-3 text-xs font-semibold whitespace-nowrap border-b-2 ${isActive("/dashboard") ? "border-accent text-accent" : "border-transparent text-foreground/70 hover:text-foreground"}`}>
                  {t.nav.myOrders}
                </button>
              </Link>
            )}
            <Link to="/seller/register">
              <button className="h-10 px-3 text-xs font-bold text-accent whitespace-nowrap border-b-2 border-transparent hover:border-accent/40">
                {t.nav.sellOnSouk}
              </button>
            </Link>
          </nav>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-b border-border bg-card p-4 md:hidden animate-fade-in" dir={dir}>
          <form onSubmit={handleSearch} className="flex mb-4">
            <div className="relative flex-1">
              <Search className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t.nav.searchShort}
                className={`${dir === "rtl" ? "pr-10 rounded-l-none border-l-0" : "pl-10 rounded-r-none border-r-0"} bg-secondary/50`} />
            </div>
            <Button type="submit" className={`gradient-accent text-accent-foreground ${dir === "rtl" ? "rounded-r-none" : "rounded-l-none"} px-4`}>
              <Search className="h-4 w-4" />
            </Button>
          </form>
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link key={link.label} to={link.to} onClick={() => setMobileOpen(false)}>
                <Button variant={isActive(link.to) ? "secondary" : "ghost"}
                  className={`w-full justify-start text-sm ${isActive(link.to) ? "bg-primary/10 text-primary font-semibold" : "text-foreground/80 hover:text-primary"}`}>
                  {link.icon && <link.icon className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />}
                  {link.label}
                </Button>
              </Link>
            ))}
            <Button variant="ghost" className="w-full justify-start text-sm" onClick={() => { toggleLang(); setMobileOpen(false); }}>
              <Globe className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />
              {lang === "ar" ? "Français" : "العربية"}
            </Button>
            <Link to="/wishlist" onClick={() => setMobileOpen(false)}>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Heart className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />{t.nav.wishlist}
              </Button>
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <User className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />{t.nav.myAccount}
                  </Button>
                </Link>
                {isSeller && <Link to="/seller/dashboard" onClick={() => setMobileOpen(false)}><Button variant="ghost" className="w-full justify-start text-sm"><Store className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />{t.nav.sellerPanel}</Button></Link>}
                <Button variant="ghost" className="w-full justify-start text-sm text-destructive" onClick={() => { handleLogout(); setMobileOpen(false); }}>
                  <LogOut className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />{t.nav.logout}
                </Button>
              </>
            ) : (
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button className="w-full gradient-accent text-accent-foreground font-semibold mt-2">
                  <User className={`${dir === "rtl" ? "ml-2" : "mr-2"} h-4 w-4`} />{t.nav.loginFull}
                </Button>
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
