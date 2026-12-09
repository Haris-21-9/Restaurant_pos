'use client';

import React from 'react';
import Image from 'next/image';
import { TopProduct } from './types';
import styles from './TopProductsWidget.module.css';

interface TopProductsWidgetProps {
  products: TopProduct[];
}

export default function TopProductsWidget({ products }: TopProductsWidgetProps) {
  return (
    <div className={styles.card} id="shoplytic-top-products">
      <div className={styles.header}>
        <h2 className={styles.title}>Top Selling Products</h2>
        <span className={styles.subtitle}>By units sold</span>
      </div>

      <div className={styles.productsList}>
        {products.map((item) => (
          <div key={item.id} className={styles.productRow}>
            <div className={styles.leftGroup}>
              <span className={styles.rankBadge}>#{item.rank}</span>
              <Image
                src={item.image}
                alt={item.name}
                width={36}
                height={36}
                unoptimized
                className={styles.productThumb}
                style={{ width: '36px', height: '36px', objectFit: 'cover' }}
              />
              <div className={styles.productInfo}>
                <span className={styles.productName} title={item.name}>
                  {item.name}
                </span>
                <span className={styles.categoryTag}>{item.category}</span>
              </div>
            </div>

            <div className={styles.rightGroup}>
              <span className={styles.revenue}>{item.revenue}</span>
              <span className={styles.salesCount}>{item.salesCount} sold</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
