'use client';

import React from 'react';
import { UtensilsCrossed, RefreshCw, AlertCircle, RotateCcw } from 'lucide-react';
import { Product } from '@/lib/api';
import ProductCard from './ProductCard';
import { useCart } from '@/context/CartContext';

interface ProductGridProps {
  products: Product[];
  isLoading: boolean;
  error?: any;
  onRetry?: () => void;
}

export default function ProductGrid({
  products,
  isLoading,
  error,
  onRetry,
}: ProductGridProps) {
  const { searchQuery, setSearchQuery, setSelectedCategory, setDietaryFilter } = useCart();

  // Loading Skeleton State
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200/90 bg-white p-2.5 space-y-2.5 animate-pulse dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="h-32 sm:h-36 w-full rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="h-4 w-12 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-6 w-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Error State Banner
  if (error && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-500 border border-rose-200 mb-3 dark:bg-rose-950/40 dark:border-rose-800">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Could not load catalog</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1 dark:text-slate-400">
          {error?.message || 'Failed to connect to the backend server. Verify your connection.'}
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 flex items-center gap-2 rounded-xl bg-[#1366D9] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Connection</span>
          </button>
        )}
      </div>
    );
  }

  // Empty Filter / Search Result State
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 border border-slate-200 text-slate-400 mb-3 dark:border-slate-800 dark:bg-slate-800">
          <UtensilsCrossed className="h-6 w-6 stroke-1 text-slate-400" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white">No dishes matched</h3>
        <p className="text-xs text-slate-400 max-w-sm mt-1">
          We couldn&apos;t find any items matching &ldquo;{searchQuery || 'current filter'}&rdquo;.
        </p>
        <button
          onClick={() => {
            setSearchQuery('');
            setSelectedCategory('all');
            setDietaryFilter('all');
          }}
          className="mt-3 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
          <span>Reset Filters</span>
        </button>
      </div>
    );
  }

  // Render DreamsPOS Food Cards Grid
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 pb-8">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
