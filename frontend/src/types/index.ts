export type RoleName = 'admin' | 'manager' | 'supervisor' | 'cashier' | 'kitchen' | 'customer';

export type OrderType = 'dine_in' | 'takeaway';

export type OrderStatus = 'pending' | 'received' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export type InventoryType = 'live' | 'stock';

export type PaymentMethod = 'cash' | 'card' | 'upi' | 'pine_labs';

export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface User {
  id: number;
  email: string;
  username: string;
  full_name: string;
  role_name: RoleName;
  is_active: boolean;
  phone?: string;
  employee_code?: string;
  date_of_birth?: string;
  is_dob_verified?: boolean;
  student_id_number?: string;
  is_student_verified?: boolean;
  current_streak_days?: number;
  streak_reward_available?: boolean;
  loyalty_points?: number;
}

export interface Variant {
  id: number;
  name: string;
  price_adjustment: number;
}

export interface Addon {
  id: number;
  name: string;
  price: number;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  display_order: number;
  is_active: boolean;
}

export interface MenuItem {
  id: number;
  category_id: number;
  category_name?: string;
  name: string;
  description?: string;
  base_price: number;
  image_url?: string;
  prep_time_minutes: number;
  inventory_type: InventoryType;
  is_available: boolean;
  is_featured: boolean;
  cgst_rate?: number;
  sgst_rate?: number;
  live_stock_status?: boolean;
  current_stock?: number;
  variants: Variant[];
  addons: Addon[];
}


export interface LiveInventory {
  id: number;
  menu_item_id: number;
  item_name: string;
  is_in_stock: boolean;
  last_updated: string;
}

export interface StockInventory {
  id: number;
  menu_item_id: number;
  item_name: string;
  opening_stock: number;
  current_stock: number;
  sold_quantity: number;
  wastage_quantity: number;
  minimum_stock: number;
  unit: string;
  last_updated: string;
}

export interface OrderItemAddon {
  id: number;
  addon_name: string;
  price: number;
}

export interface OrderItem {
  id: number;
  menu_item_id: number;
  item_name: string;
  variant_name?: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  notes?: string;
  addons: OrderItemAddon[];
}

export interface Payment {
  id: number;
  amount: number;
  payment_method: PaymentMethod;
  transaction_ref?: string;
  status: PaymentStatus;
  created_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  order_type: OrderType;
  table_number?: string;
  status: OrderStatus;
  total_amount: number;
  discount_amount: number;
  coupon_code?: string;
  tax_amount: number;
  final_amount: number;
  payment_status: PaymentStatus;
  customer_name?: string;
  customer_phone?: string;
  notes?: string;
  pending_expires_at?: string;
  claim_code?: string;
  is_claimed?: boolean;
  claim_expires_at?: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  payments: Payment[];
}

export interface CartItem {
  menuItem: MenuItem;
  selectedVariant?: Variant;
  selectedAddons: Addon[];
  quantity: number;
  notes?: string;
}

export interface DashboardReport {
  today_sales: number;
  weekly_sales: number;
  monthly_sales: number;
  today_orders_count: number;
  completed_orders_count: number;
  pending_orders_count: number;
  cancelled_orders_count: number;
  average_order_value: number;
  top_selling_items: { name: string; quantity: number }[];
  least_selling_items: { name: string; quantity: number }[];
  sales_by_category: { category: string; sales: number }[];
  payment_methods_summary: { method: string; amount: number }[];
  total_wastage_count: number;
  low_stock_items_count: number;
}

export interface ShopSettings {
  id: number;
  shop_name: string;
  tagline?: string;
  address?: string;
  phone?: string;
  gstin?: string;
  cgst_percentage: number;
  sgst_percentage: number;
  tax_percentage: number;
  max_birthday_discount_percentage?: number;
  footer_text?: string;
  updated_at: string;
}
