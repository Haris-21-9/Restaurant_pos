'use client';

import React from 'react';
import { LoginForm } from '@/components/LoginForm';
import './page.css';

export default function SingleLoginPage() {
  return (
    <main className="unified-login-page-container">
      <div className="unified-login-backdrop" />
      <div className="unified-login-inner">
        <LoginForm />
      </div>
    </main>
  );
}

