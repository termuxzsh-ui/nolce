import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Clipboard, FileSpreadsheet, ShieldCheck } from "lucide-react";
import BrandLockup from "./components/brand-lockup";

const workflow = [
  {
    number: "01",
    icon: FileSpreadsheet,
    title: "Upload your CSV",
    detail: "Bring your product catalog in one familiar spreadsheet.",
  },
  {
    number: "02",
    icon: Check,
    title: "Map & validate",
    detail: "Match columns, fix issues, and review every listing before it goes live.",
  },
  {
    number: "03",
    icon: Clipboard,
    title: "Batch upload or fast-copy",
    detail: "Use a guided queue or copy listing details one field at a time.",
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
            Get your Etsy catalog ready in batches. Bring a spreadsheet, catch
            mistakes before they go live, and spend less time repeating yourself.
          </p>
          <Link className="button button-primary hero-cta" href="/uploader">
            Open your workspace <ArrowRight size={17} />
          </Link>
          <div className="hero-footnote"><ShieldCheck size={15} /> Your product data stays in your browser.</div>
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
