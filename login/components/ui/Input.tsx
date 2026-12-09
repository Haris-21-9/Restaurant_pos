'use client';

import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      id,
      name,
      type = 'text',
      value,
      onChange,
      error,
      leftElement,
      rightElement,
      placeholder,
      className = '',
      containerClassName = '',
      ...props
    },
    ref
  ) => {
    const inputId = id || name || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className={`w-full ${containerClassName}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold text-gray-700 mb-1.5 select-none"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftElement && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center text-gray-400 pointer-events-none">
              {leftElement}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            name={name || inputId}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={`w-full rounded-full border border-gray-200 bg-white py-3 text-sm text-gray-800 placeholder-gray-400 transition-all duration-200 outline-none
              ${leftElement ? 'pl-11' : 'pl-5'}
              ${rightElement ? 'pr-11' : 'pr-5'}
              ${
                error
                  ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-400/20'
                  : 'hover:border-gray-300 focus:border-[#FF5500] focus:ring-2 focus:ring-[#FF5500]/20'
              }
              ${className}
            `}
            {...props}
          />

          {rightElement && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
              {rightElement}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-1 text-xs text-red-500 font-medium px-2">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
