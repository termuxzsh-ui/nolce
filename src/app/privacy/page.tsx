import type { Metadata } from "next";
import LegalPage from "../components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Nolce",
  description: "How Nolce handles catalog data, local files, and preferences.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <section>
        <h2>What Nolce stores</h2>
        <p>
          Nolce is designed to stage product catalogs in your browser. Imported
          rows, edits, and selected image files are stored in this browser using
          IndexedDB. Column mappings and reusable presets are stored in
          localStorage. Nolce does not keep a server-side catalog or upload local
          image files to cloud storage.
        </p>
      </section>
      <section>
        <h2>When data leaves your browser</h2>
        <p>
          CSV exports are generated on your device. The optional development
          mock queue sends listing fields to Nolce&apos;s upload route only to
          simulate a response; the route does not save the catalog, and mock
          responses are kept in this browser. This build does not connect to
          Etsy for real listing creation or send listing data to Shopify or
          WooCommerce.
        </p>
        <p>
          If you copy a field, your browser&apos;s clipboard may receive that
          value. Use this feature only on a device and clipboard you control.
        </p>
      </section>
      <section>
        <h2>Retention and your choices</h2>
        <p>
          Use <strong>Clear Session</strong> in the uploader to remove staged
          products and selected images from this browser. Column mappings and
          reusable presets remain until you clear Nolce&apos;s browser site data.
          You can also clear all Nolce site data from your browser settings.
        </p>
      </section>
      <section>
        <h2>Security and third parties</h2>
        <p>
          Browser-local storage is scoped to this browser profile and is not a
          substitute for a secure backup. Do not import sensitive personal
          information. This build does not include analytics, advertising
          trackers, email delivery, or direct Etsy OAuth/listing integration.
          Etsy, Shopify, and WooCommerce imports are performed by you using
          their own services and are subject to their policies.
        </p>
      </section>
      <section>
        <h2>Changes and contact</h2>
        <p>
          This policy may be updated as features change. The date above should
          be updated with each material revision. Contact details are shown
          below.
        </p>
      </section>
    </LegalPage>
  );
}
