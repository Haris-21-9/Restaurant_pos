'use client';

import React from 'react';
import { MarketLocation } from './types';
import styles from './MarketLocations.module.css';
import { Globe, TrendingUp } from 'lucide-react';

interface MarketLocationsProps {
  locations: MarketLocation[];
}

export default function MarketLocations({ locations }: MarketLocationsProps) {
  const getBarClass = (idx: number) => {
    switch (idx % 4) {
      case 0:
        return styles.barNorthAmerica;
      case 1:
        return styles.barEurope;
      case 2:
        return styles.barApac;
      case 3:
        return styles.barLatam;
      default:
        return styles.barNorthAmerica;
    }
  };

  return (
    <div className={styles.marketCard} id="sales-market-locations">
      <div className={styles.cardHeader}>
        <div className={styles.titleBox}>
          <h2 className={styles.cardTitle}>Market Location Insights</h2>
          <span className={styles.cardSubtitle}>
            Global sales distribution & geographic velocity
          </span>
        </div>
        <div className={styles.globeBadge}>
          <Globe className="w-5 h-5" />
        </div>
      </div>

      <div className={styles.locationsList}>
        {locations.map((loc, idx) => (
          <div key={loc.id} className={styles.locationItem}>
            <div className={styles.locationTopRow}>
              <div className={styles.regionName}>
                <span className={styles.codeBadge}>{loc.code}</span>
                <span>{loc.region}</span>
              </div>

              <div className={styles.revenueStats}>
                <span className={styles.revenueAmount}>{loc.revenueFormatted}</span>
                <span className={styles.growthTag}>
                  <TrendingUp className="w-3 h-3 inline mr-0.5" />
                  +{loc.growthPercent}%
                </span>
              </div>
            </div>

            <div className={styles.progressBarTrack}>
              <div
                className={`${styles.progressBarFill} ${getBarClass(idx)}`}
                style={{ width: `${loc.sharePercent}%` }}
                title={`${loc.sharePercent}% of total volume`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
