'use client';

import React from 'react';
import { DeliveryManagement } from '@/components/DeliveryManagement';
import './page.css';

export default function DeliveryAdminPage() {
  return (
    <main className="admin-delivery-page-container">
      <DeliveryManagement />
    </main>
  );
}

