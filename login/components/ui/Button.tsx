'use client';

import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'orange' | 'outline' | 'ghost';
  isLoading?: boolean;
  loadingText?: string;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'orange',
  isLoading = false,
  loadingText = 'Logging in...',
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'relative inline-flex items-center justify-center font-semibold text-sm rounded-full transition-all duration-200 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]';

  const variants = {
    orange:
      'bg-[#FF5500] hover:bg-[#e64d00] text-white shadow-md shadow-orange-500/25 px-6 py-3.5',
    primary:
      'bg-red-700 hover:bg-red-800 text-white shadow-md shadow-red-900/30 px-6 py-3.5',
    outline:
      'bg-transparent text-gray-700 border border-gray-300 hover:bg-gray-50 px-6 py-3.5',
    ghost:
      'bg-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-100 px-4 py-2',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2">
          <svg
            className="h-4 w-4 animate-spin text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span>{loadingText}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
};
