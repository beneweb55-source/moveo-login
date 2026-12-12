import React from 'react';
import Image from 'next/image';
import SantaHat from '@/components/seasonal/SantaHat';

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
      {/* Zone calquée sur l'image contenue (2000×375) : le bonnet est
          positionné en % du M mesuré, donc fidèle à toutes les tailles. */}
      <div className="mv-logo-zone" aria-hidden="true">
        <SantaHat className="mv-logo-hat" />
      </div>
    </div>
  );
};
