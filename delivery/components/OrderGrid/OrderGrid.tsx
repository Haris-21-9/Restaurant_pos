'use client';

import React from 'react';
import { DeliveryOrder, DeliveryStatus } from '../../types';
import { OrderCard } from '../OrderCard/OrderCard';
import './OrderGrid.css';

interface OrderGridProps {
  orders: DeliveryOrder[];
  onUpdateStatus: (orderId: string, nextStatus: DeliveryStatus) => Promise<void> | void;
  onCancelOrder?: (orderId: string, reason: string, returnToPool: boolean) => Promise<void> | void;
  collapsedCardItems?: boolean;
  onToggleCollapsedItems?: () => void;
}

export const OrderGrid: React.FC<OrderGridProps> = ({
  orders,
  onUpdateStatus,
  onCancelOrder,
  collapsedCardItems = false,
  onToggleCollapsedItems,
}) => {
  return (
    <main className="order-grid-container" id="main-delivery-feed">
      <div className="order-grid" role="region" aria-label="Active Deliveries Feed">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onUpdateStatus={onUpdateStatus}
            onCancelOrder={onCancelOrder}
            isItemsExpanded={!collapsedCardItems}
            onToggleItemsExpand={onToggleCollapsedItems}
          />
        ))}
      </div>
    </main>
  );
};

