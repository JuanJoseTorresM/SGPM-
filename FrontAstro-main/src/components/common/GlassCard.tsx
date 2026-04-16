import React from 'react';

interface Props {
  children: React.ReactNode;
  className?: string;
}

export const GlassCard: React.FC<Props> = ({ children, className = '' }) => {
  return (
    <div className={`backdrop-blur-md bg-white/30 rounded-2xl p-6 shadow-lg border-2 border-white/40 ${className}`}>
      {children}
    </div>
  );
};

export default GlassCard;
