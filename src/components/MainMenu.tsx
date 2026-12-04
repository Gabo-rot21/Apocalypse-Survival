import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Compass,
  Globe,
  Play,
  RotateCcw,
  Settings,
  Shuffle,
  Skull,
  Sparkles,
  Trophy,
  UserCog,
  Users,
} from 'lucide-react';
import { LANGUAGES, t } from '../game/i18n';
import { fetchRankings } from '../game/online';
import {
  AccessoryStyle,
  BaseStyle,
  BaseTrimColor,
  BeardStyle,
  GameSettings,
  HairStyle,
  JacketStyle,
  Language,
  PlayerCustomization,
  RankingEntry,
  SurvivorClass,
} from '../game/types';
import { SurvivorPreview } from './SurvivorPreview';

interface MainMenuProps {
  hasSave: boolean;
  settings: GameSettings;
  customization: PlayerCustomization;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateCustomization: (patch: Partial<PlayerCustomization>) => void;
  onNewGame: (mode: 'solo' | 'online') => void;
  onContinue: (mode: 'solo' | 'online') => void;
}

const SKIN_TONES = ['#f1c6a8', '#e0b494', '#b8835e', '#7c4f31'];
const SHIRT_COLORS = ['#4b5e46', '#78350f', '#334155', '#991b1b', '#0f766e', '#581c87'];
const PANTS_COLORS = ['#2d3540', '#1c1917', '#3f3f46', '#4a3b2c', '#1e3a5f'];
const HAIR_COLORS = ['#2b211a', '#78350f', '#d97706', '#e2e8f0', '#991b1b', '#0f172a'];
const HAIR_STYLES: HairStyle[] = ['short', 'mohawk', 'long', 'buzz', 'ponytail', 'spiky'];
const JACKET_STYLES: JacketStyle[] = ['vest', 'hoodie', 'leather', 'armor'];
const BEARD_STYLES: BeardStyle[] = ['none', 'stubble', 'full'];
const ACCESSORIES: AccessoryStyle[] = ['none', 'goggles', 'cap', 'bandana', 'gas_mask', 'helmet', 'eyepatch'];
const SURVIVOR_CLASSES: SurvivorClass[] = ['scavenger', 'hunter', 'medic', 'engineer'];
const BASE_TRIMS: [BaseTrimColor, string][] = [
  ['amber', '#d97706'],
  ['olive', '#65a30d'],
  ['slate', '#64748b'],
  ['crimson', '#b91c1c'],
];

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  settings,
  customization,
  onUpdateSettings,
  onUpdateCustomization,
  onNewGame,
  onContinue,
}) => {
  const [subView, setSubView] = useState<'main' | 'settings' | 'customize' | 'rankings' | 'tutorial' | 'credits'>('main');
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [loadingRanks, setLoadingRanks] = useState(false);
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lang = settings.language;

  useEffect(() => {
    if (subView === 'rankings') {
      setLoadingRanks(true);
      fetchRankings().then((list) => {
        setRankings(list);
        setLoadingRanks(false);
      });
    }
  }, [subView]);

  const randomizeSurvivor = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    onUpdateCustomization({
      survivorClass: pick(SURVIVOR_CLASSES),
      skinTone: pick(SKIN_TONES),
      shirtColor: pick(SHIRT_COLORS),
      jacketStyle: pick(JACKET_STYLES),
      pantsColor: pick(PANTS_COLORS),
      hairStyle: pick(HAIR_STYLES),
      hairColor: pick(HAIR_COLORS),
      beard: pick(BEARD_STYLES),
      accessory: pick(ACCESSORIES),
      baseStyle: pick(['rustic', 'fortified', 'scrap_modern'] as BaseStyle[]),
      baseTrim: pick(['amber', 'olive', 'slate', 'crimson'] as BaseTrimColor[]),
    });
  };

  // Decorative floating embers & apocalyptic spores over menu backdrop
  useEffect(() => {
    const c = emberCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const particles = Array.from({ length: 56 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: 10 + Math.random() * 24,
      vy: -14 - Math.random() * 28,
      r: 1.5 + Math.random() * 2.5,
      spore: Math.random() < 0.28,
      alpha: 0.35 + Math.random() * 0.55,
    }));

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (c.width !== window.innerWidth || c.height !== window.innerHeight) {
        c.width = window.innerWidth;
        c.height = window.innerHeight;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -10) {
          p.y = c.height + 10;
          p.x = Math.random() * c.width;
        }
        if (p.x > c.width + 10) p.x = -10;
        ctx.fillStyle = p.spore
          ? `rgba(132, 204, 22, ${p.alpha * 0.65})`
          : `rgba(245, 158, 11, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-between overflow-hidden bg-[#0a0c0f]">
      {/* Generated Key Art Backdrop + Vibrant Post-Apocalyptic Color Grading */}
      <img
        src="/src/assets/images/apocalypse_menu_backdrop_1796213151842.jpg"
        alt="APOCALYPSE SURVIVAL"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#090b0f]/95 via-[#18120e]/75 to-[#0d1612]/50" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-orange-950/25 pointer-events-none" />
      <canvas ref={emberCanvasRef} className="absolute inset-0 pointer-events-none" />

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 md:px-12 py-6 flex flex-col justify-between h-full overflow-y-auto">
        {/* Top Row: Language Bar & Credits */}
        <div className="flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 text-xs text-stone-300">
            <Globe className="w-4 h-4 text-amber-400" />
            <div className="flex flex-wrap items-center gap-1 bg-black/60 border border-amber-500/30 rounded-md p-1 backdrop-blur-sm">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => onUpdateSettings({ language: l.code as Language })}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === l.code
                      ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {l.native}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setSubView('credits')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/50 border border-white/10 text-xs text-stone-300 hover:text-amber-300 hover:border-amber-500/35 transition-colors cursor-pointer"
          >
            <Award className="w-4 h-4 text-amber-400" />
            {t(lang, 'credits')}
          </button>
        </div>

        {/* Center Section */}
        {subView === 'main' && (
          <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-4">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-lime-400 tracking-wide">
                  <Skull className="w-4 h-4 text-red-400" />
                  <span>{t(lang, 'subtitle')}</span>
                </div>
                <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-orange-400 to-red-500 leading-none drop-shadow-md">
                  {t(lang, 'gameTitle')}
                </h1>
                <div className="h-0.5 w-36 bg-gradient-to-r from-amber-500 via-orange-500 to-transparent" />
              </div>

              {/* Primary Play Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                {hasSave && (
                  <button
                    onClick={() => onContinue('solo')}
                    className="sm:col-span-2 flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white font-bold rounded-lg shadow-lg shadow-orange-950/60 border border-amber-400/30 transition-transform active:scale-[0.99] cursor-pointer"
                  >
                    <Play className="w-5 h-5" />
                    {t(lang, 'continueGame')}
                  </button>
                )}

                <button
                  onClick={() => onNewGame('solo')}
                  className="flex items-center justify-center gap-2.5 px-5 py-3.5 bg-[#1b222c]/95 hover:bg-[#252e3b] text-stone-100 border border-amber-500/40 rounded-lg font-semibold shadow-md transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-amber-400" />
                  {t(lang, 'newGame')}
                </button>

                <button
                  onClick={() => onNewGame('online')}
                  className="flex items-center justify-center gap-2.5 px-5 py-3.5 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-600 hover:to-teal-600 text-white border border-emerald-400/40 rounded-lg font-semibold shadow-md transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4 text-emerald-200" />
                  {t(lang, 'playOnline')}
                </button>
              </div>

              {/* Secondary Menu Buttons (Clean & Compact) */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  onClick={() => setSubView('customize')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#141922]/90 hover:bg-[#1f2633] text-amber-200 border border-amber-500/30 rounded-md text-sm font-medium transition-colors cursor-pointer"
                >
                  <UserCog className="w-4 h-4 text-amber-400" />
                  {t(lang, 'customize')}
                </button>

                <button
                  onClick={() => setSubView('rankings')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#141922]/90 hover:bg-[#1f2633] text-stone-200 border border-white/15 rounded-md text-sm transition-colors cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-yellow-400" />
                  {t(lang, 'rankings')}
                </button>

                <button
                  onClick={() => setSubView('tutorial')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#141922]/90 hover:bg-[#1f2633] text-stone-200 border border-white/15 rounded-md text-sm transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-sky-400" />
                  {t(lang, 'tutorialBtn')}
                </button>

                <button
                  onClick={() => setSubView('settings')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#141922]/90 hover:bg-[#1f2633] text-stone-200 border border-white/15 rounded-md text-sm transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-stone-300" />
                  {t(lang, 'settings')}
                </button>
              </div>
            </div>

            {/* Right Decorative Survivor Showcase Card */}
            <div className="hidden lg:flex lg:col-span-5 justify-end">
              <div className="w-80 bg-gradient-to-b from-[#171c24]/95 to-[#101319]/95 border border-amber-500/35 rounded-xl p-5 shadow-2xl space-y-4 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2.5">
                  <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-amber-400" />
                    {t(lang, 'cust_title')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={randomizeSurvivor}
                      className="p-1 text-stone-400 hover:text-amber-300 cursor-pointer"
                      title="Randomize"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setSubView('customize')}
                      className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                    >
                      {t(lang, 'customize')} →
                    </button>
                  </div>
                </div>

                <SurvivorPreview custom={customization} size={156} />

                <div className="grid grid-cols-2 gap-2 text-xs text-stone-300">
                  <div className="bg-black/45 p-2.5 rounded-md border border-white/10 col-span-2">
                    <span className="text-stone-500 block text-[11px]">{t(lang, 'cust_class')}</span>
                    <span className="font-semibold text-emerald-300">
                      {t(lang, `class_${customization.survivorClass}`)}
                    </span>
                  </div>
                  <div className="bg-black/45 p-2.5 rounded-md border border-white/10">
                    <span className="text-stone-500 block text-[11px]">{t(lang, 'cust_jacketStyle')}</span>
                    <span className="font-medium text-amber-300">
                      {t(lang, `jacket_${customization.jacketStyle}`)}
                    </span>
                  </div>
                  <div className="bg-black/45 p-2.5 rounded-md border border-white/10">
                    <span className="text-stone-500 block text-[11px]">{t(lang, 'cust_accessory')}</span>
                    <span className="font-medium text-sky-300">
                      {t(lang, `acc_${customization.accessory}`)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EXPANDED SURVIVOR CUSTOMIZATION STUDIO */}
        {subView === 'customize' && (
          <div className="my-auto bg-[#13171e]/95 border border-amber-500/35 rounded-xl p-5 md:p-6 max-w-4xl w-full mx-auto shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-5">
              <h2 className="font-display text-2xl font-bold text-amber-300 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                {t(lang, 'cust_title')}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={randomizeSurvivor}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-amber-200 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Random
                </button>
                <button
                  onClick={() => setSubView('main')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 rounded text-xs font-semibold text-white cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> {t(lang, 'back')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Left Preview & Starter Class */}
              <div className="md:col-span-4 space-y-4">
                <SurvivorPreview custom={customization} size={162} />

                <div>
                  <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_name')}</label>
                  <input
                    type="text"
                    maxLength={18}
                    value={customization.name}
                    onChange={(e) => onUpdateCustomization({ name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0b0e13] border border-white/15 rounded text-sm text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_class')}</label>
                  <div className="space-y-1.5">
                    {SURVIVOR_CLASSES.map((cls) => (
                      <button
                        key={cls}
                        onClick={() => onUpdateCustomization({ survivorClass: cls })}
                        className={`w-full text-left px-3 py-2 rounded text-xs font-medium border transition-colors cursor-pointer ${
                          customization.survivorClass === cls
                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                            : 'bg-[#0b0e13] border-white/10 text-stone-300 hover:border-white/25'
                        }`}
                      >
                        {t(lang, `class_${cls}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Appearance & Shelter Studio */}
              <div className="md:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_shirt')}</label>
                    <div className="flex flex-wrap gap-2">
                      {SHIRT_COLORS.map((col) => (
                        <button
                          key={col}
                          onClick={() => onUpdateCustomization({ shirtColor: col })}
                          style={{ backgroundColor: col }}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            customization.shirtColor === col ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_skin')}</label>
                    <div className="flex gap-2">
                      {SKIN_TONES.map((col) => (
                        <button
                          key={col}
                          onClick={() => onUpdateCustomization({ skinTone: col })}
                          style={{ backgroundColor: col }}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            customization.skinTone === col ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_jacketStyle')}</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {JACKET_STYLES.map((jk) => (
                      <button
                        key={jk}
                        onClick={() => onUpdateCustomization({ jacketStyle: jk })}
                        className={`px-2.5 py-2 rounded text-xs font-medium border cursor-pointer ${
                          customization.jacketStyle === jk
                            ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                            : 'bg-[#0b0e13] border-white/10 text-stone-300'
                        }`}
                      >
                        {t(lang, `jacket_${jk}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_pants')}</label>
                    <div className="flex gap-2">
                      {PANTS_COLORS.map((col) => (
                        <button
                          key={col}
                          onClick={() => onUpdateCustomization({ pantsColor: col })}
                          style={{ backgroundColor: col }}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            customization.pantsColor === col ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_hairColor')}</label>
                    <div className="flex gap-2">
                      {HAIR_COLORS.map((hc) => (
                        <button
                          key={hc}
                          onClick={() => onUpdateCustomization({ hairColor: hc })}
                          style={{ backgroundColor: hc }}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            customization.hairColor === hc ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_hair')}</label>
                    <select
                      value={customization.hairStyle}
                      onChange={(e) =>
                        onUpdateCustomization({ hairStyle: e.target.value as HairStyle })
                      }
                      className="w-full px-2.5 py-2 bg-[#0b0e13] border border-white/15 rounded text-xs text-stone-100"
                    >
                      {HAIR_STYLES.map((hs) => (
                        <option key={hs} value={hs}>
                          {hs.charAt(0).toUpperCase() + hs.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_beard')}</label>
                    <select
                      value={customization.beard}
                      onChange={(e) =>
                        onUpdateCustomization({ beard: e.target.value as BeardStyle })
                      }
                      className="w-full px-2.5 py-2 bg-[#0b0e13] border border-white/15 rounded text-xs text-stone-100"
                    >
                      {BEARD_STYLES.map((b) => (
                        <option key={b} value={b}>
                          {t(lang, `beard_${b}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_accessory')}</label>
                    <select
                      value={customization.accessory}
                      onChange={(e) =>
                        onUpdateCustomization({ accessory: e.target.value as AccessoryStyle })
                      }
                      className="w-full px-2.5 py-2 bg-[#0b0e13] border border-white/15 rounded text-xs text-stone-100"
                    >
                      {ACCESSORIES.map((acc) => (
                        <option key={acc} value={acc}>
                          {t(lang, `acc_${acc}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-white/10">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_baseStyle')}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['rustic', 'fortified', 'scrap_modern'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => onUpdateCustomization({ baseStyle: st })}
                          className={`px-2 py-2 rounded text-xs font-medium border cursor-pointer ${
                            customization.baseStyle === st
                              ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                              : 'bg-[#0b0e13] border-white/10 text-stone-300'
                          }`}
                        >
                          {t(lang, `style_${st}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_baseTrim')}</label>
                    <div className="flex gap-2 pt-1">
                      {BASE_TRIMS.map(([key, hex]) => (
                        <button
                          key={key}
                          onClick={() => onUpdateCustomization({ baseTrim: key })}
                          style={{ backgroundColor: hex }}
                          className={`w-7 h-7 rounded-sm border-2 cursor-pointer ${
                            customization.baseTrim === key ? 'border-white scale-110' : 'border-transparent'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RANKINGS VIEW */}
        {subView === 'rankings' && (
          <div className="my-auto bg-[#13171d]/95 border border-amber-500/30 rounded-xl p-6 max-w-2xl w-full mx-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-bold text-yellow-400 flex items-center gap-2">
                <Trophy className="w-6 h-6" /> {t(lang, 'panel_rankings')}
              </h2>
              <button
                onClick={() => setSubView('main')}
                className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> {t(lang, 'back')}
              </button>
            </div>

            {loadingRanks ? (
              <p className="text-sm text-stone-400 py-8 text-center">Loading...</p>
            ) : rankings.length === 0 ? (
              <p className="text-sm text-stone-400 py-8 text-center">{t(lang, 'rankEmpty')}</p>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-stone-400 border-b border-white/10">
                    <tr>
                      <th className="py-2 pr-2">{t(lang, 'rankPos')}</th>
                      <th className="py-2 pr-3">{t(lang, 'rankPlayer')}</th>
                      <th className="py-2 pr-3">{t(lang, 'rankScore')}</th>
                      <th className="py-2 pr-3">{t(lang, 'rankDays')}</th>
                      <th className="py-2 pr-3">{t(lang, 'rankKills')}</th>
                      <th className="py-2">{t(lang, 'rankMode')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono-num">
                    {rankings.map((r, i) => (
                      <tr key={r.id} className="text-stone-200">
                        <td className="py-2 pr-2 text-amber-400 font-bold">{i + 1}</td>
                        <td className="py-2 pr-3 font-sans font-semibold">{r.name}</td>
                        <td className="py-2 pr-3 text-emerald-400 font-bold">{r.score}</td>
                        <td className="py-2 pr-3">{r.days}</td>
                        <td className="py-2 pr-3 text-red-400">{r.zombiesKilled}</td>
                        <td className="py-2 font-sans text-stone-400">{t(lang, `mode_${r.mode}`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TUTORIAL VIEW */}
        {subView === 'tutorial' && (
          <div className="my-auto bg-[#13171d]/95 border border-sky-500/30 rounded-xl p-6 max-w-xl w-full mx-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-bold text-sky-400">{t(lang, 'tutorialTitle')}</h2>
              <button
                onClick={() => setSubView('main')}
                className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> {t(lang, 'back')}
              </button>
            </div>
            <div className="space-y-3 text-sm text-stone-200">
              {[0, 1, 2, 3, 4].map((step) => (
                <div key={step} className="flex items-start gap-3 bg-[#0c0f13] border border-white/10 p-3 rounded-md">
                  <span className="font-mono-num font-bold text-amber-400">{step + 1}.</span>
                  <span>{t(lang, `tut_step_${step}`)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS VIEW */}
        {subView === 'settings' && (
          <div className="my-auto bg-[#13171d]/95 border border-white/15 rounded-xl p-6 max-w-md w-full mx-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-bold text-stone-100">{t(lang, 'settings')}</h2>
              <button
                onClick={() => setSubView('main')}
                className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> {t(lang, 'back')}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-stone-300 mb-1">
                <span>{t(lang, 'volMaster')}</span>
                <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            {(
              [
                ['musicEnabled', 'musicToggle'],
                ['sfxEnabled', 'sfxToggle'],
                ['showMinimap', 'minimapToggle'],
                ['highQualityLighting', 'lightingToggle'],
                ['autoSaveEnabled', 'autosaveToggle'],
                ['showTutorial', 'tutorialToggle'],
              ] as const
            ).map(([field, labelKey]) => (
              <label key={field} className="flex items-center justify-between text-sm text-stone-200 cursor-pointer">
                <span>{t(lang, labelKey)}</span>
                <input
                  type="checkbox"
                  checked={settings[field]}
                  onChange={(e) => onUpdateSettings({ [field]: e.target.checked })}
                  className="w-4 h-4 accent-amber-500"
                />
              </label>
            ))}
          </div>
        )}

        {/* CREDITS VIEW */}
        {subView === 'credits' && (
          <div className="my-auto bg-[#13171d]/95 border border-white/15 rounded-xl p-6 max-w-md w-full mx-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-bold text-stone-100">{t(lang, 'credits')}</h2>
              <button
                onClick={() => setSubView('main')}
                className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> {t(lang, 'back')}
              </button>
            </div>
            <p className="text-sm text-stone-300 leading-relaxed">{t(lang, 'creditsText')}</p>
            <p className="text-xs text-stone-400 leading-relaxed">{t(lang, 'controlsHint')}</p>
          </div>
        )}

        <p className="text-xs text-stone-400/90 max-w-3xl shrink-0">{t(lang, 'controlsHint')}</p>
      </div>
    </div>
  );
};
