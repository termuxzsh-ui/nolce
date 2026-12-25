import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <span className="site-footer-brand">{siteConfig.appName}</span>
        <nav className="site-footer-links" aria-label="Legal and support">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href={`mailto:${siteConfig.supportEmail}`}>Support</a>
        </nav>
      </div>
      <p className="etsy-trademark-notice">
        This application uses the Etsy API but is not endorsed or certified by Etsy, Inc.
        Direct Etsy API publishing is not enabled in this build.
      </p>
    </footer>
  );
}
