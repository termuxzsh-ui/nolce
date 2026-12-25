import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import BrandLockup from "./brand-lockup";
import { siteConfig } from "@/lib/site-config";

export default function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="legal-page">
      <header className="legal-header">
        <Link href="/" aria-label="Nolce home">
          <BrandLockup />
        </Link>
        <Link className="legal-back-link" href="/">
          <ArrowLeft size={14} /> Home
        </Link>
      </header>
      <article className="legal-content">
        <span className="eyebrow">NOLCE · POLICY</span>
        <h1>{title}</h1>
        <p className="legal-updated">Last updated: {siteConfig.lastUpdatedDate}</p>
        {children}
        <p className="legal-contact">
          Questions? Contact{" "}
          <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>.
          Replace the default support address in deployment settings before launch.
        </p>
      </article>
    </main>
  );
}
