import React from 'react';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center ${className}`}>
      <img
        src={`${import.meta.env.BASE_URL}spartan-logo.png`}
        alt="Spartan Capital"
        className="h-12 w-auto"
      />
    </div>
  );
}
