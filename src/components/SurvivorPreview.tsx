import React from 'react';
import { PlayerCustomization } from '../game/types';

export const SurvivorPreview: React.FC<{ custom: PlayerCustomization; size?: number }> = ({
  custom,
  size = 148,
}) => {
  return (
    <div className="relative flex flex-col items-center justify-center bg-gradient-to-b from-[#1a222c] via-[#131820] to-[#0c0f14] border border-amber-500/35 rounded-xl p-4 shadow-inner">
      <svg width={size} height={size} viewBox="-52 -52 104 104" className="drop-shadow-lg">
        {/* Ground shadow & subtle tactical ring */}
        <ellipse cx="0" cy="36" rx="28" ry="7.5" fill="rgba(0,0,0,0.5)" />
        <ellipse cx="0" cy="36" rx="24" ry="6" fill="none" stroke="rgba(245, 158, 11, 0.28)" strokeWidth="1" />

        {/* Legs / Pants */}
        <rect x="-12" y="10" width="9" height="22" rx="4" fill={custom.pantsColor} />
        <rect x="3" y="10" width="9" height="22" rx="4" fill={custom.pantsColor} />
        {/* Boots */}
        <rect x="-13" y="27" width="10" height="6" rx="2" fill="#18181b" />
        <rect x="3" y="27" width="10" height="6" rx="2" fill="#18181b" />

        {/* Ponytail hair behind head */}
        {custom.hairStyle === 'ponytail' && (
          <path d="M-4,-28 C-18,-26 -19,-10 -14,-5" stroke={custom.hairColor} strokeWidth="6" strokeLinecap="round" fill="none" />
        )}

        {/* Jacket / Torso */}
        <rect
          x="-16"
          y="-12"
          width="32"
          height="26"
          rx="8"
          fill={custom.shirtColor}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
        />

        {/* Jacket Style details */}
        {custom.jacketStyle === 'vest' && (
          <g>
            <rect x="-13" y="-11" width="26" height="22" rx="4" fill="rgba(0,0,0,0.28)" />
            <line x1="-8" y1="-12" x2="-8" y2="14" stroke="rgba(0,0,0,0.45)" strokeWidth="3" />
            <line x1="8" y1="-12" x2="8" y2="14" stroke="rgba(0,0,0,0.45)" strokeWidth="3" />
            <rect x="-11" y="2" width="7" height="6" rx="1" fill="rgba(255,255,255,0.14)" />
            <rect x="4" y="2" width="7" height="6" rx="1" fill="rgba(255,255,255,0.14)" />
          </g>
        )}
        {custom.jacketStyle === 'hoodie' && (
          <g>
            <path d="M-12,-12 Q0,-3 12,-12" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="3.5" />
            <rect x="-9" y="3" width="18" height="9" rx="3" fill="rgba(0,0,0,0.25)" />
          </g>
        )}
        {custom.jacketStyle === 'leather' && (
          <g>
            <path d="M-6,-12 L0,-2 L6,-12" fill="rgba(255,255,255,0.15)" />
            <line x1="2" y1="-2" x2="2" y2="14" stroke="#cbd5e1" strokeWidth="1.2" />
          </g>
        )}
        {custom.jacketStyle === 'armor' && (
          <g>
            <rect x="-15" y="-10" width="30" height="14" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="-10" y="-6" width="20" height="7" rx="2" fill="#475569" />
          </g>
        )}

        {/* Arms */}
        <rect x="-23" y="-10" width="7" height="20" rx="3.5" fill={custom.shirtColor} />
        <rect x="16" y="-10" width="7" height="20" rx="3.5" fill={custom.shirtColor} />
        <circle cx="-19.5" cy="11" r="3.5" fill={custom.skinTone} />
        <circle cx="19.5" cy="11" r="3.5" fill={custom.skinTone} />

        {/* Starter Class Weapon / Gear held in right hand */}
        {custom.survivorClass === 'scavenger' && (
          <g transform="translate(21, 9) rotate(-32)">
            <rect x="-2" y="-20" width="4" height="22" rx="2" fill="#92400e" />
            <line x1="-4" y1="-16" x2="4" y2="-16" stroke="#e2e8f0" strokeWidth="1.5" />
            <line x1="-4" y1="-11" x2="4" y2="-11" stroke="#e2e8f0" strokeWidth="1.5" />
          </g>
        )}
        {custom.survivorClass === 'hunter' && (
          <g transform="translate(21, 8) rotate(-22)">
            <rect x="-1.5" y="-18" width="3" height="20" fill="#78350f" />
            <path d="M-9,-14 Q0,-20 9,-14" fill="none" stroke="#94a3b8" strokeWidth="2" />
          </g>
        )}
        {custom.survivorClass === 'medic' && (
          <g transform="translate(18, 9)">
            <rect x="-5" y="-4" width="11" height="9" rx="1.5" fill="#dc2626" stroke="#fff" strokeWidth="1" />
            <line x1="0.5" y1="-2" x2="0.5" y2="3" stroke="#fff" strokeWidth="1.8" />
            <line x1="-2" y1="0.5" x2="3" y2="0.5" stroke="#fff" strokeWidth="1.8" />
          </g>
        )}
        {custom.survivorClass === 'engineer' && (
          <g transform="translate(21, 9) rotate(-28)">
            <rect x="-1.5" y="-16" width="3" height="18" fill="#78350f" />
            <rect x="-5" y="-19" width="10" height="5" rx="1" fill="#94a3b8" />
          </g>
        )}

        {/* Head */}
        <circle cx="0" cy="-24" r="13" fill={custom.skinTone} />

        {/* Beard */}
        {custom.beard === 'stubble' && (
          <path d="M-11,-20 C-9,-10 9,-10 11,-20 C8,-14 -8,-14 -11,-20 Z" fill={custom.hairColor} opacity="0.45" />
        )}
        {custom.beard === 'full' && (
          <path d="M-12,-22 C-12,-9 12,-9 12,-22 L8,-10 L0,-7 L-8,-10 Z" fill={custom.hairColor} />
        )}

        {/* Hairstyles */}
        {custom.hairStyle === 'short' && (
          <path d="M-13,-26 C-13,-39 13,-39 13,-26 C9,-31 -9,-31 -13,-26 Z" fill={custom.hairColor} />
        )}
        {custom.hairStyle === 'mohawk' && (
          <rect x="-3" y="-42" width="6" height="16" rx="2" fill={custom.hairColor} />
        )}
        {custom.hairStyle === 'long' && (
          <path d="M-14,-26 C-14,-40 14,-40 14,-26 L15,-10 L10,-12 L10,-26 L-10,-26 L-10,-12 L-15,-10 Z" fill={custom.hairColor} />
        )}
        {custom.hairStyle === 'buzz' && (
          <path d="M-12,-27 C-10,-37 10,-37 12,-27 Z" fill={custom.hairColor} opacity="0.8" />
        )}
        {custom.hairStyle === 'ponytail' && (
          <path d="M-13,-26 C-13,-39 13,-39 13,-26 C8,-31 -8,-31 -13,-26 Z" fill={custom.hairColor} />
        )}
        {custom.hairStyle === 'spiky' && (
          <path d="M-13,-27 L-10,-38 L-4,-34 L0,-41 L5,-34 L11,-38 L13,-27 Z" fill={custom.hairColor} />
        )}

        {/* Eyes */}
        <circle cx="-4.5" cy="-24" r="1.5" fill="#18181b" />
        <circle cx="4.5" cy="-24" r="1.5" fill="#18181b" />

        {/* Accessories */}
        {custom.accessory === 'goggles' && (
          <g>
            <rect x="-10" y="-29" width="8" height="6" rx="2" fill="#0ea5e9" stroke="#334155" strokeWidth="1.5" />
            <rect x="2" y="-29" width="8" height="6" rx="2" fill="#0ea5e9" stroke="#334155" strokeWidth="1.5" />
            <line x1="-2" y1="-26" x2="2" y2="-26" stroke="#334155" strokeWidth="2" />
          </g>
        )}
        {custom.accessory === 'cap' && (
          <g>
            <path d="M-13,-29 C-13,-40 13,-40 13,-29 Z" fill="#b45309" />
            <rect x="-14" y="-31" width="28" height="4" rx="2" fill="#92400e" />
          </g>
        )}
        {custom.accessory === 'helmet' && (
          <g>
            <path d="M-14.5,-26 C-14.5,-42 14.5,-42 14.5,-26 Z" fill="#3f6212" stroke="#1a2e05" strokeWidth="1.5" />
            <rect x="-14" y="-27" width="28" height="3" rx="1" fill="#65a30d" />
          </g>
        )}
        {custom.accessory === 'eyepatch' && (
          <g>
            <line x1="-12" y1="-29" x2="12" y2="-21" stroke="#18181b" strokeWidth="1.5" />
            <rect x="-8" y="-27" width="6.5" height="5.5" rx="2" fill="#18181b" />
          </g>
        )}
        {custom.accessory === 'bandana' && (
          <path d="M-11,-21 L11,-21 L8,-12 L-8,-12 Z" fill="#991b1b" />
        )}
        {custom.accessory === 'gas_mask' && (
          <g>
            <ellipse cx="0" cy="-19" rx="9" ry="7" fill="#1f2937" stroke="#4b5563" strokeWidth="1.5" />
            <circle cx="-4" cy="-24" r="3" fill="#84cc16" opacity="0.8" />
            <circle cx="4" cy="-24" r="3" fill="#84cc16" opacity="0.8" />
            <circle cx="0" cy="-17" r="3.5" fill="#374151" />
          </g>
        )}
      </svg>
      <span className="mt-2 text-xs font-semibold text-amber-300">{custom.name || 'Survivor'}</span>
    </div>
  );
};
