import { menu as data, shop, stockPhotos as stock } from "@/shops/current";

export type Size = {
  id: string;
  label: string;
  price: number;
  /** How many flavours this size takes, for products with `flavorList`. */
  maxFlavors?: number;
  /** A photo of this size, for products listed once per size. Falls back to the product's. */
  image?: string;
};

export type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  sizes: Size[];
  image: string | null;
  /** Key in `shop.flavorLists`: the customer picks flavours for this product. */
  flavorList?: string;
  /** Another version of the product with this id (sin TACC): not listed apart, picked inside its flavour sheet. */
  variantOf?: number;
  /** Name of this version in the sheet's switch, e.g. "Clásico" or "Sin TACC". */
  variantLabel?: string;
  /** A line under the title of the product's category. */
  sectionNote?: string;
  /** True when `image` is an illustrative stock photo, not the shop's own. */
  isStockImage: boolean;
};

export type Category = { id: string; name: string; products: Product[] };

export type Review = { author: string; rating: number; text: string; when: string };

export type StockPhoto = { src: string; title: string; author: string; license: string; source: string };

// Openly licensed photos (Wikimedia Commons) for products the shop has no photo of.
// Kept apart from menu.json so re-importing the menu doesn't wipe them.
export const stockPhotos: Record<string, StockPhoto> = stock;

type RawCategory = Omit<Category, "products"> & { products: Omit<Product, "isStockImage">[] };

function withStockImages(categories: RawCategory[]): Category[] {
  return categories
    .map((c) => ({
      ...c,
      products: c.products
        .map((p) => {
          const fallback = p.image ? undefined : stockPhotos[p.id];
          return { ...p, image: p.image ?? fallback?.src ?? null, isStockImage: Boolean(fallback) };
        })
        .filter((p) => p.image || !shop.hideProductsWithoutPhoto),
    }))
    .filter((c) => c.products.length > 0);
}

type MenuFile = { salon: RawCategory[]; takeaway: RawCategory[]; rating: number | null; reviews: Review[] };
const file = data as MenuFile;

export const salonMenu: Category[] = withStockImages(file.salon);
export const takeawayMenu: Category[] = withStockImages(file.takeaway);
/** Everything the shop sells, for the staff's Caja (ids are unique across both menus). */
export const posMenu: Category[] = [...salonMenu, ...takeawayMenu];
export const rating: number | null = shop.googleRating ?? file.rating;
export const reviews: Review[] = file.reviews;

/** The flavours a product offers, grouped, or null for a product with none to pick. */
export function flavorGroups(product: Product) {
  return (product.flavorList && shop.flavorLists?.[product.flavorList]) || null;
}

/** A valid pick: 1 to the size's maximum, no repeats, all from the product's list. Nothing for other products. */
export function validFlavors(product: Product, size: Size, flavors: string[]) {
  const groups = flavorGroups(product);
  if (!groups) return flavors.length === 0;
  const offered = new Set(groups.flatMap((g) => g.flavors));
  return (
    flavors.length >= 1 &&
    flavors.length <= (size.maxFlavors ?? 1) &&
    new Set(flavors).size === flavors.length &&
    flavors.every((f) => offered.has(f))
  );
}

const takeawayById = new Map(takeawayMenu.flatMap((c) => c.products).map((p) => [p.id, p]));

export function findTakeawayProduct(id: number) {
  return takeawayById.get(id);
}

/** The versions of a product that can be switched between, the listed one first. Just itself when it has none. */
export function variantsOf(product: Product): Product[] {
  const baseId = product.variantOf ?? product.id;
  const base = takeawayById.get(baseId) ?? product;
  return [base, ...[...takeawayById.values()].filter((p) => p.variantOf === baseId)];
}

/** Slug used for in-page category anchors. */
export function categorySlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const ars = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export function formatPrice(value: number) {
  return ars.format(value);
}
