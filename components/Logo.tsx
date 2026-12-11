import React from 'react';
import Image from 'next/image';

export const Logo = ({ className = "" }: { className?: string }) => {
  return (
    <div className={`relative w-28 h-9 md:w-32 md:h-10 ${className}`}>
      <Image 
        src="/logo.png" 
        alt="MOVEO" 
        fill 
        className="object-contain"
        priority
      />
    </div>
  );
};
