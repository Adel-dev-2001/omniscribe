import React, { useId } from 'react';

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className = '', size = 32 }) => {
  const uid = useId().replace(/:/g, '');
  const gradPrimary = `omni-grad-a-${uid}`;
  const gradSecondary = `omni-grad-b-${uid}`;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="transition-transform duration-300 hover:scale-105"
      >
        <defs>
          <linearGradient
            id={gradPrimary}
            x1="4"
            y1="4"
            x2="44"
            y2="44"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <linearGradient
            id={gradSecondary}
            x1="44"
            y1="4"
            x2="4"
            y2="44"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>

        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="12"
          fill="#0B0F19"
          stroke={`url(#${gradPrimary})`}
          strokeWidth="2"
        />

        <path
          d="M10 16 V 10 H 16"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M38 16 V 10 H 32"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 32 V 38 H 16"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M38 32 V 38 H 32"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <circle cx="24" cy="24" r="9" stroke={`url(#${gradPrimary})`} strokeWidth="2.5" />
        <circle cx="24" cy="24" r="3.5" fill={`url(#${gradSecondary})`} />
        <line
          x1="15"
          y1="24"
          x2="33"
          y2="24"
          stroke="#38BDF8"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />
      </svg>
    </div>
  );
};
