'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Promotion, ProductPromoInfo, BogoPromoInfo } from '@/types/promotions';
import { toast } from 'sonner';

interface PromotionsContextType {
  promotions: Promotion[];
  isLoading: boolean;
  refreshPromotions: () => Promise<void>;
  getPromoForProduct: (productId: number, basePrice?: number) => ProductPromoInfo | null;
  getBogoForProduct: (productId: number) => BogoPromoInfo | null;
  applyPromoCode: (
    code: string,
    subtotal: number
  ) => {
    valid: boolean;
    discountPercent?: number;
    discountAmount?: number;
    promo?: Promotion;
    message: string;
  };
  checkAutoBillDiscount: (subtotal: number) => Promotion | null;
}

const PromotionsContext = createContext<PromotionsContextType | undefined>(undefined);

export function PromotionsProvider({ children }: { children: React.ReactNode }) {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);

  const fetchPromotions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('promotions')
        .select('*, promotion_products(*, product:products(*))')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Failed to fetch promotions for POS:', error);
      } else if (data) {
        setPromotions(data as Promotion[]);
      }
    } catch (err) {
      console.error('Error in fetchPromotions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  // Initial load and live Realtime sync
  useEffect(() => {
    fetchPromotions();

    const channel = supabase
      .channel('pos_promotions_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'promotions' },
        (payload: { eventType?: string }) => {
          console.log('[POS Realtime] Promotion changed:', payload.eventType);
          fetchPromotions();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'promotion_products' },
        (payload: { eventType?: string }) => {
          console.log('[POS Realtime] Promotion product changed:', payload.eventType);
          fetchPromotions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPromotions, supabase]);

  // Helper: check if a specific product has an active menu deal
  const getPromoForProduct = useCallback(
    (productId: number, basePrice?: number): ProductPromoInfo | null => {
      const prodNum = Number(productId);
      for (const promo of promotions) {
        if (!promo.is_active) continue;

        // Check date validity
        const now = new Date();
        if (promo.start_date && new Date(promo.start_date) > now) continue;
        if (promo.end_date && new Date(promo.end_date) < now) continue;

        if (promo.scope === 'product') {
          // Check target_product_id or promotion_products target
          const isTarget =
            promo.trigger_product_id === prodNum ||
            promo.promotion_products?.some(
              (pp) => Number(pp.product_id) === prodNum && pp.role === 'target'
            );

          if (isTarget) {
            const pp = promo.promotion_products?.find(
              (p) => Number(p.product_id) === prodNum && p.role === 'target'
            );
            const original = basePrice ?? Number(pp?.product?.price) ?? 0;
            let discountPrice = original;

            if (pp?.discount_price != null && pp.discount_price > 0) {
              discountPrice = Number(pp.discount_price);
            } else if (promo.discount_type === 'PERCENTAGE') {
              discountPrice = Math.round(original * (1 - promo.discount_value / 100));
            } else if (promo.discount_type === 'FLAT') {
              discountPrice = Math.max(0, original - promo.discount_value);
            }

            const savings = Math.max(0, original - discountPrice);
            const badgeLabel =
              promo.discount_type === 'PERCENTAGE'
                ? `${promo.discount_value}% OFF`
                : `Rs. ${promo.discount_value} OFF`;

            return {
              isPromo: true,
              discountPrice,
              originalPrice: original,
              savings,
              badgeLabel,
              promoCode: promo.code,
              promoName: promo.name,
              scope: promo.scope,
            };
          }
        }
      }
      return null;
    },
    [promotions]
  );

  // Helper: check if a specific product triggers a BOGO offer
  const getBogoForProduct = useCallback(
    (productId: number): BogoPromoInfo | null => {
      const prodNum = Number(productId);
      for (const promo of promotions) {
        if (!promo.is_active || promo.scope !== 'bogo') continue;

        // Check date validity
        const now = new Date();
        if (promo.start_date && new Date(promo.start_date) > now) continue;
        if (promo.end_date && new Date(promo.end_date) < now) continue;

        const isTrigger =
          promo.trigger_product_id === prodNum ||
          promo.promotion_products?.some(
            (pp) => Number(pp.product_id) === prodNum && pp.role === 'trigger'
          );

        if (isTrigger) {
          let rewardId = promo.reward_product_id;
          let rewardQty = promo.reward_quantity || 1;

          if (!rewardId) {
            const rewardPP = promo.promotion_products?.find((pp) => pp.role === 'reward');
            if (rewardPP) {
              rewardId = rewardPP.product_id;
              rewardQty = rewardPP.quantity || 1;
            }
          }

          if (rewardId) {
            return {
              isBogoTrigger: true,
              rewardProductId: Number(rewardId),
              rewardQuantity: rewardQty,
              promoName: promo.name,
              promoCode: promo.code,
            };
          }
        }
      }
      return null;
    },
    [promotions]
  );

  // Helper: validate and apply coupon code
  const applyPromoCode = useCallback(
    (code: string, subtotal: number) => {
      const cleanCode = (code || '').trim().toUpperCase();
      if (!cleanCode) {
        return { valid: false, message: 'Please enter a coupon code.' };
      }

      const found = promotions.find((p) => p.code.toUpperCase() === cleanCode && p.is_active);
      if (!found) {
        return { valid: false, message: `Coupon code "${cleanCode}" is invalid or expired.` };
      }

      // Check dates
      const now = new Date();
      if (found.start_date && new Date(found.start_date) > now) {
        return { valid: false, message: `Deal "${found.name}" is not yet active.` };
      }
      if (found.end_date && new Date(found.end_date) < now) {
        return { valid: false, message: `Deal "${found.name}" has expired.` };
      }

      // Check minimum order amount
      if (found.min_order_amount > 0 && subtotal < found.min_order_amount) {
        return {
          valid: false,
          message: `Minimum order amount of Rs. ${found.min_order_amount.toLocaleString()} required for this coupon.`,
        };
      }

      let discountPercent = 0;
      let discountAmount = 0;

      if (found.discount_type === 'PERCENTAGE') {
        discountPercent = found.discount_value;
        discountAmount = Math.round((subtotal * discountPercent) / 100);
        if (found.max_discount_amount && discountAmount > found.max_discount_amount) {
          discountAmount = found.max_discount_amount;
        }
      } else if (found.discount_type === 'FLAT') {
        discountAmount = found.discount_value;
        discountPercent = subtotal > 0 ? Math.round((discountAmount / subtotal) * 100) : 0;
      } else {
        discountAmount = found.discount_value;
      }

      return {
        valid: true,
        discountPercent,
        discountAmount,
        promo: found,
        message: `Coupon applied: ${found.name} (Rs. ${discountAmount.toLocaleString()} saved)!`,
      };
    },
    [promotions]
  );

  // Helper: check for automatic bill discount
  const checkAutoBillDiscount = useCallback(
    (subtotal: number): Promotion | null => {
      if (subtotal <= 0) return null;
      for (const promo of promotions) {
        if (!promo.is_active || promo.scope !== 'bill') continue;

        // Check date validity
        const now = new Date();
        if (promo.start_date && new Date(promo.start_date) > now) continue;
        if (promo.end_date && new Date(promo.end_date) < now) continue;

        if (promo.min_order_amount > 0 && subtotal >= promo.min_order_amount) {
          return promo;
        }
      }
      return null;
    },
    [promotions]
  );

  return (
    <PromotionsContext.Provider
      value={{
        promotions,
        isLoading,
        refreshPromotions: fetchPromotions,
        getPromoForProduct,
        getBogoForProduct,
        applyPromoCode,
        checkAutoBillDiscount,
      }}
    >
      {children}
    </PromotionsContext.Provider>
  );
}

export function usePromotions() {
  const context = useContext(PromotionsContext);
  if (!context) {
    throw new Error('usePromotions must be used within a PromotionsProvider');
  }
  return context;
}

export function useSafePromotions() {
  return useContext(PromotionsContext);
}
