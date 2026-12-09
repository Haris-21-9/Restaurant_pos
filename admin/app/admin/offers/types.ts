export type DiscountType = 'PERCENTAGE' | 'FLAT' | 'BOGO' | 'FREE_DELIVERY' | 'COMBO';

export type PromotionScope = 'bill' | 'product' | 'bogo' | 'combo';

export type OfferFilterType = 'all' | 'active' | 'percentage' | 'flat' | 'bogo' | 'expired';

export interface ProductItem {
  id: number;
  name: string;
  price: number;
  sku?: string;
  category_id?: number;
  category_name?: string;
  image_url?: string | null;
  description?: string | null;
  is_raw_ingredient?: boolean;
  is_recipe?: boolean;
}

export interface PromotionProduct {
  id?: string;
  promotion_id?: string;
  product_id: number;
  discount_price?: number | null;
  role: 'target' | 'trigger' | 'reward' | 'combo_item';
  quantity: number;
  product?: ProductItem;
}

export interface Promotion {
  id: string;
  name: string;
  code: string;
  description: string;
  scope: PromotionScope;
  discount_type: DiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  validity_hours: string;
  applicable_channels: string[]; // e.g. ['dine_in', 'takeaway', 'delivery']
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  redemptions_count: number;
  total_discount_given: number;
  trigger_product_id?: number | null;
  reward_product_id?: number | null;
  reward_quantity?: number;
  bundle_price?: number | null;
  promotion_products?: PromotionProduct[];
  created_at?: string;
  updated_at?: string;
}

export interface CreateOfferInput {
  id?: string;
  name: string;
  code: string;
  description: string;
  scope: PromotionScope;
  discount_type: DiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  validity_hours: string;
  applicable_channels: string[];
  start_date: string;
  end_date: string | null;
  is_active?: boolean;
  // Scope-specific fields:
  target_product_id?: number;
  target_discount_price?: number;
  trigger_product_id?: number;
  reward_product_id?: number;
  reward_quantity?: number;
  combo_product_ids?: number[];
  bundle_price?: number;
}

export interface OfferStats {
  activeCount: number;
  totalRedemptions: number;
  totalDiscountSaved: number;
  totalDeals: number;
}
