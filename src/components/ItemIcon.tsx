import React from 'react';
import { Box } from 'lucide-react';

export const ItemIcon: React.FC<{ id: string; className?: string }> = ({ id, className = 'w-6 h-6' }) => {
  switch (id) {
    // ───────── RESOURCES ─────────
    case 'wood':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="13" width="22" height="8" rx="3" fill="#8d5b32" stroke="#452710" strokeWidth="1.5" />
          <ellipse cx="25" cy="17" rx="3" ry="4" fill="#d4a373" stroke="#452710" strokeWidth="1.2" />
          <circle cx="25" cy="17" r="1.2" fill="#8d5b32" />
          <rect x="7" y="7" width="18" height="7" rx="2.5" fill="#a46c3e" stroke="#452710" strokeWidth="1.4" />
          <ellipse cx="24" cy="10.5" rx="2.5" ry="3.5" fill="#e6ccb2" stroke="#452710" strokeWidth="1.2" />
          <path d="M9 17H19M10 10H18" stroke="#5c3a1d" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 22L8 10L18 6L27 13L25 24L13 26Z" fill="#7d848b" stroke="#334155" strokeWidth="1.5" />
          <path d="M8 10L18 6L21 15L11 17Z" fill="#cbd5e1" opacity="0.55" />
          <path d="M18 6L27 13L25 24L21 15Z" fill="#475569" opacity="0.55" />
        </svg>
      );
    case 'iron':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 23L7 11L16 6L26 11L25 23L15 26Z" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M10 13L15 10L18 15L12 17Z" fill="#f59e0b" />
          <path d="M18 17L23 14L22 21L17 22Z" fill="#d97706" />
          <circle cx="13" cy="21" r="2" fill="#fbbf24" />
        </svg>
      );
    case 'metal':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="10" width="20" height="14" rx="2" transform="rotate(-10 14 17)" fill="#64748b" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="9" y="13" width="17" height="11" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.4" />
          <circle cx="12.5" cy="16" r="1.2" fill="#e2e8f0" />
          <circle cx="22.5" cy="16" r="1.2" fill="#e2e8f0" />
          <circle cx="12.5" cy="21" r="1.2" fill="#e2e8f0" />
          <circle cx="22.5" cy="21" r="1.2" fill="#e2e8f0" />
          <path d="M15 18.5H20" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'cloth':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 12C6 9 10 8 16 8C22 8 26 9 26 12V22C26 24 22 25 16 25C10 25 6 24 6 22Z" fill="#d6cfc2" stroke="#57534e" strokeWidth="1.5" />
          <ellipse cx="16" cy="12" rx="10" ry="3.5" fill="#efeae1" stroke="#57534e" strokeWidth="1.3" />
          <ellipse cx="16" cy="12" rx="4" ry="1.4" fill="#78716c" />
          <path d="M6 16C11 18 21 18 26 16" stroke="#a8a29e" strokeWidth="1.2" />
        </svg>
      );
    case 'plastic':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="8" y="8" width="16" height="19" rx="3" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
          <rect x="12" y="4" width="8" height="4" rx="1" fill="#93c5fd" stroke="#1e3a8a" strokeWidth="1.3" />
          <rect x="11" y="13" width="10" height="7" rx="1.5" fill="#60a5fa" opacity="0.7" />
          <path d="M19 10V23" stroke="#93c5fd" strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
        </svg>
      );
    case 'glass':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 4L25 13L19 27L8 21L10 10Z" fill="#7dd3fc" stroke="#0284c7" strokeWidth="1.4" />
          <path d="M16 4L19 27M10 10L25 13" stroke="#e0f2fe" strokeWidth="1.3" />
          <path d="M14 9L17 14L13 17Z" fill="#ffffff" opacity="0.75" />
        </svg>
      );
    case 'electronics':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="7" width="22" height="18" rx="2.5" fill="#15803d" stroke="#052e16" strokeWidth="1.5" />
          <rect x="11" y="12" width="10" height="8" rx="1" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.2" />
          <path d="M8 10V22M24 10V22M12 9V12M20 9V12M12 20V23M20 20V23" stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="8" cy="10" r="1.4" fill="#fde047" />
        </svg>
      );
    case 'herb':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 26V13" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 21C10 21 6 17 7 12C12 12 16 15 16 21Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.3" />
          <path d="M16 18C22 18 26 14 25 9C20 9 16 12 16 18Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.3" />
          <circle cx="16" cy="9" r="3.5" fill="#fde047" stroke="#ca8a04" strokeWidth="1.2" />
        </svg>
      );
    case 'ammo':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="13" width="22" height="13" rx="2" fill="#4d5e3c" stroke="#1a2e05" strokeWidth="1.5" />
          <rect x="8" y="5" width="4" height="11" rx="1.5" fill="#eab308" stroke="#713f12" strokeWidth="1.1" />
          <rect x="14" y="5" width="4" height="11" rx="1.5" fill="#eab308" stroke="#713f12" strokeWidth="1.1" />
          <rect x="20" y="5" width="4" height="11" rx="1.5" fill="#eab308" stroke="#713f12" strokeWidth="1.1" />
          <path d="M8 8L10 4L12 8M14 8L16 4L18 8M20 8L22 4L24 8" fill="#d97706" />
          <rect x="9" y="17" width="14" height="5" rx="1" fill="#eab308" opacity="0.8" />
        </svg>
      );

    // ───────── CONSUMABLES ─────────
    case 'fruit':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="12" cy="18" r="6" fill="#e11d48" stroke="#881337" strokeWidth="1.4" />
          <circle cx="20" cy="19" r="5.5" fill="#be123c" stroke="#881337" strokeWidth="1.4" />
          <circle cx="16" cy="13" r="5.5" fill="#f43f5e" stroke="#881337" strokeWidth="1.4" />
          <path d="M16 7C19 5 23 6 23 9C20 10 17 9 16 7Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
          <circle cx="14" cy="11.5" r="1.4" fill="#fecdd3" />
        </svg>
      );
    case 'meat':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 19C5 13 11 7 19 8C25 9 27 14 24 20C21 25 10 25 7 19Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          <ellipse cx="16" cy="15.5" rx="5.5" ry="3.5" fill="#fca5a5" opacity="0.55" />
          <circle cx="23" cy="21" r="3" fill="#fef3c7" stroke="#78350f" strokeWidth="1.3" />
        </svg>
      );
    case 'cooked_meat':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 19C5 13 11 7 18 8C24 9 25 14 22 20C19 25 9 25 6 19Z" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
          <path d="M10 12L14 19M15 11L19 18" stroke="#451a03" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M22 18L27 23" stroke="#fef3c7" strokeWidth="4" strokeLinecap="round" />
          <circle cx="27" cy="23" r="2.2" fill="#fef3c7" />
        </svg>
      );
    case 'dirty_water':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="10" y="9" width="12" height="18" rx="3" fill="#65734b" stroke="#365314" strokeWidth="1.5" />
          <rect x="13" y="4" width="6" height="5" rx="1" fill="#a8a29e" stroke="#44403c" strokeWidth="1.3" />
          <path d="M10 17C14 15 18 19 22 17V24C22 26 20 27 16 27C12 27 10 26 10 24Z" fill="#84cc16" opacity="0.45" />
          <circle cx="14" cy="21" r="1.4" fill="#bef264" />
          <circle cx="18" cy="18" r="1" fill="#bef264" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="10" y="9" width="12" height="18" rx="3.5" fill="#0284c7" stroke="#075985" strokeWidth="1.5" />
          <rect x="13" y="4" width="6" height="5" rx="1" fill="#bae6fd" stroke="#075985" strokeWidth="1.3" />
          <path d="M10 16C13 14 19 18 22 16V24C22 25.5 20 27 16 27C12 27 10 25.5 10 24Z" fill="#38bdf8" />
          <path d="M13 12V23" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case 'bottle':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="8" y="10" width="16" height="17" rx="4" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="1.6" />
          <rect x="12" y="4" width="8" height="6" rx="1.5" fill="#334155" stroke="#0f172a" strokeWidth="1.3" />
          <rect x="10" y="15" width="12" height="7" rx="1.5" fill="#e0f2fe" opacity="0.45" />
          <path d="M16 14C16 14 19 18 19 20A3 3 0 0 1 13 20C13 18 16 14 16 14Z" fill="#ffffff" />
        </svg>
      );
    case 'medkit':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="9" width="22" height="17" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          <path d="M12 9V6C12 5 13 4.5 16 4.5C19 4.5 20 5 20 6V9" stroke="#e2e8f0" strokeWidth="2" />
          <rect x="14" y="12.5" width="4" height="10" rx="0.8" fill="#ffffff" />
          <rect x="11" y="15.5" width="10" height="4" rx="0.8" fill="#ffffff" />
        </svg>
      );
    case 'antidote':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <g transform="rotate(45 16 16)">
            <rect x="13" y="8" width="6" height="14" rx="1.5" fill="#d1fae5" stroke="#065f46" strokeWidth="1.4" />
            <rect x="14" y="13" width="4" height="8" fill="#10b981" />
            <path d="M16 22V28" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M16 4V8M12 4H20" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );

    // ───────── TOOLS & ANTI-ZOMBIE WEAPONS ─────────
    case 'axe_1':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 25L22 10" stroke="#92400e" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M17 6L26 9L23 17L16 12Z" fill="#9ca3af" stroke="#374151" strokeWidth="1.4" />
          <path d="M23 8L26 9L23 17" stroke="#f3f4f6" strokeWidth="1.4" />
        </svg>
      );
    case 'axe_2':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 26L23 9" stroke="#b45309" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M16 5L27 8L24 19L15 12Z" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M24 8L27 8L24 19" stroke="#f59e0b" strokeWidth="1.8" />
        </svg>
      );
    case 'pickaxe_1':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 25L21 11" stroke="#92400e" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M11 6C17 6 23 10 26 19L22 18C20 13 16 10 10 9Z" fill="#94a3b8" stroke="#334155" strokeWidth="1.4" />
        </svg>
      );
    case 'pickaxe_2':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 25L21 11" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M10 5C18 5 24 10 27 20L22 18C20 12 16 9 10 9Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.5" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 25L19 13" stroke="#b45309" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="14" y="6" width="12" height="7" rx="1.5" transform="rotate(45 20 9.5)" fill="#64748b" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="19" y="8" width="5" height="3" transform="rotate(45 21.5 9.5)" fill="#f59e0b" />
        </svg>
      );
    case 'flashlight':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 22L18 10L22 14L10 26Z" fill="#334155" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M17 9L23 5L27 9L23 15Z" fill="#eab308" stroke="#713f12" strokeWidth="1.4" />
          <path d="M24 6L29 3M26 9L30 8" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'spiked_bat':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 26L11 21L24 5L27 8L13 23Z" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
          <path d="M17 11L13 8M20 9L24 13M21 6L21 2M15 16L11 14" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M7 23L9 25" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'machete':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 26L11 21" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M10 20L24 5C26 7 26 12 22 16L13 22Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <path d="M19 11L23 7" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'spear':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 27L22 10" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M19 10L28 4L22 13Z" fill="#e2e8f0" stroke="#334155" strokeWidth="1.4" />
        </svg>
      );
    case 'katana':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 27L10 22" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="10.5" cy="21.5" r="2.3" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
          <path d="M11 21C16 16 21 10 27 4L28 5C23 12 17 18 12 22Z" fill="#f8fafc" stroke="#475569" strokeWidth="1.2" />
        </svg>
      );
    case 'chainsaw':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="13" width="11" height="10" rx="2" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.5" />
          <path d="M6 13V9H12V13" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 16H27C28.5 16 28.5 20 27 20H15" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
          <path d="M17 15.5V20.5M20 15.5V20.5M23 15.5V20.5M26 15.5V20.5" stroke="#e2e8f0" strokeWidth="1.2" />
        </svg>
      );
    case 'crossbow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 24L22 8" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M10 6C18 6 26 14 26 22" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M10 6L14 18L26 22" stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M14 18L26 6" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'pistol':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 12H25V17H14L11 25H6L9 17H6V12Z" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="8" y="13" width="15" height="2.5" fill="#94a3b8" />
          <circle cx="24" cy="14" r="1.2" fill="#ef4444" />
        </svg>
      );
    case 'shotgun':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M3 20L9 14H28V17H14L9 23H3V20Z" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M3 20L9 14L12 17L7 23Z" fill="#92400e" />
          <rect x="15" y="17" width="8" height="3" rx="0.8" fill="#f97316" />
        </svg>
      );
    case 'rifle':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M3 18L7 14H28V16.5H19L17 23H14L15 16.5H10L6 21H3V18Z" fill="#1e293b" stroke="#020617" strokeWidth="1.4" />
          <rect x="11" y="11" width="8" height="2.5" rx="0.8" fill="#22c55e" />
          <rect x="18" y="16.5" width="4" height="5" rx="0.8" fill="#475569" />
        </svg>
      );
    case 'sniper':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M2 18L6 14H29V16H16L14 22H11.5L12.5 16H8L4.5 21H2Z" fill="#3f6212" stroke="#1a2e05" strokeWidth="1.4" />
          <rect x="10" y="10" width="10" height="3" rx="1" fill="#0ea5e9" stroke="#075985" strokeWidth="1" />
          <path d="M22 16L24 21" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'molotov':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M12 13H20L21 26H11L12 13Z" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.5" />
          <rect x="14" y="8" width="4" height="5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
          <path d="M16 3C19 5.5 19 8.5 16 10C13 8.5 13 5.5 16 3Z" fill="#fde047" stroke="#f97316" strokeWidth="1" />
          <path d="M13 18H19" stroke="#fed7aa" strokeWidth="1.5" />
        </svg>
      );

    // ───────── EQUIPMENT (ARMOR & BACKPACKS) ─────────
    case 'clothes_light':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M9 7L13 5H19L23 7L27 12L23 15L21 13V26H11V13L9 15L5 12Z" fill="#d6d3d1" stroke="#57534e" strokeWidth="1.5" />
          <path d="M16 7V26" stroke="#a8a29e" strokeWidth="1.3" />
        </svg>
      );
    case 'clothes_warm':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M9 7L13 5H19L23 7L27 12L23 16L21 14V27H11V14L9 16L5 12Z" fill="#b45309" stroke="#451a03" strokeWidth="1.5" />
          <path d="M11 6C13 9 19 9 21 6" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
          <rect x="12" y="17" width="8" height="3" rx="1" fill="#78350f" />
        </svg>
      );
    case 'clothes_hazmat':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M9 8L13 5H19L23 8L27 13L23 16L21 14V27H11V14L9 16L5 13Z" fill="#eab308" stroke="#422006" strokeWidth="1.5" />
          <rect x="12" y="7" width="8" height="5" rx="2" fill="#1f2937" stroke="#84cc16" strokeWidth="1.2" />
          <path d="M11 19H21" stroke="#1f2937" strokeWidth="2.5" />
        </svg>
      );
    case 'backpack_small':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="8" y="8" width="16" height="19" rx="4" fill="#6b705c" stroke="#283618" strokeWidth="1.5" />
          <path d="M12 8V5H20V8" stroke="#a5a58d" strokeWidth="2" />
          <rect x="10" y="16" width="12" height="8" rx="2" fill="#a5a58d" stroke="#283618" strokeWidth="1.2" />
          <rect x="14" y="13" width="4" height="3" rx="0.8" fill="#d97706" />
        </svg>
      );
    case 'backpack_large':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="6" y="7" width="20" height="20" rx="4" fill="#3f4238" stroke="#1b1c17" strokeWidth="1.5" />
          <path d="M11 7V4H21V7" stroke="#d97706" strokeWidth="2.2" />
          <rect x="9" y="15" width="14" height="9" rx="2" fill="#585d4d" stroke="#1b1c17" strokeWidth="1.3" />
          <rect x="11" y="10" width="10" height="3" rx="1" fill="#d97706" />
          <circle cx="16" cy="19" r="1.6" fill="#fbbf24" />
        </svg>
      );

    // ───────── SHELTER & DEFENSE BUILDINGS ─────────
    case 'campfire':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 25L26 21M6 21L26 25" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M16 5C21 11 23 17 19 21C17 23 15 23 13 21C9 17 11 11 16 5Z" fill="#f97316" />
          <path d="M16 10C18.5 14 19.5 18 16 21C12.5 18 13.5 14 16 10Z" fill="#fde047" />
        </svg>
      );
    case 'wall':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="7" width="24" height="18" rx="2" fill="#78502b" stroke="#292524" strokeWidth="1.5" />
          <path d="M4 13H28M4 19H28M12 7V13M20 13V19M12 19V25" stroke="#44403c" strokeWidth="1.4" />
          <rect x="4" y="14" width="24" height="3" fill="#d97706" opacity="0.7" />
        </svg>
      );
    case 'barbed_wire':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M5 24L27 8M5 8L27 24" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="11" cy="16" r="5" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="16" cy="16" r="5" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="21" cy="16" r="5" stroke="#cbd5e1" strokeWidth="1.8" />
        </svg>
      );
    case 'door':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="8" y="4" width="16" height="24" rx="2" fill="#5c3c24" stroke="#292524" strokeWidth="1.6" />
          <rect x="11" y="7" width="10" height="8" rx="1" fill="#78502b" />
          <rect x="11" y="17" width="10" height="8" rx="1" fill="#78502b" />
          <circle cx="20.5" cy="16" r="1.6" fill="#fbbf24" />
        </svg>
      );
    case 'window':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="6" width="22" height="20" rx="2" fill="#78502b" stroke="#292524" strokeWidth="1.5" />
          <rect x="8" y="9" width="16" height="14" fill="#38bdf8" opacity="0.75" />
          <path d="M16 9V23M8 16H24" stroke="#452710" strokeWidth="2" />
        </svg>
      );
    case 'floor':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M4 16L16 8L28 16L16 24Z" fill="#78502b" stroke="#292524" strokeWidth="1.5" />
          <path d="M10 12L22 20M16 8L28 16M4 16L16 24" stroke="#5c3a1d" strokeWidth="1.2" />
        </svg>
      );
    case 'roof':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M4 18L16 6L28 18H4Z" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
          <rect x="7" y="18" width="18" height="8" fill="#57534e" stroke="#292524" strokeWidth="1.4" />
        </svg>
      );
    case 'chest':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="9" width="22" height="17" rx="3" fill="#78350f" stroke="#292524" strokeWidth="1.5" />
          <path d="M5 15H27" stroke="#d97706" strokeWidth="2.5" />
          <rect x="13.5" y="13" width="5" height="6" rx="1" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
        </svg>
      );
    case 'bed':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="11" width="24" height="14" rx="2.5" fill="#5c3c24" stroke="#292524" strokeWidth="1.5" />
          <rect x="6" y="13" width="6" height="10" rx="1.5" fill="#e7e5e4" />
          <rect x="13" y="13" width="13" height="10" rx="1.5" fill="#b91c1c" />
        </svg>
      );
    case 'workbench':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="11" width="24" height="6" rx="1.5" fill="#a87449" stroke="#452710" strokeWidth="1.5" />
          <path d="M7 17V26M25 17V26" stroke="#784e2d" strokeWidth="3" strokeLinecap="round" />
          <rect x="8" y="8" width="6" height="3" fill="#94a3b8" />
          <rect x="18" y="7" width="6" height="4" rx="1" fill="#d97706" />
        </svg>
      );
    case 'garden':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="15" width="24" height="11" rx="2" fill="#5c3a1d" stroke="#292524" strokeWidth="1.5" />
          <path d="M10 15V9M16 15V7M22 15V9" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10" cy="9" r="3" fill="#4ade80" />
          <circle cx="16" cy="7" r="3.5" fill="#22c55e" />
          <circle cx="22" cy="9" r="3" fill="#4ade80" />
        </svg>
      );
    case 'water_tank':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="7" y="6" width="18" height="20" rx="4" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="9" y="13" width="14" height="9" rx="2" fill="#0ea5e9" />
          <path d="M7 11H25" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      );
    case 'generator':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="9" width="22" height="17" rx="3" fill="#3f3f46" stroke="#18181b" strokeWidth="1.5" />
          <rect x="8" y="12" width="10" height="11" rx="1.5" fill="#eab308" />
          <path d="M13 13L10 18H13L12 22L16 17H13L15 13Z" fill="#18181b" />
          <circle cx="22" cy="17" r="2.5" fill="#22c55e" />
        </svg>
      );
    case 'watchtower':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M8 27L11 13H21L24 27" stroke="#784e2d" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="8" y="7" width="16" height="7" rx="1.5" fill="#52525b" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="16" cy="10.5" r="2.5" fill="#fde047" />
        </svg>
      );
    default:
      return <Box className={className} />;
  }
};
