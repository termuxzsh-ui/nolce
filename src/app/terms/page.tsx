import type { Metadata } from "next";
import LegalPage from "../components/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use | Nolce",
  description: "Terms for using the Nolce product-listing preparation tool.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <section>
        <h2>What the service does</h2>
        <p>
          Nolce helps you prepare product data for manual entry or import into
          third-party marketplaces. CSV exporters are provided as-is and are
          not an official importer or publishing integration for Etsy, Shopify,
          or WooCommerce. Direct Etsy API publishing is not available in this
          build.
        </p>
      </section>
      <section>
        <h2>Your responsibility</h2>
        <p>
          You are responsible for reviewing product details, prices, inventory,
          images, product claims, intellectual-property rights, and publication
          status before importing or publishing. Validate each generated CSV
          against the current destination&apos;s documentation; marketplace
          formats and limits can change.
        </p>
        <p>
          Do not use Nolce to upload unlawful content, infringe another
          person&apos;s rights, or violate a marketplace&apos;s policies. You
          remain responsible for your marketplace account and any action taken
          there.
        </p>
      </section>
      <section>
        <h2>Availability and warranty</h2>
        <p>
          Nolce is provided on an as-available basis, without a guarantee that
          every validation rule or export will match a third-party importer.
          Keep your own source catalog and verify output before use. To the
          extent allowed by applicable law, Nolce is not liable for losses
          resulting from inaccurate source data, import failures, or
          marketplace actions.
        </p>
        <p>
          These starter terms are not legal advice. Have them reviewed for your
          jurisdiction and business before using Nolce as a public commercial
          service.
        </p>
      </section>
      <section>
        <h2>Changes and contact</h2>
        <p>
          Terms may change as the service evolves. The date above should be
          updated whenever these terms are revised. Contact details are shown
          below.
        </p>
      </section>
    </LegalPage>
  );
}
