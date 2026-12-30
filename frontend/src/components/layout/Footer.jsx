import { Link } from 'react-router-dom';
import { Instagram, Facebook, Twitter, Youtube, Mail, Phone, MapPin } from 'lucide-react';
import useStoreConfig from '../../store/useStoreConfig';

const Footer = () => {
  const { settings, categories } = useStoreConfig();
  const social = settings.socialLinks || {};

  return (
    <footer className="bg-ink text-cream/90 mt-20 border-t border-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            {settings.logo?.url ? (
              <img
                src={settings.logo.url}
                alt={settings.storeName}
                className="h-8 w-auto brightness-0 invert"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-cream text-ink flex items-center justify-center font-serif text-base">
                {(settings.storeName || 'K').charAt(0)}
              </span>
            )}
            <span className="font-serif text-xl font-medium text-white">
              {settings.storeName || 'Kanso Studio'}
            </span>
          </div>
          <p className="text-sm text-cream/70 leading-relaxed">
            {settings.tagline ||
              'Thoughtful everyday objects crafted in small batches with natural, enduring materials.'}
          </p>
          <div className="flex items-center gap-3 pt-2">
            {social.instagram && (
              <a
                href={social.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-terracotta flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            {social.facebook && (
              <a
                href={social.facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-terracotta flex items-center justify-center transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
            )}
            {social.twitter && (
              <a
                href={social.twitter}
                target="_blank"
                rel="noreferrer"
                aria-label="Twitter"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-terracotta flex items-center justify-center transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
            )}
            {social.youtube && (
              <a
                href={social.youtube}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-terracotta flex items-center justify-center transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Collections */}
        <div>
          <h4 className="font-sans text-xs font-semibold uppercase tracking-widest text-cream/50 mb-4">
            Collections
          </h4>
          <ul className="space-y-2.5 text-sm text-cream/80">
            <li>
              <Link to="/shop" className="hover:text-white transition-colors">
                All Products
              </Link>
            </li>
            {categories.slice(0, 5).map((c) => (
              <li key={c._id}>
                <Link
                  to={`/shop?category=${c.slug}`}
                  className="hover:text-white transition-colors"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Company & Policies */}
        <div>
          <h4 className="font-sans text-xs font-semibold uppercase tracking-widest text-cream/50 mb-4">
            Help &amp; Policies
          </h4>
          <ul className="space-y-2.5 text-sm text-cream/80">
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-white transition-colors">
                FAQs
              </Link>
            </li>
            <li>
              <Link to="/shipping-policy" className="hover:text-white transition-colors">
                Shipping Policy
              </Link>
            </li>
            <li>
              <Link to="/return-policy" className="hover:text-white transition-colors">
                Returns &amp; Refunds
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-white transition-colors">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h4 className="font-sans text-xs font-semibold uppercase tracking-widest text-cream/50 mb-4">
            Studio &amp; Support
          </h4>
          <ul className="space-y-3 text-sm text-cream/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-terracotta shrink-0" />
              <a href={`mailto:${settings.contactEmail}`} className="hover:text-white">
                {settings.contactEmail}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-terracotta shrink-0" />
              <span>{settings.contactPhone}</span>
            </li>
            {settings.supportHours && (
              <li className="text-xs text-cream/60 pt-1">{settings.supportHours}</li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream/60">
          <p>
            © {new Date().getFullYear()} {settings.storeName || 'Kanso Studio'}. All rights
            reserved.
          </p>
          <p>Secure payments via Razorpay &amp; Cash on Delivery</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
