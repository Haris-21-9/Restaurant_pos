'use client';

import React from 'react';
import { LoginForm } from '@/components/LoginForm';

export default function LoginPage() {
  return (
    <main className="pos-page">
      <div className="pos-overlay" />
      <LoginForm />
    </main>
  );
}
