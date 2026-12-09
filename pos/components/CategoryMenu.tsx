'use client';

import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  RotateCcw,
  ListFilter,
  UtensilsCrossed,
  Pizza,
  Fish,
  Salad,
  Soup,
  Flame,
  Coffee,
  IceCream,
  Sandwich,
} from 'lucide-react';
import { Category } from '@/lib/api';
import { useCart, DietaryFilter } from '@/context/CartContext';

interface CategoryMenuProps {
  categories: Category[];
  productCounts?: Record<number | string, number>;
  onRefresh?: () => void;
}

function getCategoryIcon(name: string): React.ElementType {
  const lower = name.toLowerCase();
  if (lower.includes('all')) return UtensilsCrossed;
  if (lower.includes('pizza')) return Pizza;
  if (lower.includes('sea') || lower.includes('fish') || lower.includes('shrimp')) return Fish;
  if (lower.includes('salad')) return Salad;
  if (lower.includes('soup')) return Soup;
  if (lower.includes('pakistani') || lower.includes('desi') || lower.includes('karahi') || lower.includes('biryani') || lower.includes('grill') || lower.includes('tacos')) return Flame;
  if (lower.includes('beverage') || lower.includes('drink') || lower.includes('juice') || lower.includes('coffee')) return Coffee;
  if (lower.includes('dessert') || lower.includes('sweet') || lower.includes('cake') || lower.includes('ice')) return IceCream;
  if (lower.includes('burger') || lower.includes('sandwich')) return Sandwich;
  return UtensilsCrossed;
}

export default function CategoryMenu({
  categories = [],
  productCounts = {},
  onRefresh,
}: CategoryMenuProps) {
  const {
    selectedCategory,
    setSelectedCategory,
    dietaryFilter,
    setDietaryFilter,
    searchQuery,
    setSearchQuery,
  } = useCart();

  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -260 : 260;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const totalItemsCount = Object.values(productCounts).reduce((acc, c) => acc + c, 0);

  const allCategoryList = [
    { id: 'all', name: 'All Menus', products_count: totalItemsCount },
    ...categories,
  ];

  return (
    <div className="w-full space-y-3 select-none">
      {/* 1. Header: Menu Categories Title, Dietary Checkboxes, Search & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Title & Dietary Checkboxes */}
        <div className="flex flex-wrap items-center gap-4">
          <h4 className="text-base font-bold text-slate-900 dark:text-white font-sans">
            Menu Categories
          </h4>

          {/* DreamsPOS Dietary Checkboxes with color dots */}
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {/* Veg */}
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-emerald-600 transition">
              <input
                type="checkbox"
                checked={dietaryFilter === 'veg'}
                onChange={() => setDietaryFilter(dietaryFilter === 'veg' ? 'all' : 'veg')}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
              />
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
              <span>Veg</span>
            </label>

            {/* Non Veg */}
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-rose-600 transition">
              <input
                type="checkbox"
                checked={dietaryFilter === 'non-veg'}
                onChange={() => setDietaryFilter(dietaryFilter === 'non-veg' ? 'all' : 'non-veg')}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 h-3.5 w-3.5"
              />
              <span className="h-2 w-2 rounded-full bg-rose-500 inline-block" />
              <span>Non Veg</span>
            </label>

            {/* Egg */}
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-amber-600 transition">
              <input
                type="checkbox"
                checked={dietaryFilter === 'egg'}
                onChange={() => setDietaryFilter(dietaryFilter === 'egg' ? 'all' : 'egg')}
                className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 h-3.5 w-3.5"
              />
              <span className="h-2 w-2 rounded-full bg-amber-500 inline-block" />
              <span>Egg</span>
            </label>
          </div>
        </div>

        {/* Right side: Search Box, Refresh, Filter, Prev/Next Arrows */}
        <div className="flex items-center gap-2">
          {/* Search Input Box */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="w-40 sm:w-48 rounded-lg border border-slate-200 bg-white pl-3 pr-8 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1366D9] focus:outline-none focus:ring-1 focus:ring-[#1366D9] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            title="Refresh Catalog & Orders"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {/* Filter Button */}
          <button
            type="button"
            onClick={() => setDietaryFilter(dietaryFilter === 'all' ? 'veg' : 'all')}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              dietaryFilter !== 'all'
                ? 'border-[#1366D9] bg-blue-50 text-[#1366D9] dark:bg-blue-950/40 dark:text-blue-400'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
            title="Toggle Filter"
          >
            <ListFilter className="h-3.5 w-3.5" />
          </button>

          {/* Arrow Buttons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              title="Previous Categories"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              title="Next Categories"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. DreamsPOS Horizontal Category Cards Slider */}
      <div
        ref={scrollRef}
        className="flex items-center gap-3 overflow-x-auto pb-1 scroll-smooth scrollbar-none"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {allCategoryList.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const Icon = getCategoryIcon(cat.name);
          const count =
            cat.id === 'all'
              ? totalItemsCount
              : productCounts[cat.id] ?? cat.products_count ?? 0;

          return (
            <motion.button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id as any)}
              whileHover={{ y: -2 }}
              className={`flex shrink-0 items-center gap-3 rounded-xl border p-2.5 transition-all duration-150 text-left min-w-[145px] ${
                isSelected
                  ? 'border-[#1366D9] bg-white ring-2 ring-[#1366D9]/20 shadow-sm dark:bg-slate-900'
                  : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/80 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800'
              }`}
            >
              {/* Category Round Thumbnail */}
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isSelected
                    ? 'bg-blue-50 text-[#1366D9] dark:bg-blue-950/60 dark:text-blue-400'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>

              {/* Title & Count */}
              <div className="min-w-0 flex-1">
                <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {cat.name}
                </h5>
                <p className="text-[11px] text-slate-400 font-medium truncate mt-0.5">
                  {count} Menus
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
