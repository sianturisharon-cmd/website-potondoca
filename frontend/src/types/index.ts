export type Role = 'OWNER' | 'KASIR' | 'CUSTOMER';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: Role;
  isActive: boolean;
}

export interface AuthTokens {
  accessToken: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: { field: string; message: string }[];
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type OrderStatus =
  | 'MENUNGGU'
  | 'DITERIMA'
  | 'DIPROSES'
  | 'SIAP'
  | 'SELESAI'
  | 'DIBATALKAN';

export type OrderType = 'APP' | 'MANUAL';
export type PaymentStatus = 'MENUNGGU' | 'DIKONFIRMASI' | 'DITOLAK';
export type PaymentMethod = 'TUNAI' | 'TRANSFER' | 'QRIS' | 'MIDTRANS';
export type TableStatus = 'TERSEDIA' | 'TERISI';
export type StockStatus = 'TERSEDIA' | 'MENIPIS' | 'HABIS';
export type PromoType = 'PERCENTAGE' | 'FIXED_AMOUNT';
export type PromoScope = 'ALL' | 'CATEGORY' | 'MENU';

export interface Promo {
  id: string;
  name: string;
  description?: string;
  code?: string;
  type: PromoType;
  value: number;
  minOrder?: number;
  maxDiscount?: number;
  scope: PromoScope;
  categoryId?: string;
  category?: { id: string; name: string };
  menuId?: string;
  menu?: { id: string; name: string };
  nameStartsWith?: string;
  dayOfWeek?: string;
  timeStart?: string;
  timeEnd?: string;
  startDate: string;
  endDate: string;
  usageLimit?: number;
  perCustomerLimit?: number;
  usageCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromoValidationResult {
  promoId: string;
  promoName: string;
  discountAmount: number;
  type: string;
  value: number;
}

export interface PromoUsage {
  id: string;
  promoId: string;
  promo: { id: string; name: string; type: string; value: number };
  orderId: string;
  userPhone: string;
  discountAmount: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  createdAt: string;
}

export interface MenuVariant {
  id: string;
  menuId: string;
  name: string;
  price: number;
  isActive: boolean;
}

export interface Menu {
  id: string;
  categoryId: string;
  category: Category;
  name: string;
  description?: string;
  image?: string;
  basePrice: number;
  isAvailable: boolean;
  variants: MenuVariant[];
  createdAt: string;
}

export interface Table {
  id: string;
  number: number;
  status: TableStatus;
}

export interface OrderItem {
  id: string;
  menuId: string;
  menu: Menu;
  variantId?: string;
  variant?: MenuVariant;
  quantity: number;
  price: number;
  notes?: string;
}

export interface Order {
  id: string;
  userId?: string;
  customerName: string;
  tableId?: string;
  table?: Table;
  type: OrderType;
  status: OrderStatus;
  notes?: string;
  totalAmount: number;
  discountAmount: number;
  items: OrderItem[];
  payment?: Payment;
  promoUsage?: PromoUsage;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  snapToken?: string;
  transactionId?: string;
  proofImage?: string;
  confirmedAt?: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
}

export interface Stock {
  id: string;
  ingredientId: string;
  ingredient: Ingredient;
  quantity: number;
  minQuantity: number;
  status: StockStatus;
}

export interface CartItem {
  menuId: string;
  menu: Menu;
  variantId?: string;
  variant?: MenuVariant;
  quantity: number;
  notes?: string;
  price: number;
}
