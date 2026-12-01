// ─── Seller Products ──────────────────────────────────────────────────────────
// Every product a store has listed on Retwho — `GET /admin/seller-products`.
// Read-only: the stores own their catalogues.

export type SellerType = "wholesaler" | "retailer";
export type SellerProductStatus =
  | "draft"
  | "active"
  | "inactive"
  | "out_of_stock";
export type StockState =
  | "in_stock"
  | "low_stock"
  | "out_of_stock"
  | "untracked";

export interface SellerProduct {
  _id: string;
  sellerType: SellerType;
  shopId: string;
  shop?: {
    _id: string;
    companyName: string;
    dbaName?: string;
    businessType: SellerType;
    city?: string;
    state?: string;
    status?: string;
    adminStatus?: "active" | "suspended";
  };
  name: string;
  image?: { url: string; publicId: string };
  tags?: string[];
  upc?: string;
  caseUpc?: string;
  sku?: string;
  status: SellerProductStatus;
  unit?: "pcs" | "case" | string;
  qtyPerCase?: number;
  departmentName?: string;
  costPrice: number;
  /** What the store sells at — a wholesaler's tier-1 price. */
  price: number;
  /** Wholesalers only: all six tiers. */
  priceTiers?: Record<string, { prices: number; isManual?: boolean }>;
  stock: number | null;
  reservedStock: number;
  lowStockAlert: number;
  trackInventory: boolean;
  stockState: StockState;
  expirationDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SellerProductQuery {
  page?: number;
  limit?: number;
  searchTerm?: string;
  sellerType?: SellerType;
  shopId?: string;
  status?: SellerProductStatus;
  stockState?: StockState;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface SellerProductListMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface SellerProductListResult {
  products: SellerProduct[];
  meta: SellerProductListMeta;
}

export interface SellerProductStats {
  totalProducts: number;
  wholesalerProducts: number;
  retailerProducts: number;
  activeProducts: number;
  draftProducts: number;
  outOfStock: number;
  lowStock: number;
  sellersWithProducts: number;
}
