export type ProductRow = {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  categoryId: number | null;
  categoryName: string | null;
  categoryColor: string | null;
  supplierId: number | null;
  supplierName: string | null;
  unit: string;
  costCents: number;
  priceCents: number;
  stock: number;
  minStock: number;
  location: string | null;
  image: string | null;
  active: boolean;
};

export type CategoryRow = {
  id: number;
  name: string;
  description: string | null;
  color: string;
};

export type SupplierRow = {
  id: number;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
};

export type SaleItemRow = {
  id: number;
  productId: number | null;
  productName: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  unitCostCents: number;
  lineTotalCents: number;
  lineCostCents: number;
};

export type SaleRow = {
  id: number;
  folio: string;
  customerName: string | null;
  paymentMethod: string;
  subtotalCents: number;
  discountCents: number;
  surchargePercent: number;
  surchargeCents: number;
  totalCents: number;
  costCents: number;
  profitCents: number;
  note: string | null;
  soldAt: string;
  sellerName: string | null;
  itemCount: number;
  items?: SaleItemRow[];
};

export type MovementRow = {
  id: number;
  productId: number | null;
  productName: string;
  type: string;
  quantity: number;
  unitCostCents: number;
  reference: string | null;
  note: string | null;
  createdAt: string;
};

export const CATEGORY_COLORS = [
  "emerald",
  "sky",
  "amber",
  "rose",
  "violet",
  "indigo",
  "slate",
] as const;

export const COLOR_CLASSES: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-300",
};

export const COLOR_DOTS: Record<string, string> = {
  emerald: "#10b981",
  sky: "#0ea5e9",
  amber: "#f59e0b",
  rose: "#f43f5e",
  violet: "#8b5cf6",
  indigo: "#6366f1",
  slate: "#64748b",
};
