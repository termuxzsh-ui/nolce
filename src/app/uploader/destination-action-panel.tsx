"use client";

import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clipboard,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { useMemo, useState } from "react";
import { parseCsv } from "@/lib/csv";
import type { StagedProduct } from "@/lib/etsy/types";
import { DESTINATION_RULES, getDestination } from "@/lib/destinations/config";
import {
  estimateUtf8CsvBytes,
  exportShopifyCsv,
  exportWooCommerceCsv,
  getShopifyHeaders,
  getWooCommerceHeaders,
} from "@/lib/destinations/exporters";
import type {
  DestinationId,
  RowValidationResult,
} from "@/lib/destinations/types";
import { featureFlags } from "@/lib/site-config";

type DestinationActionPanelProps = {
  destinationId: DestinationId;
  products: StagedProduct[];
  validations: Readonly<Record<string, RowValidationResult>>;
  matchedImagesById: Readonly<Record<string, string[]>>;
  onMarkListed: (id: string, checked: boolean) => void;
  onSelectDestination: (destinationId: DestinationId) => void;
};

type CopyFilter = "remaining" | "listed";

function formatPrice(price: number): string {
  return Number.isFinite(price) ? price.toFixed(2) : "";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function StatusBadge({ result }: { result: RowValidationResult | undefined }) {
  if (!result || result.status === "ready") {
    return (
      <span className="status-badge status-ready">
        <CheckCircle2 size={13} /> Ready
      </span>
    );
  }
  if (result.status === "warning") {
    return (
      <span className="status-badge status-warning">
        <AlertCircle size={13} /> Warning
      </span>
    );
  }
  return (
    <span className="status-badge status-error">
      <AlertCircle size={13} /> Error
    </span>
  );
}

export default function DestinationActionPanel({
  destinationId,
  products,
  validations,
  matchedImagesById,
  onMarkListed,
  onSelectDestination,
}: DestinationActionPanelProps) {
  if (destinationId === "etsy_fast_copy") {
    return (
      <FastCopyPanel
        products={products}
        validations={validations}
        matchedImagesById={matchedImagesById}
        onMarkListed={onMarkListed}
      />
    );
  }

  if (destinationId === "shopify_csv" || destinationId === "woocommerce_csv") {
    return (
      <CsvExportPanel
        destinationId={destinationId}
        products={products}
        validations={validations}
        matchedImagesById={matchedImagesById}
      />
    );
  }

  return <EtsyApiComingSoon onSelectDestination={onSelectDestination} />;
}

function FastCopyPanel({
  products,
  validations,
  matchedImagesById,
  onMarkListed,
}: Omit<DestinationActionPanelProps, "destinationId" | "onSelectDestination">) {
  const [filter, setFilter] = useState<CopyFilter>("remaining");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copyError, setCopyError] = useState("");
  const [copyNotice, setCopyNotice] = useState("");

  const eligibleProducts = products.filter(
    (product) => validations[product.id]?.status !== "error",
  );
  const remainingProducts = eligibleProducts.filter(
    (product) => !product.fastCopyListed,
  );
  const listedProducts = eligibleProducts.filter(
    (product) => product.fastCopyListed,
  );
  const visibleProducts =
    filter === "remaining" ? remainingProducts : listedProducts;
  const safeIndex = Math.min(activeIndex, Math.max(0, visibleProducts.length - 1));
  const product = visibleProducts[safeIndex];

  async function copyValue(label: string, value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setCopyError("");
      setCopyNotice(`${label} copied.`);
    } catch {
      setCopyNotice("");
      setCopyError("Clipboard access was blocked. Allow clipboard access and try again.");
    }
  }

  return (
    <div className="destination-action-content fast-copy-destination">
      <div className="fast-copy-overview">
        <div>
          <span className="destination-eyebrow">FREE FAST-COPY ASSIST</span>
          <h3>Copy one listing at a time</h3>
          <p>Keep Nolce open beside Etsy, then paste each field into your listing.</p>
        </div>
        <div className="fast-copy-progress">
          <strong>{listedProducts.length}<span> / {eligibleProducts.length}</span></strong>
          <small>marked listed</small>
        </div>
      </div>
      <div className="fast-copy-filters" role="group" aria-label="Fast-copy listing filter">
        <button
          type="button"
          className={filter === "remaining" ? "destination-filter selected" : "destination-filter"}
          aria-pressed={filter === "remaining"}
          onClick={() => {
            setFilter("remaining");
            setActiveIndex(0);
          }}
        >
          Remaining <span>{remainingProducts.length}</span>
        </button>
        <button
          type="button"
          className={filter === "listed" ? "destination-filter selected" : "destination-filter"}
          aria-pressed={filter === "listed"}
          onClick={() => {
            setFilter("listed");
            setActiveIndex(0);
          }}
        >
          Listed <span>{listedProducts.length}</span>
        </button>
      </div>

      {product ? (
        <>
          <div className="fast-copy-topline">
            <span>LISTING {safeIndex + 1} <i>/</i> {visibleProducts.length}</span>
            <span className="fast-copy-state">
              <span className={product.fastCopyListed ? "state-dot listed-dot" : "state-dot"} />
              {product.fastCopyListed ? "Marked listed" : "Ready to copy"}
            </span>
          </div>
          <article className="copy-card">
            <div className="copy-card-heading">
              <div className="copy-card-thumb">{product.listing.title.slice(0, 1).toUpperCase()}</div>
              <div>
                <span>{product.listing.sku || "No SKU"}</span>
                <h3>{product.listing.title || "Untitled listing"}</h3>
              </div>
              <StatusBadge result={validations[product.id]} />
            </div>
            <div className="copy-field-list">
              {[
                ["Title", product.listing.title],
                ["Description", product.listing.description],
                ["Tags", product.listing.tags.join(", ")],
                ["Price", formatPrice(product.listing.price)],
                ["SKU", product.listing.sku],
                ["Quantity", String(product.listing.quantity)],
              ].map(([label, value]) => (
                <div
                  className={label === "Description" ? "copy-field copy-field-description" : "copy-field"}
                  key={label}
                >
                  <div><span>{label}</span><p>{value || "—"}</p></div>
                  <button
                    className="copy-button"
                    type="button"
                    onClick={() => void copyValue(label, value)}
                    aria-label={`Copy ${label}`}
                  >
                    <Copy size={14} /><span>Copy</span>
                  </button>
                </div>
              ))}
            </div>
            <div className="copy-card-footer">
              <label className="listed-checkbox">
                <input
                  type="checkbox"
                  checked={product.fastCopyListed}
                  onChange={(event) => onMarkListed(product.id, event.target.checked)}
                />
                <span className="custom-checkbox"><Check size={12} /></span>
                Mark listed
              </label>
              <div className="copy-nav">
                <button
                  className="button button-quiet button-small"
                  type="button"
                  onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
                  disabled={safeIndex === 0}
                >
                  Previous
                </button>
                <button
                  className="button button-secondary button-small"
                  type="button"
                  onClick={() => setActiveIndex(Math.min(visibleProducts.length - 1, safeIndex + 1))}
                  disabled={safeIndex >= visibleProducts.length - 1}
                >
                  Next listing <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </article>
          {matchedImagesById[product.id]?.length ? (
            <div className="local-image-note">
              <ImageIcon size={15} />
              <span>
                Matched local images: {matchedImagesById[product.id].join(", ")}.
                Add them manually in Etsy; Fast-Copy never uploads them.
              </span>
            </div>
          ) : (
            <div className="local-image-note">
              <ImageIcon size={15} />
              <span>No local images matched this SKU. You can still list without a matched file.</span>
            </div>
          )}
          {copyNotice && <p className="copy-feedback" role="status">{copyNotice}</p>}
          {copyError && <p className="copy-feedback copy-feedback-error" role="alert">{copyError}</p>}
          <p className="fast-copy-note">
            <ShieldAlert size={15} />
            Your copy queue and image files remain on this device.
          </p>
        </>
      ) : (
        <div className="fast-copy-empty">
          <Clipboard size={22} />
          <strong>
            {eligibleProducts.length === 0
              ? "Your copy queue is empty."
              : filter === "remaining"
                ? "All eligible listings are marked listed."
                : "No listings marked listed yet."}
          </strong>
          <span>
            {eligibleProducts.length === 0
              ? "Import products and fix validation errors to continue."
              : "Switch between Remaining and Listed to review your progress."}
          </span>
        </div>
      )}
    </div>
  );
}

function CsvExportPanel({
  destinationId,
  products,
  validations,
  matchedImagesById,
}: {
  destinationId: "shopify_csv" | "woocommerce_csv";
  products: StagedProduct[];
  validations: Readonly<Record<string, RowValidationResult>>;
  matchedImagesById: Readonly<Record<string, string[]>>;
}) {
  const [readyOnly, setReadyOnly] = useState(true);
  const [publish, setPublish] = useState(false);
  const [publishConfirmed, setPublishConfirmed] = useState(false);
  const [exportError, setExportError] = useState("");
  const shopify = destinationId === "shopify_csv";
  const destination = getDestination(destinationId);
  const selectedProducts = useMemo(
    () =>
      products.filter(
        (product) => !readyOnly || validations[product.id]?.status !== "error",
      ),
    [products, readyOnly, validations],
  );
  const csv = useMemo(
    () =>
      shopify
        ? exportShopifyCsv(
            selectedProducts.map((product) => product.listing),
            { publish },
          )
        : exportWooCommerceCsv(
            selectedProducts.map((product) => product.listing),
            { publish },
          ),
    [publish, selectedProducts, shopify],
  );
  const bytes = estimateUtf8CsvBytes(csv);
  const headers = shopify ? getShopifyHeaders() : getWooCommerceHeaders();
  const previewCsv = useMemo(() => {
    const firstProduct = selectedProducts[0];
    if (!firstProduct) return "";
    return shopify
      ? exportShopifyCsv([firstProduct.listing], { publish })
      : exportWooCommerceCsv([firstProduct.listing], { publish });
  }, [publish, selectedProducts, shopify]);
  const previewRows = useMemo(
    () => (previewCsv ? parseCsv(previewCsv).slice(1, 2)[0] ?? [] : []),
    [previewCsv],
  );
  const imageWarnings = selectedProducts.filter(
    (product) =>
      (matchedImagesById[product.id]?.length ?? 0) > 0 &&
      product.listing.imageUrls.every((url) => {
        try {
          return new URL(url).protocol === "https:";
        } catch {
          return false;
        }
      }),
  ).length;
  const validationWarnings = selectedProducts.filter(
    (product) => validations[product.id]?.status === "warning",
  ).length;
  const largeShopifyExport =
    shopify &&
    bytes >= DESTINATION_RULES.shopify_csv.csvWarningBytes * 0.8;

  function handleExport(): void {
    if (publish && !publishConfirmed) {
      setExportError("Confirm publishing before exporting active products.");
      return;
    }
    try {
      downloadCsv(
        shopify ? "nolce-shopify-products.csv" : "nolce-woocommerce-products.csv",
        csv,
      );
      setExportError("");
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Could not create the CSV download.",
      );
    }
  }

  return (
    <div className="destination-action-content export-destination">
      <div className="export-intro">
        <div className={`destination-logo destination-logo-${destination.accent}`}>
          <FileSpreadsheet size={19} />
        </div>
        <div>
          <span className="destination-eyebrow">{destination.label.toUpperCase()}</span>
          <h3>Prepare a native importer CSV</h3>
          <p>{destination.description} Your file is generated in this browser.</p>
        </div>
      </div>
      <div className="export-options">
        <label className="export-option">
          <input
            type="checkbox"
            checked={readyOnly}
            onChange={(event) => setReadyOnly(event.target.checked)}
          />
          <span><strong>Export eligible rows only</strong><small>Skip rows with validation errors.</small></span>
        </label>
        <label className="export-option export-publish-option">
          <input
            type="checkbox"
            checked={publish}
            onChange={(event) => {
              setPublish(event.target.checked);
              setPublishConfirmed(false);
            }}
          />
          <span>
            <strong>{shopify ? "Export as active" : "Publish on import"}</strong>
            <small>Off by default: products are exported as drafts / unpublished.</small>
          </span>
        </label>
      </div>
      {publish && (
        <div className="export-active-warning">
          <ShieldAlert size={16} />
          <div>
            <strong>Review before publishing.</strong>
            <span>
              This export marks products for publication in {shopify ? "Shopify" : "WooCommerce"}.
            </span>
            <label>
              <input
                type="checkbox"
                checked={publishConfirmed}
                onChange={(event) => setPublishConfirmed(event.target.checked)}
              />
              I reviewed this batch and want it published on import.
            </label>
          </div>
        </div>
      )}
      <div className="export-summary">
        <span><strong>{selectedProducts.length}</strong> rows selected</span>
        <span><strong>{validationWarnings}</strong> with warnings</span>
        <span><strong>{formatBytes(bytes)}</strong> estimated CSV</span>
      </div>
      {imageWarnings > 0 && (
        <div className="export-inline-warning">
          <ImageIcon size={15} />
          <span>
            {imageWarnings} row{imageWarnings === 1 ? "" : "s"} has local images but no public HTTPS
            image URLs. Local files are not included in CSV imports.
          </span>
        </div>
      )}
      {largeShopifyExport && (
        <div className="export-inline-warning">
          <AlertCircle size={15} />
          <span>
            This Shopify CSV is approaching the provisional 15 MB warning threshold. Verify the
            current Shopify import limit before uploading.
          </span>
        </div>
      )}
      <div className="csv-preview">
        <div className="csv-preview-heading"><span>CSV preview</span><span>{headers.length} columns</span></div>
        <code>{headers.join(" · ")}</code>
        {previewRows.length > 0 && (
          <small>{previewRows.slice(0, 5).join(" · ")}{previewRows.length > 5 ? " …" : ""}</small>
        )}
      </div>
      {exportError && <p className="export-error" role="alert">{exportError}</p>}
      <div className="export-actions">
        <button
          className="button button-primary"
          type="button"
          disabled={selectedProducts.length === 0 || (publish && !publishConfirmed)}
          onClick={handleExport}
        >
          <Download size={15} /> Download {shopify ? "Shopify" : "WooCommerce"} CSV
        </button>
        <span>{publish ? "Active / published values will be included." : "Draft / unpublished is the safe default."}</span>
      </div>
      <p className="export-instructions">
        <ExternalLink size={13} />
        Import this file using the{" "}
        <a
          href={shopify ? "https://help.shopify.com/en/manual/products/import-export/using-csv" : "https://woocommerce.com/document/product-csv-importer-exporter/"}
          target="_blank"
          rel="noreferrer"
        >
          official {shopify ? "Shopify" : "WooCommerce"} product CSV importer
        </a>
        . Check its current field requirements before import.
      </p>
    </div>
  );
}

function EtsyApiComingSoon({
  onSelectDestination,
}: {
  onSelectDestination: (destinationId: DestinationId) => void;
}) {
  return (
    <div className="destination-action-content etsy-coming-soon">
      <div className="coming-soon-icon"><Upload size={23} /></div>
      <span className="destination-eyebrow">ETSY API · {featureFlags.etsyApiEnabled ? "PREVIEW FLAG ON" : "COMING SOON"}</span>
      <h3>Direct Etsy publishing is not available yet</h3>
      <p>
        New commercial apps require Etsy approval. This destination stays read-only until
        the correct access is approved and a verified live integration is shipped.
        Enabling the preview flag does not enable API uploads.
      </p>
      <div className="coming-soon-points">
        <span><CheckCircle2 size={15} /> Your catalog stays available in the workspace</span>
        <span><CheckCircle2 size={15} /> No seller API keys are requested or stored</span>
        <span><CheckCircle2 size={15} /> The mock queue remains separate and opt-in</span>
      </div>
      <button
        className="button button-secondary"
        type="button"
        onClick={() => onSelectDestination("etsy_fast_copy")}
      >
        Use Etsy Fast-Copy instead <ArrowRight size={15} />
      </button>
    </div>
  );
}
