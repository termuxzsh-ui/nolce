import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Clipboard, FileSpreadsheet, ShieldCheck } from "lucide-react";
import BrandLockup from "./components/brand-lockup";

const workflow = [
  {
    number: "01",
    icon: FileSpreadsheet,
    title: "Bring your catalog",
    detail: "Start with your product CSV and optional local images.",
  },
  {
    number: "02",
    icon: Check,
    title: "Map & validate",
    detail: "Match columns, fix issues, and preview the destination-specific checks.",
  },
  {
    number: "03",
    icon: Clipboard,
    title: "Export or fast-copy",
    detail: "Download a Shopify or WooCommerce CSV, or copy Etsy listings by hand.",
  },
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link className="brand" href="/" aria-label="Nolce home">
          <BrandLockup />
        </Link>
        <span className="nav-note"><ShieldCheck size={15} /> Local-first listing studio</span>
      </nav>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> MADE FOR YOUR NEXT MARKET DAY</div>
          <h1>More making.<br /><span>Less listing.</span></h1>
          <p className="hero-lede">
            Prepare a product catalog once, catch destination-specific issues,
            then export Shopify or WooCommerce CSVs or fast-copy listings into Etsy.
          </p>
          <Link className="button button-primary hero-cta" href="/uploader">
            Open your workspace <ArrowRight size={17} />
          </Link>
          <div className="hero-footnote"><ShieldCheck size={15} /> Your staged catalog stays in your browser.</div>
        </div>
        <div className="hero-visual" aria-label="Nolce neon product-listing logo">
          <div className="logo-orbit logo-orbit-one" />
          <div className="logo-orbit logo-orbit-two" />
          <div className="hero-logo-frame">
            <Image
              src="/logo.png"
              alt="Nolce neon listing studio logo"
              width={768}
              height={768}
              priority
              className="hero-logo-image"
            />
          </div>
          <div className="floating-label label-top"><span className="mini-check"><Check size={12} /></span> 10 listings ready</div>
          <div className="floating-label label-bottom"><span className="sparkle">✳</span> Drafts first. Your call.</div>
        </div>
      </section>
      <section className="workflow-section">
        <div className="section-heading">
          <span className="eyebrow">A SMALLER, CALMER WORKFLOW</span>
          <h2>From spreadsheet to shop, together.</h2>
        </div>
        <div className="workflow-grid">
          {workflow.map(({ number, icon: Icon, title, detail }) => (
            <article className="workflow-card" key={number}>
              <div className="workflow-card-top"><span>{number}</span><Icon size={20} /></div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="landing-footer">
        <Link className="brand brand-small" href="/" aria-label="Nolce home"><BrandLockup small /></Link>
        <span>Bulk listing, with a little more signal.</span>
        <Link href="/uploader" className="footer-link">Get started <ArrowRight size={14} /></Link>
      </footer>
    </main>
  );
}
