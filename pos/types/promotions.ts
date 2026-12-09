export type PromotionScope = 'bill' | 'product' | 'bogo' | 'combo';
export type DiscountType = 'PERCENTAGE' | 'FLAT' | 'BOGO' | 'COMBO';

export interface PromotionProduct {
  id: string;
  promotion_id: string;
  product_id: number;
  discount_price?: number | null;
  role: 'target' | 'trigger' | 'reward' | 'combo_item';
  quantity: number;
  product?: {
    id: number;
    name: string;
    price: number | string;
    sku?: string;
  };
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
  max_discount_amount?: number | null;
  validity_hours: string;
  applicable_channels: string[];
  start_date: string;
  end_date?: string | null;
  is_active: boolean;
  redemptions_count: number;
  total_discount_given: number;
  trigger_product_id?: number | null;
  reward_product_id?: number | null;
  reward_quantity?: number;
  bundle_price?: number | null;
  promotion_products?: PromotionProduct[];
}

export interface ProductPromoInfo {
  isPromo: boolean;
  discountPrice: number;
  originalPrice: number;
  savings: number;
  badgeLabel: string;
  promoCode: string;
  promoName: string;
  scope: PromotionScope;
}

export interface BogoPromoInfo {
  isBogoTrigger: boolean;
  rewardProductId: number;
  rewardQuantity: number;
  promoName: string;
  promoCode: string;
}

