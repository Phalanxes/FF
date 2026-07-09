import React, { useState } from 'react';

interface BigHeartLogoProps {
  className?: string;
  compact?: boolean;
}

export const BigHeartLogo: React.FC<BigHeartLogoProps> = ({ className = '', compact = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div className={`flex items-center justify-center select-none ${className}`}>
        <img
          src="/input_file_0.png"
          alt="Big Heart Student Care"
          onError={() => setImgFailed(true)}
          referrerPolicy="no-referrer"
          className={compact ? "h-11 w-auto object-contain" : "max-w-[280px] sm:max-w-[320px] h-auto object-contain"}
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3.5 select-none ${className}`}>
      {/* SVG Graphic Portion */}
      <svg
        width={compact ? "46" : "72"}
        height={compact ? "46" : "72"}
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        {/* BIG RED HEART with Thick Black Outline */}
        <path
          d="M80 145C80 145 15 105 15 65C15 35 40 15 80 50C120 15 145 35 145 65C145 105 80 145 80 145Z"
          fill="#EE3231"
          stroke="#1A1A1A"
          strokeWidth="9"
          strokeLinejoin="round"
        />

        {/* BOY HEAD (Left Side) */}
        <g transform="translate(15, 10)">
          {/* Hair/Head Base outline */}
          <circle cx="35" cy="40" r="22" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="6" />
          {/* Hair details */}
          <path
            d="M15 35C18 24 28 18 35 18C42 18 48 22 51 26C54 22 55 26 53 32"
            stroke="#1A1A1A"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Eyes */}
          <circle cx="27" cy="40" r="3" fill="#1A1A1A" />
          <circle cx="43" cy="40" r="3" fill="#1A1A1A" />
          {/* Smile */}
          <path
            d="M31 48C31 48 34 51 37 48"
            stroke="#1A1A1A"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Left Ear */}
          <path
            d="M13 40C11 40 11 44 13 44"
            stroke="#1A1A1A"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/* GIRL HEAD (Right Side) */}
        <g transform="translate(75, 5)">
          {/* Hair pony tails (left/right of head) */}
          {/* Left Pigtail */}
          <path
            d="M15 28C10 24 6 27 10 33C14 38 18 34 18 34"
            fill="#FFFFFF"
            stroke="#1A1A1A"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Right Pony Tail */}
          <path
            d="M52 40C60 40 68 44 64 54C60 62 50 50 50 50"
            fill="#FFFFFF"
            stroke="#1A1A1A"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Head Base circle */}
          <circle cx="35" cy="40" r="22" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="6" />

          {/* Hair bangs */}
          <path
            d="M15 35C18 24 28 20 35 20C42 20 48 24 53 30"
            stroke="#1A1A1A"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Hair bow tie / detail */}
          <path
            d="M33 18C33 13 30 8 26 12C22 16 31 18 31 18"
            stroke="#1A1A1A"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eyes */}
          <circle cx="27" cy="40" r="3" fill="#1A1A1A" />
          <circle cx="43" cy="40" r="3" fill="#1A1A1A" />
          {/* Smile */}
          <path
            d="M31 48C31 48 35 51 37 48"
            stroke="#1A1A1A"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>

      {/* Typography Portion - Perfectly matching the attached brand logo */}
      {!compact ? (
        <div className="flex flex-col text-left font-sans select-none shrink-0">
          <span className="text-2xl font-normal tracking-[0.14em] text-black leading-none">
            BIG HEART
          </span>
          <span className="text-[17px] font-normal tracking-[0.05em] text-black leading-none mt-1">
            STUDENT CARE
          </span>
          <span className="text-[10px] font-bold italic text-black/90 mt-1.5 tracking-tight">
            Inspiring Minds <span className="not-italic inline-block mx-0.5">•</span> Touching Hearts
          </span>
        </div>
      ) : (
        <div className="flex flex-col text-left font-sans select-none shrink-0">
          <span className="text-sm font-semibold tracking-[0.12em] text-black leading-none">
            BIG HEART
          </span>
          <span className="text-[10px] font-semibold tracking-[0.04em] text-black leading-none mt-0.5">
            STUDENT CARE
          </span>
        </div>
      )}
    </div>
  );
};
