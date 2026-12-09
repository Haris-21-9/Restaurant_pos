'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Minus, Flame, Sparkles, UtensilsCrossed, Tag, Gift } from 'lucide-react';
import { Product } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { usePromotions } from '@/context/PromotionsContext';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { cart, addToCart, updateQuantity } = useCart();
  const { getPromoForProduct, getBogoForProduct } = usePromotions();
  const [imageError, setImageError] = useState(false);

  const promoInfo = getPromoForProduct(product.id, Number(product.price));
  const bogoInfo = getBogoForProduct(product.id);

  const cartItem = cart.find((item) => item.product.id === product.id);
  const inCartQty = cartItem ? cartItem.quantity : 0;

  const categoryName = product.category?.name || 'Menu';
  const dietary = product.dietary_type;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border bg-white p-2.5 transition-all duration-150 select-none dark:bg-slate-900 shadow-2xs ${
        inCartQty > 0
          ? 'border-[#1366D9] ring-1 ring-[#1366D9]/30'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:hover:border-slate-700'
      }`}
    >
      <div>
        {/* 1. Food Image Thumbnail Container */}
        <div className="relative mb-2.5 h-32 sm:h-36 w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
          {product.image_url && !imageError ? (
            <img
              src={product.image_url}
              alt={product.name}
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 p-2 text-center">
              <UtensilsCrossed className="h-6 w-6 text-slate-300 dark:text-slate-600 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {categoryName}
              </span>
            </div>
          )}

          {/* Top-Left Badges (Promotions, Trending, Must Try) */}
          <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
            {promoInfo?.isPromo && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                <Tag className="h-2.5 w-2.5 fill-white" />
                <span>{promoInfo.badgeLabel}</span>
              </span>
            )}

            {bogoInfo?.isBogoTrigger && (
              <span className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                <Gift className="h-2.5 w-2.5 fill-white" />
                <span>BOGO +{bogoInfo.rewardQuantity} NAAN</span>
              </span>
            )}

            {product.badge === 'Trending' && !promoInfo?.isPromo && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#EF4444] px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                <Flame className="h-2.5 w-2.5 fill-white" />
                <span>Trending</span>
              </span>
            )}

            {product.badge === 'Must Try' && !promoInfo?.isPromo && !bogoInfo?.isBogoTrigger && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#1366D9] px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                <Sparkles className="h-2.5 w-2.5 fill-white" />
                <span>Must Try</span>
              </span>
            )}
          </div>
        </div>

        {/* 2. Subtitle: Category & Dietary Badge */}
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-slate-400 font-medium truncate max-w-[100px]">
            {categoryName}
          </span>

          {/* DreamsPOS Style Dietary Indicator */}
          <div className="flex items-center gap-1 shrink-0">
            {dietary === 'veg' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="flex h-3 w-3 items-center justify-center rounded-xs border border-emerald-600 p-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 inline-block" />
                </span>
                <span>Veg</span>
              </span>
            )}
            {dietary === 'non-veg' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-rose-700 dark:text-rose-400">
                <span className="flex h-3 w-3 items-center justify-center rounded-xs border border-rose-600 p-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-600 inline-block" />
                </span>
                <span>Non Veg</span>
              </span>
            )}
            {dietary === 'egg' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                <span className="flex h-3 w-3 items-center justify-center rounded-xs border border-amber-500 p-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 inline-block" />
                </span>
                <span>Egg</span>
              </span>
            )}
          </div>
        </div>

        {/* 3. Dish Title */}
        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate font-sans">
          {product.name}
        </h4>
      </div>

      {/* 4. Footer: Price & DreamsPOS Stepper */}
      <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
        {/* Price Display */}
        <div className="flex items-baseline gap-1.5">
          {promoInfo?.isPromo ? (
            <>
              <span className="line-through text-slate-400 text-[10px] font-mono">
                Rs. {Number(promoInfo.originalPrice).toLocaleString()}
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs sm:text-sm">
                Rs. {Number(promoInfo.discountPrice).toLocaleString()}
              </span>
            </>
          ) : product.old_price ? (
            <>
              <span className="line-through text-slate-400 text-[10px] font-mono">
                Rs. {Number(product.old_price).toLocaleString()}
              </span>
              <span className="font-bold text-slate-900 dark:text-white font-mono text-xs sm:text-sm">
                Rs. {Number(product.price).toLocaleString()}
              </span>
            </>
          ) : (
            <span className="font-bold text-slate-900 dark:text-white font-mono text-xs sm:text-sm">
              Rs. {Number(product.price).toLocaleString()}
            </span>
          )}
        </div>

        {/* DreamsPOS Inline Stepper Controls: [-] [ qty ] [+] */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/80 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            disabled={inCartQty === 0}
            onClick={() => updateQuantity(product.id, -1)}
            className="flex h-5 w-5 items-center justify-center rounded text-slate-600 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none transition dark:text-slate-300 dark:hover:bg-slate-700"
            title="Decrease quantity"
          >
            <Minus className="h-2.5 w-2.5" />
          </button>

          <span className="w-4 text-center font-mono text-xs font-bold text-slate-900 dark:text-white">
            {inCartQty}
          </span>

          <button
            type="button"
            onClick={() => {
              if (promoInfo?.isPromo) {
                addToCart({
                  ...product,
                  price: promoInfo.discountPrice,
                  old_price: promoInfo.originalPrice,
                });
              } else {
                addToCart(product);
              }
            }}
            className="flex h-5 w-5 items-center justify-center rounded text-slate-600 hover:bg-slate-200 transition dark:text-slate-300 dark:hover:bg-slate-700"
            title="Increase quantity"
          >
            <Plus className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
