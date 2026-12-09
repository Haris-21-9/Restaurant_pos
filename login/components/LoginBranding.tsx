'use client';

/* eslint-disable @next/next/no-img-element */
import React from 'react';
import styles from '@/app/login.module.css';

export interface LoginBrandingProps {
  headlineTop?: string;
  headlineMid?: string;
  headlineBottom?: string;
}

export const LoginBranding: React.FC<LoginBrandingProps> = ({
  headlineTop = 'GIVE YOUR',
  headlineMid = 'TASTE A BIT',
  headlineBottom = 'LUXURY',
}) => {
  return (
    <div className={styles.brandingSection}>
      {/* Floating Top Right Badge - "GRAB & EAT" with mini burger & knife */}
      <div className={styles.badgeTopRight}>
        <div className="flex items-center gap-2">
          {/* Burger with knife preview */}
          <div className="relative w-16 h-16 drop-shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=160&q=80"
              alt="Mini Black Bun Burger"
              className="w-16 h-16 object-cover rounded-full border border-amber-500/40 shadow-xl"
            />
            {/* Knife indicator */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 h-7 w-1.5 bg-gradient-to-t from-zinc-300 via-zinc-100 to-amber-700 rounded-sm shadow-md rotate-12 pointer-events-none" />
          </div>

          <div className={styles.grabEatBanner}>
            <div className={styles.grabEatText}>
              <div>GRAB &</div>
              <div>EAT</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Hero Headline */}
      <div className="relative z-20 max-w-xl">
        <h1 className={styles.heroHeadline}>
          <span>{headlineTop}</span>
          <span>{headlineMid}</span>
          <span>{headlineBottom}</span>
        </h1>
        <p className="text-zinc-400 text-sm max-w-md hidden lg:block leading-relaxed">
          Experience gourmet culinary management with our unified gateway. Engineered for high-speed POS operations and precision kitchen coordination.
        </p>
      </div>

      {/* Floating Bottom Left Badge - Red card with gourmet burger */}
      <div className={styles.badgeBottomLeft}>
        <div className={styles.handBurgerBadge}>
          <div className="relative w-36 h-24 overflow-hidden rounded-md flex items-center justify-center">
            <img
              src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80"
              alt="Hand holding gourmet burger"
              className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
