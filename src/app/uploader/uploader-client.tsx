"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Download,
  FileImage,
  FileSpreadsheet,
  Filter,
  ImagePlus,
  LoaderCircle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  type ChangeEvent,
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import BrandLockup from "../components/brand-lockup";
import DestinationActionPanel from "./destination-action-panel";
import { parseCsv, stringifyCsv } from "@/lib/csv";
import { ETSY_LISTING_CONFIG } from "@/lib/etsy/config";
import {
  CSV_FIELDS,
  CSV_FIELD_LABELS,
  type CsvField,
  type ListingInput,
  type StagedProduct,
  type UploadResponse,
  UploadResponseSchema,
} from "@/lib/etsy/types";
import {
  DESTINATIONS,
  DESTINATION_RULES,
} from "@/lib/destinations/config";
import { createShopifyHandle } from "@/lib/destinations/format";
import { validateRowForDestination } from "@/lib/destinations/validate";
import type {
  DestinationId,
  RowValidationResult,
} from "@/lib/destinations/types";
import { featureFlags } from "@/lib/site-config";
import {
  clearLocalSession,
  loadImageFiles,
  loadProducts,
  readPreference,
  saveImageFiles,
  saveProducts,
  writePreference,
} from "@/lib/storage";

type Preset = {
  id: string;
  name: string;
  tags: string[];
  shippingProfile: string;
  descriptionFooter: string;
};

type StatusFilter = "all" | "ready" | "warnings" | "errors";
type QueueProgress = { completed: number; total: number };

const MAPPING_KEY = "batchery:last-column-mapping";
const PRESETS_KEY = "batchery:presets";
const DESTINATION_KEY = "nolce:destination";
const DESTINATION_ORDER: readonly DestinationId[] = [
  "etsy_fast_copy",
  "shopify_csv",
  "woocommerce_csv",
  "etsy_api",
];

const COLUMN_ALIASES: Record<CsvField, string[]> = {
  sku: ["sku", "stockkeepingunit", "productid", "itemnumber"],
  handle: ["handle", "urlhandle", "slug", "producthandle"],
  title: ["title", "name", "listingtitle"],
  description: ["description", "details", "listingdescription"],
  price: ["price", "amount", "unitprice"],
  quantity: ["quantity", "qty", "stock", "inventory"],
  tags: ["tags", "tag", "keywords"],
  materials: ["materials", "material"],
  category: ["category", "taxonomy", "productcategory"],
  shippingProfile: ["shippingprofile", "shipping", "shippingtemplate"],
  imageUrls: ["imageurls", "images", "imageurl", "photourls"],
  listingType: ["listingtype", "type", "format"],
  parentSku: ["parentsku", "parent", "parentproductsku"],
  targetState: ["targetstate", "state", "status"],
};

const EMPTY_MAPPING = Object.fromEntries(
  CSV_FIELDS.map((field) => [field, ""]),
) as Record<CsvField, string>;

const DEMO_PRODUCTS: Omit<StagedProduct, "id">[] = [
  {
    listing: {
      sku: "MUG-01",
      title: "Speckled morning ceramic mug",
      description: "Hand-thrown stoneware mug with a soft oat glaze.",
      price: 32,
      quantity: 8,
      tags: ["ceramic mug", "handmade pottery", "morning ritual"],
      materials: ["stoneware", "food-safe glaze"],
      category: "Drinkware",
      shippingProfile: "Ceramics — standard",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "BOWL-02",
      title: "Sunday grain bowl in moss",
      description: "A generous hand-built bowl for slow weekend lunches.",
      price: 44,
      quantity: 5,
      tags: ["serving bowl", "moss green", "handmade pottery"],
      materials: ["stoneware", "matte glaze"],
      category: "Home & Living",
      shippingProfile: "Ceramics — standard",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "VASE-03",
      title: "Wildflower bud vase, warm white",
      description: "A petite vase made to hold a single garden stem.",
      price: 28,
      quantity: 12,
      tags: ["bud vase", "flower vase", "minimal home decor"],
      materials: ["porcelain", "clear glaze"],
      category: "Home & Living",
      shippingProfile: "Ceramics — standard",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "PLATE-04",
      title: "Hand-painted snack plate",
      description: "Small-batch stoneware plate with a hand-painted rim.",
      price: 36,
      quantity: 6,
      tags: ["snack plate", "painted ceramic", "handmade gift"],
      materials: ["stoneware", "underglaze"],
      category: "Kitchen & Dining",
      shippingProfile: "Ceramics — standard",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "CANDLE-05",
      title: "Cedar and fig soy candle",
      description: "A small-batch candle with a gentle cedar and fig scent.",
      price: 24,
      quantity: 18,
      tags: ["soy candle", "cedar fig", "cozy home"],
      materials: ["soy wax", "cotton wick", "fragrance oil"],
      category: "Home Fragrance",
      shippingProfile: "Small parcel",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "TOTE-06",
      title: "Everyday market tote in natural linen",
      description: "A roomy, reusable market bag sewn in our studio.",
      price: 38,
      quantity: 10,
      tags: ["linen tote", "market bag", "reusable tote"],
      materials: ["linen", "cotton thread"],
      category: "Bags & Purses",
      shippingProfile: "Small parcel",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "PRINT-07",
      title: "Quiet morning botanical art print",
      description: "Archival art print from an original botanical study.",
      price: 22,
      quantity: 25,
      tags: ["botanical print", "gallery wall", "art print"],
      materials: ["archival paper", "pigment ink"],
      category: "Prints",
      shippingProfile: "Flat paper mailer",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "SOAP-08",
      title: "Oat milk and honey hand-cut soap",
      description: "A gentle, palm-free bar cured in small batches.",
      price: 12,
      quantity: 30,
      tags: ["handmade soap", "oat milk soap", "bath gift"],
      materials: ["olive oil", "coconut oil", "oat milk"],
      category: "Bath & Beauty",
      shippingProfile: "Small parcel",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "NOTE-09",
      title: "Pressed flower pocket notebook",
      description: "A stitched notebook featuring a pressed-flower cover.",
      price: 16,
      quantity: 15,
      tags: ["pocket notebook", "pressed flowers", "stationery gift"],
      materials: ["recycled paper", "cotton thread"],
      category: "Paper & Party Supplies",
      shippingProfile: "Flat paper mailer",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
  {
    listing: {
      sku: "FAIL-TEST-10",
      title: "Garden studio seconds bowl",
      description: "A one-of-a-kind studio seconds bowl with a tiny glaze freckle.",
      price: 30,
      quantity: 1,
      tags: ["studio seconds", "ceramic bowl", "one of a kind"],
      materials: ["stoneware", "food-safe glaze"],
      category: "Kitchen & Dining",
      shippingProfile: "Ceramics — standard",
      imageUrls: [],
      listingType: "physical",
      targetState: "draft",
    },
    fastCopyListed: false,
  },
];

const SAMPLE_CSV = [
  "sku,handle,title,description,price,quantity,tags,materials,category,shipping_profile,image_urls,listing_type,parent_sku,target_state",
  'MUG-01,speckled-morning-ceramic-mug,"Speckled morning ceramic mug","Hand-thrown stoneware mug, made for slow mornings.",32,8,"ceramic mug,handmade pottery,morning ritual","stoneware,food-safe glaze",Drinkware,Ceramics,"MUG-01_1.jpg;MUG-01_2.jpg",physical,,draft',
  'VASE-03,wildflower-bud-vase,"Wildflower bud vase","A petite vase for a single garden stem.",28,12,"bud vase,flower vase,minimal home decor","porcelain,clear glaze",Home & Living,Ceramics,,physical,,draft',
].join("\r\n");

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function autoMapColumns(headers: string[]): Record<CsvField, string> {
  const mapping = { ...EMPTY_MAPPING };
  for (const field of CSV_FIELDS) {
    const aliases = COLUMN_ALIASES[field];
    const match = headers.find((header) => {
      const normalized = normalizeHeader(header);
      return aliases.some(
        (alias) => normalized === alias || normalized.includes(alias),
      );
    });
    if (match) mapping[field] = match;
  }
  return mapping;
}

function isDestinationId(value: string): value is DestinationId {
  return Object.keys(DESTINATIONS).includes(value);
}

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

function createDemoProducts(): StagedProduct[] {
  return DEMO_PRODUCTS.map((product) => ({ ...product, id: createId() }));
}

function splitList(value: string): string[] {
  return value
    .split(/[;,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value: string): number {
  if (!value.trim()) return Number.NaN;
  return Number(value.trim());
}

function mapCsvRow(
  row: string[],
  headers: string[],
  mapping: Record<CsvField, string>,
): StagedProduct {
  const value = (field: CsvField): string => {
    const header = mapping[field];
    const index = header ? headers.indexOf(header) : -1;
    return index >= 0 ? (row[index] ?? "").trim() : "";
  };
  const state = value("targetState").toLowerCase();

  const listing: ListingInput = {
    sku: value("sku"),
    handle: value("handle"),
    parentSku: value("parentSku"),
    title: value("title"),
    description: value("description"),
    price: parseNumber(value("price")),
    quantity: parseNumber(value("quantity")),
    tags: splitList(value("tags")),
    materials: splitList(value("materials")),
    category: value("category"),
    shippingProfile: value("shippingProfile"),
    imageUrls: splitList(value("imageUrls")),
    listingType: value("listingType") || "physical",
    targetState: state === "active" ? "active" : "draft",
  };

  return { id: createId(), listing, fastCopyListed: false };
}

export default function UploaderClient({ mockMode }: { mockMode: boolean }) {
  const [products, setProducts] = useState<StagedProduct[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [mapping, setMapping] = useState<Record<CsvField, string>>(EMPTY_MAPPING);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [activePresetId, setActivePresetId] = useState("");
  const [presetName, setPresetName] = useState("");
  const [presetTags, setPresetTags] = useState("");
  const [presetShipping, setPresetShipping] = useState("");
  const [presetFooter, setPresetFooter] = useState("");
  const [activeStep, setActiveStep] = useState(1);
  const [activeDestination, setActiveDestination] =
    useState<DestinationId>("etsy_fast_copy");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTags, setBulkTags] = useState("");
  const [bulkTagMode, setBulkTagMode] = useState<"append" | "replace">("append");
  const [priceAdjustment, setPriceAdjustment] = useState("");
  const [priceMode, setPriceMode] = useState<"flat" | "percent">("flat");
  const [shippingProfile, setShippingProfile] = useState("");
  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkTargetState, setBulkTargetState] = useState<"draft" | "active">("draft");
  const [bulkActiveConfirmed, setBulkActiveConfirmed] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [activeConfirmed, setActiveConfirmed] = useState(false);
  const [queueRunning, setQueueRunning] = useState(false);
  const [queuePaused, setQueuePaused] = useState(false);
  const [queueProgress, setQueueProgress] = useState<QueueProgress>({ completed: 0, total: 0 });
  const [requestDelay, setRequestDelay] = useState<number>(ETSY_LISTING_CONFIG.delayBetweenRequestsMs);
  const [saveError, setSaveError] = useState("");
  const pauseControl = useRef({ paused: false, cancelled: false });
  const abortController = useRef<AbortController | null>(null);
  const csvPicker = useRef<HTMLInputElement>(null);
  const imagePicker = useRef<HTMLInputElement>(null);

  const matchedImagesById = useMemo(
    () =>
      products.reduce<Record<string, string[]>>((matches, product) => {
        matches[product.id] = images
          .filter((file) =>
            file.name
              .toLowerCase()
              .startsWith(product.listing.sku.toLowerCase()),
          )
          .map((file) => file.name);
        return matches;
      }, {}),
    [images, products],
  );
  const rowValidations = useMemo(
    () =>
      products.reduce<Record<string, RowValidationResult>>(
        (results, product) => {
          results[product.id] = validateRowForDestination(
            product.listing,
            activeDestination,
            matchedImagesById[product.id] ?? [],
          );
          return results;
        },
        {},
      ),
    [activeDestination, matchedImagesById, products],
  );
  const readyProducts = useMemo(
    () =>
      products.filter(
        (product) => rowValidations[product.id]?.status !== "error",
      ),
    [products, rowValidations],
  );
  const visibleProducts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      const validation = rowValidations[product.id];
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "ready" && validation?.status === "ready") ||
        (statusFilter === "warnings" && validation?.status === "warning") ||
        (statusFilter === "errors" && validation?.status === "error");
      const matchesQuery =
        !needle ||
        product.listing.title.toLowerCase().includes(needle) ||
        product.listing.sku.toLowerCase().includes(needle);
      return matchesStatus && matchesQuery;
    });
  }, [products, query, rowValidations, statusFilter]);
  const failedProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.uploadResult !== undefined && !product.uploadResult.success,
      ),
    [products],
  );
  const completedProducts = products.filter(
    (product): product is StagedProduct & { uploadResult: UploadResponse } =>
      product.uploadResult !== undefined,
  );
  const activeListings = products.filter(
    (product) => product.listing.targetState === "active",
  ).length;
  const errorCount = products.filter(
    (product) => rowValidations[product.id]?.status === "error",
  ).length;
  const warningCount = products.filter(
    (product) => rowValidations[product.id]?.status === "warning",
  ).length;
  const mockQueueEnabled =
    activeDestination === "etsy_api" &&
    mockMode &&
    featureFlags.etsyMockQueueEnabled;
  const matchedImageCount = products.filter((product) =>
    images.some((file) =>
      file.name.toLowerCase().startsWith(product.listing.sku.toLowerCase()),
    ),
  ).length;

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const [savedProducts, savedImages] = await Promise.all([
          loadProducts(),
          loadImageFiles(),
        ]);
        if (!active) return;
        setProducts(savedProducts);
        setImages(savedImages);
        setActiveStep(savedProducts.length > 0 ? 3 : 1);
        setStorageReady(true);
      } catch (error) {
        if (active) {
          setSaveError(
            error instanceof Error ? error.message : "Could not restore the local session.",
          );
        }
      }
      if (active) {
        setMapping({
          ...EMPTY_MAPPING,
          ...readPreference(MAPPING_KEY, EMPTY_MAPPING),
        });
        setPresets(readPreference(PRESETS_KEY, []));
        const storedDestination = readPreference(
          DESTINATION_KEY,
          "etsy_fast_copy",
        );
        if (isDestinationId(storedDestination)) {
          setActiveDestination(storedDestination);
        }
        setHydrated(true);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !storageReady) return;
    const timeout = window.setTimeout(() => {
      void saveProducts(products).catch((error: unknown) => {
        setSaveError(
          error instanceof Error ? error.message : "Could not save your local batch.",
        );
      });
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [products, hydrated, storageReady]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const saveMapping = useCallback((nextMapping: Record<CsvField, string>) => {
    setMapping(nextMapping);
    writePreference(MAPPING_KEY, nextMapping);
  }, []);

  function updateProduct(
    id: string,
    update: (product: StagedProduct) => StagedProduct,
  ) {
    setProducts((current) =>
      current.map((product) => (product.id === id ? update(product) : product)),
    );
  }

  function selectDestination(destinationId: DestinationId) {
    setActiveDestination(destinationId);
    setStatusFilter("all");
    writePreference(DESTINATION_KEY, destinationId);
  }

  function applyCsvMapping() {
    if (rawRows.length === 0 || headers.length === 0) {
      setErrorMessage("Import a CSV file before mapping its columns.");
      return;
    }
    const mappedProducts = rawRows.map((row) => mapCsvRow(row, headers, mapping));
    setProducts(mappedProducts);
    setSelectedIds([]);
    setErrorMessage("");
    setActiveStep(3);
    setToast(`${mappedProducts.length} rows added to your staging table.`);
  }

  async function importCsv(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setErrorMessage("Choose a .csv file to import.");
      return;
    }
    try {
      const parsed = parseCsv(await file.text());
      const nonEmptyRows = parsed.filter((row) => row.some((cell) => cell.trim()));
      if (nonEmptyRows.length < 2) {
        throw new Error("This CSV needs a header row and at least one product row.");
      }
      const nextHeaders = nonEmptyRows[0].map((header) => header.trim());
      setHeaders(nextHeaders);
      setRawRows(nonEmptyRows.slice(1));
      const storedMapping = {
        ...EMPTY_MAPPING,
        ...readPreference(MAPPING_KEY, EMPTY_MAPPING),
      };
      const suggested = autoMapColumns(nextHeaders);
      const mergedMapping = { ...suggested };
      for (const field of CSV_FIELDS) {
        if (
          storedMapping[field] &&
          nextHeaders.includes(storedMapping[field]) &&
          !suggested[field]
        ) {
          mergedMapping[field] = storedMapping[field];
        }
      }
      saveMapping(mergedMapping);
      setErrorMessage("");
      setActiveStep(2);
      setToast(`Found ${nonEmptyRows.length - 1} product rows.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not read this CSV.");
    }
  }

  function onCsvChange(event: ChangeEvent<HTMLInputElement>) {
    void importCsv(event.target.files?.[0]);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    void importCsv(event.dataTransfer.files[0]);
  }

  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files).filter((file) =>
      /\.(jpe?g|png|webp|gif)$/i.test(file.name),
    );
    if (selected.length !== files.length) {
      setErrorMessage("Only JPG, PNG, WEBP, or GIF image files are supported.");
    }
    const merged = [
      ...images.filter(
        (existing) => !selected.some((file) => file.name === existing.name),
      ),
      ...selected,
    ];
    try {
      await saveImageFiles(merged);
      setImages(merged);
      setToast(`${selected.length} image${selected.length === 1 ? "" : "s"} kept locally.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not save images in this browser.",
      );
    }
  }

  function loadDemoData() {
    setProducts(createDemoProducts());
    setHeaders([]);
    setRawRows([]);
    setSelectedIds([]);
    setErrorMessage("");
    setActiveStep(3);
    setToast("10 demo listings are ready to review.");
  }

  function downloadSample() {
    downloadFile("nolce-sample.csv", SAMPLE_CSV, "text/csv;charset=utf-8");
  }

  function downloadFile(name: string, contents: string, type: string) {
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function clearSession() {
    try {
      await clearLocalSession();
      setProducts([]);
      setImages([]);
      setHeaders([]);
      setRawRows([]);
      setSelectedIds([]);
      setActiveStep(1);
      setErrorMessage("");
      setSaveError("");
      setToast("This browser session was cleared.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not clear the local session.",
      );
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selected) => selected !== id)
        : [...current, id],
    );
  }

  function selectVisible() {
    const visibleIds = visibleProducts.map((product) => product.id);
    setSelectedIds((current) =>
      visibleIds.every((id) => current.includes(id))
        ? current.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...current, ...visibleIds])),
    );
  }

  function applyBulkEdit(action: "tags" | "price" | "shipping" | "category") {
    if (selectedIds.length === 0) {
      setToast("Select at least one listing to use bulk edit.");
      return;
    }
    const tags = splitList(bulkTags);
    const adjustment = Number(priceAdjustment);
    setProducts((current) =>
      current.map((product) => {
        if (!selectedIds.includes(product.id)) return product;
        const listing = { ...product.listing };
        if (action === "tags" && tags.length > 0) {
          listing.tags =
            bulkTagMode === "replace"
              ? tags
              : Array.from(new Set([...listing.tags, ...tags]));
        }
        if (
          action === "price" &&
          priceAdjustment.trim() &&
          Number.isFinite(adjustment)
        ) {
          listing.price =
            priceMode === "percent"
              ? Math.max(0, listing.price * (1 + adjustment / 100))
              : Math.max(0, listing.price + adjustment);
        }
        if (action === "shipping" && shippingProfile.trim()) {
          listing.shippingProfile = shippingProfile.trim();
        }
        if (action === "category" && bulkCategory.trim()) {
          listing.category = bulkCategory.trim();
        }
        return { ...product, listing };
      }),
    );
    setToast(`Bulk edits applied to ${selectedIds.length} selected listings.`);
  }

  function setSelectedTargetState() {
    if (selectedIds.length === 0) {
      setToast("Select at least one listing to update its state.");
      return;
    }
    if (bulkTargetState === "active" && !bulkActiveConfirmed) {
      setToast("Confirm the active-state warning before applying this change.");
      return;
    }
    setProducts((current) =>
      current.map((product) =>
        selectedIds.includes(product.id)
          ? {
              ...product,
              listing: { ...product.listing, targetState: bulkTargetState },
            }
          : product,
      ),
    );
    setActiveConfirmed(false);
    setBulkActiveConfirmed(false);
  }

  function destinationHelper(product: StagedProduct): string {
    if (activeDestination === "shopify_csv") {
      return `Handle · ${createShopifyHandle(product.listing)}`;
    }
    if (activeDestination === "woocommerce_csv") {
      const type = product.listing.parentSku?.trim()
        ? `Variation of ${product.listing.parentSku.trim()}`
        : product.listing.listingType.toLowerCase() === "variable"
          ? "Variable product"
          : "Simple product";
      return `${type} · ${product.listing.category || "No category"}`;
    }
    const rules =
      activeDestination === "etsy_api"
        ? DESTINATION_RULES.etsy_api
        : DESTINATION_RULES.etsy_fast_copy;
    return `${product.listing.tags.length}/${rules.tagMaxCount} tags · ${product.listing.title.length}/${rules.titleMaxLength} title characters`;
  }

  function savePreset() {
    if (!presetName.trim()) {
      setToast("Give this preset a name first.");
      return;
    }
    const preset: Preset = {
      id: createId(),
      name: presetName.trim(),
      tags: splitList(presetTags),
      shippingProfile: presetShipping.trim(),
      descriptionFooter: presetFooter.trim(),
    };
    const nextPresets = [...presets, preset];
    setPresets(nextPresets);
    writePreference(PRESETS_KEY, nextPresets);
    setPresetName("");
    setToast(`Preset “${preset.name}” saved in this browser.`);
  }

  function applyPreset() {
    const preset = presets.find((item) => item.id === activePresetId);
    if (!preset) {
      setToast("Choose a saved preset first.");
      return;
    }
    const targetIds = selectedIds.length
      ? new Set(selectedIds)
      : new Set(products.map((product) => product.id));
    setProducts((current) =>
      current.map((product) => {
        if (!targetIds.has(product.id)) return product;
        return {
          ...product,
          listing: {
            ...product.listing,
            tags: Array.from(new Set([...product.listing.tags, ...preset.tags])),
            shippingProfile:
              preset.shippingProfile || product.listing.shippingProfile,
            description:
              preset.descriptionFooter &&
              !product.listing.description.includes(preset.descriptionFooter)
                ? `${product.listing.description}\n\n${preset.descriptionFooter}`
                : product.listing.description,
          },
        };
      }),
    );
    setToast(
      `Preset applied to ${targetIds.size} listing${targetIds.size === 1 ? "" : "s"}.`,
    );
  }

  function markFastCopyListed(id: string, checked: boolean) {
    updateProduct(id, (product) => ({ ...product, fastCopyListed: checked }));
  }

  function exportResults() {
    const rows = [
      ["sku", "status", "listing_id", "draft_url", "error"],
      ...completedProducts.map((product) => {
          const result = product.uploadResult;
          if (result.success) {
            return [result.sku, "success", result.listingId, result.draftUrl, ""];
          }
          return [result.sku, "failed", "", "", result.error];
        }),
    ];
    downloadFile("etsy-upload-results.csv", stringifyCsv(rows), "text/csv;charset=utf-8");
  }

  async function runQueue(targets: StagedProduct[]) {
    if (queueRunning) return;
    if (targets.length === 0) {
      setToast("There are no eligible listings to queue.");
      return;
    }

    pauseControl.current = { paused: false, cancelled: false };
    setQueueRunning(true);
    setQueuePaused(false);
    setQueueProgress({ completed: 0, total: targets.length });
    let completed = 0;

    for (let index = 0; index < targets.length; index += 1) {
      if (pauseControl.current.cancelled) break;
      while (pauseControl.current.paused && !pauseControl.current.cancelled) {
        await new Promise((resolve) => window.setTimeout(resolve, 120));
      }
      if (pauseControl.current.cancelled) break;

      const product = targets[index];
      for (
        let attempt = 0;
        attempt <= ETSY_LISTING_CONFIG.retryCount;
        attempt += 1
      ) {
        if (pauseControl.current.cancelled) break;
        abortController.current = new AbortController();
        try {
          updateProduct(product.id, (current) => ({
            ...current,
            uploadAttempts: attempt + 1,
          }));
          const response = await fetch("/api/etsy/upload-item", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...product.listing,
              confirmActive: activeConfirmed,
            }),
            signal: abortController.current.signal,
          });
          const responseData: unknown = await response.json();
          const parsedResult = UploadResponseSchema.safeParse(responseData);
          if (!parsedResult.success) {
            throw new Error("Upload endpoint returned an invalid response.");
          }
          const result = parsedResult.data;
          updateProduct(product.id, (current) => ({
            ...current,
            uploadResult: result,
          }));
          if (result.success || !result.retryable) break;
          if (attempt < ETSY_LISTING_CONFIG.retryCount) {
            await new Promise((resolve) =>
              window.setTimeout(resolve, Math.min(800 * 2 ** attempt, 5000)),
            );
          }
        } catch (error) {
          if (pauseControl.current.cancelled) break;
          const failure: UploadResponse = {
            success: false,
            sku: product.listing.sku,
            error:
              error instanceof Error ? error.message : "The upload request failed.",
            retryable: true,
          };
          updateProduct(product.id, (current) => ({
            ...current,
            uploadResult: failure,
          }));
          if (attempt < ETSY_LISTING_CONFIG.retryCount) {
            await new Promise((resolve) =>
              window.setTimeout(resolve, Math.min(800 * 2 ** attempt, 5000)),
            );
          }
        } finally {
          abortController.current = null;
        }
      }

      if (pauseControl.current.cancelled) break;
      completed += 1;
      setQueueProgress({ completed, total: targets.length });
      if (index < targets.length - 1 && requestDelay > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, requestDelay));
      }
    }

    setQueueRunning(false);
    setQueuePaused(false);
    if (pauseControl.current.cancelled) {
      setToast("Queue cancelled. Completed results are saved locally.");
    } else {
      setToast(`Queue finished: ${completed} listing${completed === 1 ? "" : "s"} processed.`);
    }
  }

  function startQueue(failedOnly: boolean) {
    if (!mockQueueEnabled) {
      setToast("The mock queue is only available when its UI flag and ETSY_MOCK_MODE are both enabled.");
      return;
    }
    if (activeListings > 0 && !activeConfirmed) {
      setToast("Confirm active publishing before starting the queue.");
      return;
    }
    const targets = failedOnly
      ? failedProducts.filter(
          (product) => rowValidations[product.id]?.status !== "error",
        )
      : readyProducts.filter(
          (product) =>
            !product.uploadResult || !product.uploadResult.success,
        );
    if (failedOnly) {
      setProducts((current) =>
        current.map((product) =>
          targets.some((target) => target.id === product.id)
            ? { ...product, uploadResult: undefined, uploadAttempts: 0 }
            : product,
        ),
      );
    }
    void runQueue(targets);
  }

  function togglePause() {
    const paused = !pauseControl.current.paused;
    pauseControl.current.paused = paused;
    setQueuePaused(paused);
  }

  function cancelQueue() {
    pauseControl.current.cancelled = true;
    abortController.current?.abort();
  }

  function queueStatus(product: StagedProduct): string {
    const result = product.uploadResult;
    if (!result) return "Not queued";
    if (result.success) return `Uploaded · ${result.listingId}`;
    const attempts = product.uploadAttempts ?? 1;
    return `Failed after ${attempts} ${attempts === 1 ? "try" : "tries"} · ${result.error}`;
  }

  const steps = [
    { number: 1, title: "Import CSV" },
    { number: 2, title: "Map columns" },
    { number: 3, title: "Review & edit" },
    { number: 4, title: "Export or list" },
  ];
  const hasCsvRows = headers.length > 0 && rawRows.length > 0;
  const canVisitStep = (stepNumber: number) =>
    stepNumber === 1 ||
    (stepNumber === 2 &&
      (hasCsvRows || (products.length > 0 && headers.length === 0))) ||
    (stepNumber === 3 &&
      products.length > 0 &&
      (!hasCsvRows || activeStep >= 3)) ||
    stepNumber === 4;
  const stepGuidance = activeStep === 4
    ? DESTINATIONS[activeDestination].availability === "coming_soon"
      ? "This destination is not available for direct publishing yet. Use Fast-Copy or export a CSV for another platform."
      : `Prepare this batch for ${DESTINATIONS[activeDestination].label}. Exporters stay local and default to unpublished drafts.`
    : [
    "Upload a CSV, or load the demo batch to try the workflow. Images are optional and stay on this device.",
    "Match your CSV headers to listing fields, then stage the rows for review.",
    "Review each listing using the selected destination's checks. Fix errors; review warnings before exporting.",
    "",
  ][activeStep - 1];

  function continueFromImport() {
    if (hasCsvRows) {
      setActiveStep(2);
    } else if (products.length > 0) {
      setActiveStep(3);
    }
  }

  return (
    <main className="workspace">
      <header className="workspace-header">
        <Link className="brand" href="/" aria-label="Nolce home">
          <BrandLockup />
        </Link>
        <div className="workspace-header-actions">
          <span className="local-indicator"><span /> Saved on this device</span>
          <button className="button button-quiet button-small" onClick={() => void clearSession()} disabled={queueRunning}>
            <Trash2 size={14} /> Clear session
          </button>
        </div>
      </header>

      <div className="workspace-main">
        <div className="workspace-heading">
          <div>
            <div className="eyebrow">YOUR LISTING WORKSPACE</div>
            <h1>Make a batch of it.</h1>
            <p>Prepare your listings once. Review everything before it reaches your shop.</p>
          </div>
          <div className="header-count">
            <strong>{products.length.toString().padStart(2, "0")}</strong>
            <span>listings staged</span>
          </div>
        </div>

        {mockMode && (
          <div className="banner banner-mock">
            <Sparkles size={18} />
            <div><strong>Mock mode is on.</strong> Uploads are simulated — no Etsy account or live listing changes.</div>
            <span className="mock-pill">ETSY_MOCK_MODE</span>
          </div>
        )}
        {saveError && (
          <div className="banner banner-error"><AlertCircle size={17} /><span>Local save issue: {saveError}</span><button aria-label="Dismiss" onClick={() => setSaveError("")}><X size={15} /></button></div>
        )}
        {errorMessage && (
          <div className="banner banner-error"><AlertCircle size={17} /><span>{errorMessage}</span><button aria-label="Dismiss" onClick={() => setErrorMessage("")}><X size={15} /></button></div>
        )}

        <nav className="stepper" aria-label="Uploader workflow">
          {steps.map((step, index) => {
            const isComplete =
              (step.number === 1 && (hasCsvRows || products.length > 0)) ||
              (step.number === 2 &&
                products.length > 0 &&
                (headers.length === 0 || activeStep >= 3)) ||
              (step.number === 3 && activeStep === 4);
            return (
              <button
                className={`stepper-item ${activeStep === step.number ? "step-current" : ""} ${isComplete && activeStep !== step.number ? "step-done" : ""}`}
                key={step.number}
                type="button"
                disabled={queueRunning || !canVisitStep(step.number)}
                aria-current={activeStep === step.number ? "step" : undefined}
                onClick={() => setActiveStep(step.number)}
              >
                <span className="step-number">{isComplete && activeStep !== step.number ? <Check size={14} /> : `0${step.number}`}</span>
                <span className="step-label">{step.title}</span>
                {index < steps.length - 1 && <span className="step-connector" />}
              </button>
            );
          })}
        </nav>
        <div className="step-guidance" aria-live="polite">
          <span className="step-guidance-count">STEP {activeStep} OF 4</span>
          <p>{stepGuidance}</p>
        </div>
        <section className="destination-switcher" aria-label="Choose listing destination">
          <div className="destination-switcher-heading">
            <span>PREPARE FOR</span>
            <strong>{DESTINATIONS[activeDestination].ruleSummary}</strong>
          </div>
          <div className="destination-switcher-options">
            {DESTINATION_ORDER.map((destinationId) => {
              const destination = DESTINATIONS[destinationId];
              return (
                <button
                  className={`destination-option destination-option-${destination.accent} ${activeDestination === destinationId ? "destination-option-selected" : ""}`}
                  key={destinationId}
                  type="button"
                  aria-pressed={activeDestination === destinationId}
                  disabled={queueRunning}
                  onClick={() => selectDestination(destinationId)}
                >
                  <span>{destination.label}</span>
                  <small>{destination.badge}</small>
                </button>
              );
            })}
          </div>
        </section>

        {activeStep === 1 && <section className="panel import-panel panel-focused">
          <div className="panel-heading">
            <div className="panel-title-wrap">
              <span className="panel-index">01</span>
              <div><h2>Bring your catalog</h2><p>Start with a CSV or try the sample batch.</p></div>
            </div>
            <div className="panel-heading-actions">
              <button className="button button-quiet button-small" onClick={downloadSample}><Download size={14} /> Sample CSV</button>
              <button className="button button-outline button-small" onClick={loadDemoData}><Sparkles size={14} /> Load 10 demo products</button>
            </div>
          </div>
          <div className={`drop-zone ${isDragging ? "drop-zone-active" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
          >
            <input ref={csvPicker} type="file" accept=".csv,text/csv" className="visually-hidden" onChange={onCsvChange} />
            <div className="drop-icon"><FileSpreadsheet size={22} /></div>
            <div className="drop-copy"><strong>Drop your CSV here</strong><span>or choose a file from your device · .csv files only</span></div>
            <button className="button button-secondary" onClick={() => csvPicker.current?.click()}><Upload size={15} /> Choose CSV</button>
          </div>
          <div className="image-row">
            <input ref={imagePicker} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="visually-hidden" onChange={(event) => { void addImages(event.target.files); event.target.value = ""; }} />
            <div className="image-copy"><span className="image-icon"><ImagePlus size={16} /></span><span><strong>Optional local images</strong><small>Never uploaded or sent to a cloud bucket. Filenames beginning with a SKU auto-match.</small></span></div>
            <div className="image-actions">{images.length > 0 && <span>{images.length} files · {matchedImageCount} matched</span>}<button className="button button-quiet button-small" onClick={() => imagePicker.current?.click()}><Plus size={14} /> Add images</button></div>
          </div>
          {headers.length > 0 && <div className="file-loaded"><CheckCircle2 size={15} /><span>CSV ready · {rawRows.length} rows · {headers.length} columns</span></div>}
          <div className="step-actions">
            <span>{hasCsvRows ? `${rawRows.length} rows ready to map.` : products.length > 0 ? "Your saved listings are ready to review." : "Choose a CSV or load demo products to continue."}</span>
            <button className="button button-primary button-small" type="button" onClick={continueFromImport} disabled={!hasCsvRows && products.length === 0}>
              {hasCsvRows ? "Continue to mapping" : "Continue to review"} <ArrowRight size={14} />
            </button>
          </div>
        </section>}

        {activeStep === 2 && <section className="panel mapping-panel panel-focused">
          <div className="panel-heading">
            <div className="panel-title-wrap">
              <span className="panel-index">02</span>
              <div><h2>Match your columns</h2><p>We made a best guess. Adjust anything that needs a different home.</p></div>
            </div>
            {headers.length > 0 && <span className="mapping-count">{Object.values(mapping).filter(Boolean).length} of {CSV_FIELDS.length} mapped</span>}
          </div>
          {headers.length === 0 ? (
            <div className="empty-inline"><FileSpreadsheet size={18} /><span>{products.length > 0 ? "Your saved listings are already mapped. Continue to review them." : "Import a CSV to match its columns to listing fields."}</span><button className="text-button" onClick={() => setActiveStep(products.length > 0 ? 3 : 1)}>{products.length > 0 ? "Continue to review" : "Go to import"} <ArrowRight size={13} /></button></div>
          ) : (
            <>
              <div className="mapping-grid">
                {CSV_FIELDS.map((field) => (
                  <label className="mapping-item" key={field}>
                    <span>
                      {CSV_FIELD_LABELS[field]}
                      {["title", "description", "price", "quantity"].includes(field) ||
                      (field === "sku" &&
                        (activeDestination === "etsy_fast_copy" ||
                          activeDestination === "etsy_api")) ? (
                        <i>required</i>
                      ) : field === "sku" && activeDestination === "woocommerce_csv" ? (
                        <i>recommended</i>
                      ) : null}
                    </span>
                    <span className="select-wrap"><select value={mapping[field]} onChange={(event) => saveMapping({ ...mapping, [field]: event.target.value })}>
                      <option value="">Skip column</option>
                      {headers.map((header) => <option value={header} key={`${field}-${header}`}>{header}</option>)}
                    </select><ChevronDown size={14} /></span>
                  </label>
                ))}
              </div>
              <div className="mapping-footer"><button className="button button-quiet button-small" type="button" onClick={() => setActiveStep(1)}><ArrowLeft size={14} /> Back</button><span>Unmapped fields can be fixed during review. New listings default to draft.</span><button className="button button-primary button-small" onClick={applyCsvMapping}>Stage rows & review <ArrowRight size={14} /></button></div>
            </>
          )}
        </section>}

        {activeStep === 3 && <section className="panel review-panel panel-focused">
          <div className="panel-heading review-heading">
            <div className="panel-title-wrap">
              <span className="panel-index">03</span>
              <div><h2>Review for {DESTINATIONS[activeDestination].label}</h2><p>Catch destination-specific issues, make quick edits, and keep everything in draft by default.</p></div>
            </div>
            <div className="review-summary">
              <span className="summary-ready"><CheckCircle2 size={14} /> {readyProducts.length} eligible</span>
              <span className="summary-warning"><CircleHelp size={14} /> {warningCount} warnings</span>
              <span className="summary-error"><AlertCircle size={14} /> {errorCount} errors</span>
            </div>
          </div>

          <div className="review-toolbar">
            <div className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title or SKU" aria-label="Search title or SKU" /></div>
            <div className="filter-control"><Filter size={14} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)} aria-label="Filter by status"><option value="all">All listings</option><option value="ready">Ready</option><option value="warnings">Warnings</option><option value="errors">Errors only</option></select><ChevronDown size={13} /></div>
            <span className="toolbar-spacer" />
            <span className="autosave"><span />{!hydrated ? "Restoring local session" : storageReady ? "Auto-saved locally" : "Local saving unavailable"}</span>
          </div>

          {selectedIds.length > 0 && (
            <div className="bulk-toolbar">
              <div className="bulk-selection"><span className="selected-count">{selectedIds.length}</span><strong>selected</strong></div>
              <div className="bulk-group bulk-state">
                <select
                  value={bulkTargetState}
                  onChange={(event) => {
                    const targetState = event.target.value as "draft" | "active";
                    setBulkTargetState(targetState);
                    setBulkActiveConfirmed(false);
                  }}
                  aria-label="Bulk listing state"
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                </select>
                <button className="bulk-apply" onClick={setSelectedTargetState} disabled={bulkTargetState === "active" && !bulkActiveConfirmed}>Set state</button>
              </div>
              <div className="bulk-group"><select value={bulkTagMode} onChange={(event) => setBulkTagMode(event.target.value as "append" | "replace")} aria-label="Tag operation"><option value="append">Append tags</option><option value="replace">Replace tags</option></select><input value={bulkTags} onChange={(event) => setBulkTags(event.target.value)} placeholder="tags, comma-separated" aria-label="Bulk tags" /></div>
              <button className="bulk-apply" onClick={() => applyBulkEdit("tags")}>Apply tags</button>
              <div className="bulk-group bulk-price"><input type="number" step="0.01" value={priceAdjustment} onChange={(event) => setPriceAdjustment(event.target.value)} placeholder="0.00" aria-label="Price adjustment" /><select value={priceMode} onChange={(event) => setPriceMode(event.target.value as "flat" | "percent")} aria-label="Price adjustment type"><option value="flat">+ flat</option><option value="percent">+ %</option></select></div>
              <button className="bulk-apply" onClick={() => applyBulkEdit("price")}>Adjust price</button>
              <div className="bulk-group bulk-shipping"><input value={shippingProfile} onChange={(event) => setShippingProfile(event.target.value)} placeholder="Shipping profile" aria-label="Bulk shipping profile" /></div>
              <button className="bulk-apply" onClick={() => applyBulkEdit("shipping")}>Set shipping</button>
              <div className="bulk-group bulk-shipping"><input value={bulkCategory} onChange={(event) => setBulkCategory(event.target.value)} placeholder="Category" aria-label="Bulk category" /></div>
              <button className="bulk-apply" onClick={() => applyBulkEdit("category")}>Set category</button>
              <button className="bulk-close" aria-label="Clear selection" onClick={() => setSelectedIds([])}><X size={15} /></button>
              {bulkTargetState === "active" && (
                <div className="bulk-active-warning">
                  <ShieldAlert size={14} />
                  <span>Active products may be published on import. Confirm before changing the selected rows.</span>
                  <label><input type="checkbox" checked={bulkActiveConfirmed} onChange={(event) => setBulkActiveConfirmed(event.target.checked)} /> I reviewed this change</label>
                </div>
              )}
            </div>
          )}

          <div className="table-scroll">
            <table className="listing-table">
              <thead><tr>
                <th className="check-col"><input type="checkbox" checked={visibleProducts.length > 0 && visibleProducts.every((product) => selectedIds.includes(product.id))} onChange={selectVisible} aria-label="Select all visible listings" /></th>
                <th>Listing</th><th>Price</th><th>Qty</th><th>Tags</th><th>State</th><th>Validation</th><th>Destination check</th>
              </tr></thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const validation = rowValidations[product.id];
                  return <tr key={product.id}>
                    <td className="check-col"><input type="checkbox" checked={selectedIds.includes(product.id)} onChange={() => toggleSelected(product.id)} aria-label={`Select ${product.listing.sku}`} /></td>
                    <td className="listing-cell"><div className="listing-thumb">{product.listing.title.slice(0, 1).toUpperCase() || "?"}</div><div className="listing-cell-copy"><input className="inline-title" value={product.listing.title} onChange={(event) => updateProduct(product.id, (current) => ({ ...current, listing: { ...current.listing, title: event.target.value } }))} aria-label={`${product.listing.sku} title`} /><span>{product.listing.sku}{matchedImagesById[product.id]?.length > 0 && <span className="image-match"><FileImage size={11} /> image</span>}</span>{validation.issues.length > 0 && <small className={validation.status === "error" ? "row-hint hint-error" : "row-hint"}>{validation.errors[0]?.message ?? validation.warnings[0]?.message}</small>}</div></td>
                    <td><div className="table-input-wrap"><span>$</span><input type="number" min="0" step="0.01" value={Number.isFinite(product.listing.price) ? product.listing.price : ""} onChange={(event) => updateProduct(product.id, (current) => ({ ...current, listing: { ...current.listing, price: event.target.value === "" ? Number.NaN : Number(event.target.value) } }))} aria-label={`${product.listing.sku} price`} /></div></td>
                    <td><input className="quantity-input" type="number" min="0" step="1" value={Number.isFinite(product.listing.quantity) ? product.listing.quantity : ""} onChange={(event) => updateProduct(product.id, (current) => ({ ...current, listing: { ...current.listing, quantity: event.target.value === "" ? Number.NaN : Number(event.target.value) } }))} aria-label={`${product.listing.sku} quantity`} /></td>
                    <td><input className="tags-input" value={product.listing.tags.join(", ")} onChange={(event) => updateProduct(product.id, (current) => ({ ...current, listing: { ...current.listing, tags: splitList(event.target.value) } }))} aria-label={`${product.listing.sku} tags`} /></td>
                    <td><span className="state-select-wrap"><select value={product.listing.targetState} onChange={(event) => { const targetState = event.target.value as "draft" | "active"; updateProduct(product.id, (current) => ({ ...current, listing: { ...current.listing, targetState } })); if (targetState === "active") setActiveConfirmed(false); }} aria-label={`${product.listing.sku} state`}><option value="draft">Draft</option><option value="active">Active</option></select><ChevronDown size={12} /></span></td>
                    <td><span className={`status-badge status-${validation.status}`}>{validation.status === "ready" ? <CheckCircle2 size={13} /> : validation.status === "warning" ? <CircleHelp size={13} /> : <AlertCircle size={13} />}{validation.status === "ready" ? "Ready" : validation.status === "warning" ? "Warning" : "Error"}</span>{product.uploadResult && <small className={`upload-row-result ${product.uploadResult.success ? "result-success" : "result-failure"}`}>{product.uploadResult.success ? "Uploaded" : "Failed"}</small>}</td>
                    <td className="destination-helper-cell">{destinationHelper(product)}</td>
                  </tr>;
                })}
                {visibleProducts.length === 0 && (
                  <tr><td colSpan={8}><div className="table-empty">{!hydrated ? <><LoaderCircle size={20} /><strong>Restoring your local session…</strong><span>Your listings stay on this device.</span></> : products.length === 0 ? <><FileSpreadsheet size={20} /><strong>Your staging table is waiting.</strong><span>Import a CSV or load demo data to get started.</span></> : <><Search size={19} /><strong>No listings match this view.</strong><span>Try a different search or status filter.</span></>}</div></td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="preset-area">
            <div className="preset-heading"><Sparkles size={15} /><div><strong>Reusable snippets</strong><span>Keep common tags, shipping, and description footers one click away.</span></div></div>
            <div className="preset-controls">
              <select value={activePresetId} onChange={(event) => setActivePresetId(event.target.value)} aria-label="Choose a saved preset"><option value="">Choose a preset…</option>{presets.map((preset) => <option value={preset.id} key={preset.id}>{preset.name}</option>)}</select>
              <button className="button button-secondary button-small" onClick={applyPreset} disabled={presets.length === 0}><Check size={13} /> Apply to {selectedIds.length ? "selected" : "all"}</button>
              <span className="preset-divider" />
              <input value={presetName} onChange={(event) => setPresetName(event.target.value)} placeholder="Preset name" aria-label="Preset name" />
              <input value={presetTags} onChange={(event) => setPresetTags(event.target.value)} placeholder="Common tags" aria-label="Preset tags" />
              <input value={presetShipping} onChange={(event) => setPresetShipping(event.target.value)} placeholder="Shipping profile" aria-label="Preset shipping profile" />
              <input value={presetFooter} onChange={(event) => setPresetFooter(event.target.value)} placeholder="Description footer" aria-label="Preset description footer" />
              <button className="button button-quiet button-small" onClick={savePreset}><Plus size={13} /> Save preset</button>
            </div>
          </div>
          <div className="step-actions">
            <button className="button button-quiet button-small" type="button" onClick={() => setActiveStep(hasCsvRows ? 2 : 1)}><ArrowLeft size={14} /> Back</button>
            <span>{readyProducts.length > 0 ? `${readyProducts.length} row${readyProducts.length === 1 ? "" : "s"} eligible for ${DESTINATIONS[activeDestination].label}.` : "Review the destination steps or fix validation errors above."}</span>
            <button className="button button-primary button-small" type="button" onClick={() => setActiveStep(4)}>Continue to destination <ArrowRight size={14} /></button>
          </div>
        </section>}

        {activeStep === 4 && <section className="panel queue-panel panel-focused">
          <div className="panel-heading">
            <div className="panel-title-wrap">
              <span className="panel-index">04</span>
              <div><h2>{DESTINATIONS[activeDestination].label}</h2><p>{DESTINATIONS[activeDestination].description}</p></div>
            </div>
            {products.length > 0 && <span className="queue-eligible"><CheckCircle2 size={14} /> {readyProducts.length} of {products.length} eligible</span>}
          </div>
          <DestinationActionPanel
            destinationId={activeDestination}
            products={products}
            validations={rowValidations}
            matchedImagesById={matchedImagesById}
            onMarkListed={markFastCopyListed}
            onSelectDestination={selectDestination}
          />

          {mockQueueEnabled && (
            <section className="mock-queue-panel" aria-label="Development mock queue">
              <div className="mock-queue-divider">
                <span>DEV / MOCK MODE ONLY</span>
                <p>This queue simulates uploads. It never creates Etsy listings.</p>
              </div>
              <div className="queue-content">
                <div className="queue-warning"><ShieldAlert size={18} /><div><strong>Create as Draft is the safe default.</strong><span>Active listings may publish publicly after a real integration is available. Review every field before testing the mock queue.</span></div></div>
              {activeListings > 0 && <div className="active-confirm"><label><input type="checkbox" checked={activeConfirmed} onChange={(event) => setActiveConfirmed(event.target.checked)} /> I reviewed the {activeListings} active listing{activeListings === 1 ? "" : "s"} and understand they may publish live if published through a marketplace.</label></div>}
              <div className="queue-controls">
                <label className="delay-field"><span>Delay between requests</span><input type="number" min="0" max="60000" step="250" value={requestDelay} onChange={(event) => setRequestDelay(Math.max(0, Number(event.target.value)))} /><small>ms</small></label>
                <div className="queue-actions">
                  {!queueRunning ? <button className="button button-primary" onClick={() => startQueue(false)} disabled={readyProducts.length === 0}><Play size={15} /> Start mock queue</button> : <>
                    <button className="button button-outline" onClick={togglePause}>{queuePaused ? <Play size={14} /> : <Pause size={14} />}{queuePaused ? "Resume" : "Pause"}</button>
                    <button className="button button-quiet" onClick={cancelQueue}><X size={14} /> Cancel</button>
                  </>}
                  <button className="button button-secondary" onClick={() => startQueue(true)} disabled={queueRunning || failedProducts.length === 0}><RotateCcw size={14} /> Retry failed only{failedProducts.length > 0 ? ` (${failedProducts.length})` : ""}</button>
                  <button className="button button-quiet" onClick={exportResults} disabled={!products.some((product) => product.uploadResult)}><Download size={14} /> Export results</button>
                  </div>
              </div>
              {(queueRunning || queueProgress.total > 0) && <div className="queue-progress-wrap"><div className="queue-progress-label"><span>{queueRunning ? queuePaused ? "Queue paused" : "Queue running" : "Last queue run"}</span><span>{queueProgress.completed} / {queueProgress.total}</span></div><div className="queue-progress"><span style={{ width: `${queueProgress.total ? (queueProgress.completed / queueProgress.total) * 100 : 0}%` }} /></div></div>}
              <div className="queue-result-list">
                {products.filter((product) => product.uploadResult).length > 0 ? products.filter((product) => product.uploadResult).map((product) => <div className="queue-result-row" key={`result-${product.id}`}><span className={product.uploadResult?.success ? "result-dot success-dot" : "result-dot failure-dot"} /> <strong>{product.listing.sku}</strong><span>{queueStatus(product)}</span></div>) : <div className="queue-empty"><span className="queue-empty-icon"><Upload size={18} /></span><span><strong>No upload results yet.</strong><small>Your validated listings will appear here as the queue runs.</small></span></div>}
              </div>
              <p className="queue-footnote"><CircleHelp size={13} /> Mock mode simulates 400–900ms latency and occasional retryable failures. A SKU containing “FAIL” always fails to help you test recovery.</p>
            </div>
            </section>
          )}
          <div className="step-actions step-actions-back">
            <button className="button button-quiet button-small" type="button" onClick={() => setActiveStep(3)} disabled={queueRunning}><ArrowLeft size={14} /> Back to review</button>
          </div>
        </section>}

        <footer className="workspace-footer"><span><span className="local-dot" /> Local-first workspace</span><span>Staged rows and local images are saved in this browser.</span></footer>
      </div>
      {toast && <div className="toast-message" role="status"><CheckCircle2 size={16} />{toast}<button onClick={() => setToast("")} aria-label="Dismiss"><X size={14} /></button></div>}
      {queueRunning && <div className="queue-live-indicator"><LoaderCircle size={14} /> {queuePaused ? "Queue paused" : "Queue running"}</div>}
    </main>
  );
}
