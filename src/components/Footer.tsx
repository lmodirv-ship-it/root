import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Facebook, Twitter, Instagram, Eye, ArrowRight } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";
import { useVisitorCount } from "@/hooks/useVisitorCounter";
import { useLanguage } from "@/i18n/LanguageContext";

const Footer = () => {
  const visitorCount = useVisitorCount();
  const { t, dir } = useLanguage();

  return (
    <footer className="border-t border-border bg-card" dir={dir}>
      <div className="container py-10">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl gradient-accent flex items-center justify-center text-accent-foreground font-bold text-lg">S</div>
              <div>
                <span className="text-xl font-bold text-foreground">Souk-HN</span>
                <p className="text-[10px] text-muted-foreground">Fast · Reliable · Local</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">{t.footer.description}</p>
            <div className="flex gap-2">
              {[
                { Icon: Facebook, url: siteConfig.social.facebook, label: "Facebook" },
                { Icon: Twitter, url: siteConfig.social.twitter, label: "Twitter" },
                { Icon: Instagram, url: siteConfig.social.instagram, label: "Instagram" },
              ].map(({ Icon, url, label }) => (
                <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="h-9 w-9 rounded-lg bg-secondary flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-colors">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">{t.footer.shop}</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/catalog" className="hover:text-primary transition-colors">{t.footer.allProducts}</Link>
              <Link to="/categories" className="hover:text-primary transition-colors">{t.footer.categories}</Link>
              <Link to="/deals" className="hover:text-primary transition-colors">{t.footer.deals}</Link>
              <Link to="/stores" className="hover:text-primary transition-colors">{t.footer.stores}</Link>
              <Link to="/services" className="hover:text-primary transition-colors">{t.footer.services}</Link>
              <Link to="/business-types" className="hover:text-primary transition-colors">{t.footer.businessTypes}</Link>
            </nav>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">{t.footer.myAccount}</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/login" className="hover:text-primary transition-colors">{t.footer.login}</Link>
              <Link to="/register" className="hover:text-primary transition-colors">{t.footer.register}</Link>
              <Link to="/tracking" className="hover:text-primary transition-colors">{t.footer.trackOrder}</Link>
              <Link to="/seller/register" className="hover:text-primary transition-colors">{t.footer.sellOnSouk}</Link>
              <Link to="/service-provider/register" className="hover:text-primary transition-colors">{t.footer.registerServiceProvider}</Link>
              <Link to="/driver/register" className="hover:text-primary transition-colors">{t.footer.registerDriver}</Link>
            </nav>
            <h4 className="mb-3 mt-5 text-sm font-bold text-foreground">{t.footer.adminPortals}</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link to="/super-admin-login" className="hover:text-accent transition-colors">{t.footer.superAdminLogin}</Link>
              <Link to="/admin-login" className="hover:text-primary transition-colors">{t.footer.adminLogin}</Link>
              <Link to="/supervisor-login" className="hover:text-primary transition-colors">{t.footer.supervisorLogin}</Link>
              <Link to="/staff-login" className="hover:text-primary transition-colors">{t.footer.staffLogin}</Link>
              <Link to="/distributor-login" className="hover:text-primary transition-colors">{t.footer.distributorLogin}</Link>
              <Link to="/warehouse-login" className="hover:text-primary transition-colors">{t.footer.warehouseLogin}</Link>
              <Link to="/service-provider-login" className="hover:text-primary transition-colors">{t.footer.serviceProviderLogin}</Link>
              <Link to="/driver/login" className="hover:text-primary transition-colors">{t.footer.driverLogin}</Link>
            </nav>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">{t.footer.contactUs}</h4>
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              <a href={`mailto:${siteConfig.contact.email}`} className="flex items-center gap-2 hover:text-primary transition-colors">
                <Mail className="h-4 w-4" /> {siteConfig.contact.email}
              </a>
              <a href={`tel:${siteConfig.contact.phone}`} className="flex items-center gap-2 hover:text-primary transition-colors" dir="ltr">
                <Phone className="h-4 w-4" /> {siteConfig.contact.phone}
              </a>
              <span className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {siteConfig.contact.location}</span>
            </div>
          </div>
        </div>
        <div className="mt-8 border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>{t.footer.copyright}</span>
          {visitorCount !== null && (
            <div className="flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5" />
              <span>{t.footer.visitors}: <strong className="text-foreground">{visitorCount.toLocaleString(t.locale)}</strong></span>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
