import { BookOpen, ChevronLeft, ChevronRight, Landmark, Pause, Play, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { computeFrameDelta, frameDampFactor } from '@/shared/lib/canvasSprites';
import { cn } from '@/shared/lib/cn';

import {
  HERITAGE_ARTWORKS,
  HERITAGE_CATEGORY_TABS,
  isHeritageInlineSvg,
  type HeritageArtwork,
  type HeritageCategory,
  type HeritageCategoryTab,
} from './heritageArtworksData';

export {
  HERITAGE_ARTWORKS,
  HERITAGE_CATEGORY_TABS,
  isHeritageInlineSvg,
  type HeritageArtwork,
  type HeritageCategory,
  type HeritageCategoryTab,
};

const ROTATION_INTERVAL_MS = 20000;
const SLIDE_TRANSITION_MS = 350;

/**
 * Minh họa đồ họa toàn khung (`w-full h-full`) đa lớp Vàng Đồng – Giấy Dó – Chàm Ngọc:
 * - Bản vẽ Điển tịch Giấy Dó Việt Nam sắc nét riêng cho Đại thành Toán pháp (16) & Lập thành Toán pháp (17).
 * - Đồ họa kiến trúc cổ truyền, bản đồ – mộc bản và hình học – thiên văn học kinh điển cho mọi tác phẩm khi ngoại tuyến.
 */
export function HeritageFallbackIllustration({
  artwork,
  compact = false,
}: {
  readonly artwork: HeritageArtwork;
  readonly compact?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const indigoBgId = `lu-her-bg-${uid}`;
  const goldGradId = `lu-her-gold-${uid}`;
  const paperGradId = `lu-her-paper-${uid}`;

  const renderHeaderLabel = !compact && (
    <g>
      <rect
        x="110"
        y="344"
        width="420"
        height="42"
        rx="10"
        fill="#0D1824"
        fillOpacity="0.88"
        stroke="#D4A853"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <text
        x="320"
        y="362"
        textAnchor="middle"
        fill="#FAF5E8"
        fontFamily="serif"
        fontSize="13.5"
        fontWeight="700"
      >
        {artwork.shortTitle} · {artwork.artistOrOrigin}
      </text>
      <text
        x="320"
        y="378"
        textAnchor="middle"
        fill="#E5B85B"
        fontFamily="monospace"
        fontSize="10"
        letterSpacing="1.2"
      >
        {artwork.yearOrEra}
      </text>
    </g>
  );

  // =====================================================================
  // MỤC 03: MELENCOLIA I (ALBRECHT DÜRER, 1514) — ĐỒ HỌA KHẮC ĐỒNG TOÀN KHUNG
  // =====================================================================
  if (artwork.id === 'melencolia-i') {
    return (
      <svg
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full select-none"
        aria-label={`Minh họa học thuật cho ${artwork.title}`}
      >
        <defs>
          <linearGradient id={indigoBgId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10212E" />
            <stop offset="55%" stopColor="#183244" />
            <stop offset="100%" stopColor="#0D1822" />
          </linearGradient>
        </defs>
        <rect width="640" height="400" fill={`url(#${indigoBgId})`} />
        <rect
          x="16"
          y="16"
          width="608"
          height="368"
          rx="14"
          fill="none"
          stroke="#D4A853"
          strokeOpacity="0.48"
          strokeWidth="1.2"
        />

        {/* Sao chổi & tia hào quang trên biển */}
        <circle cx="130" cy="96" r="34" fill="#E5B85B" fillOpacity="0.16" />
        <circle cx="130" cy="96" r="10" fill="#FAF5E8" fillOpacity="0.9" />
        <path
          d="M 130 96 L 236 46 M 130 96 L 250 90 M 130 96 L 228 144"
          stroke="#E5B85B"
          strokeOpacity="0.52"
          strokeWidth="1.1"
          strokeDasharray="4 4"
        />

        {/* Khối đa diện cụt nổi tiếng của Dürer */}
        <g stroke="#FAF5E8" strokeWidth="1.7" strokeLinejoin="round">
          <polygon
            points="178,136 266,118 310,190 274,288 188,306 140,238"
            fill="#1B3B4B"
            fillOpacity="0.88"
          />
          <polygon points="178,136 266,118 248,172 188,186" fill="#E5B85B" fillOpacity="0.25" />
          <line x1="188" y1="186" x2="248" y2="172" stroke="#E5B85B" strokeWidth="1.4" />
          <line x1="248" y1="172" x2="310" y2="190" stroke="#E5B85B" strokeWidth="1.4" />
          <line x1="248" y1="172" x2="232" y2="262" stroke="#DCE6E2" strokeOpacity="0.85" />
          <line x1="232" y1="262" x2="274" y2="288" stroke="#DCE6E2" strokeOpacity="0.85" />
          <line x1="232" y1="262" x2="188" y2="306" stroke="#DCE6E2" strokeOpacity="0.85" />
          <line x1="188" y1="186" x2="140" y2="238" stroke="#DCE6E2" strokeOpacity="0.85" />
        </g>

        {/* Quả cầu trắc lượng & Compa */}
        <circle cx="344" cy="284" r="32" fill="#142834" stroke="#E5B85B" strokeWidth="1.6" />
        <ellipse
          cx="344"
          cy="284"
          rx="32"
          ry="11"
          fill="none"
          stroke="#DCE6E2"
          strokeOpacity="0.55"
          strokeDasharray="3 3"
        />
        <g stroke="#E5B85B" strokeWidth="1.7" fill="none" strokeLinecap="round">
          <circle cx="424" cy="222" r="4.5" fill="#E5B85B" />
          <path d="M 424 226 L 392 310 M 424 226 L 456 308" />
          <path d="M 402 276 Q 424 284 446 276" strokeOpacity="0.85" />
        </g>

        {/* Ma phương bậc 4 của Dürer */}
        <g transform="translate(392, 54)">
          <rect
            x="0"
            y="0"
            width="160"
            height="136"
            rx="8"
            fill="#0D1822"
            stroke="#E5B85B"
            strokeWidth="1.4"
          />
          <g stroke="#E5B85B" strokeOpacity="0.35" strokeWidth="0.9">
            <line x1="40" y1="0" x2="40" y2="136" />
            <line x1="80" y1="0" x2="80" y2="136" />
            <line x1="120" y1="0" x2="120" y2="136" />
            <line x1="0" y1="34" x2="160" y2="34" />
            <line x1="0" y1="68" x2="160" y2="68" />
            <line x1="0" y1="102" x2="160" y2="102" />
          </g>
          <g
            fill="#FAF5E8"
            fontFamily="monospace"
            fontSize="13"
            fontWeight="600"
            textAnchor="middle"
          >
            <text x="20" y="22">
              16
            </text>
            <text x="60" y="22">
              3
            </text>
            <text x="100" y="22">
              2
            </text>
            <text x="140" y="22">
              13
            </text>
            <text x="20" y="56">
              5
            </text>
            <text x="60" y="56">
              10
            </text>
            <text x="100" y="56">
              11
            </text>
            <text x="140" y="56">
              8
            </text>
            <text x="20" y="90">
              9
            </text>
            <text x="60" y="90">
              6
            </text>
            <text x="100" y="90">
              7
            </text>
            <text x="140" y="90">
              12
            </text>
            <text x="20" y="124">
              4
            </text>
            <text x="60" y="124" fill="#E5B85B">
              15
            </text>
            <text x="100" y="124" fill="#E5B85B">
              14
            </text>
            <text x="140" y="124">
              1
            </text>
          </g>
        </g>

        {renderHeaderLabel}
      </svg>
    );
  }

  // =====================================================================
  // CÁC TÁC PHẨM KHÁC KHI NGOẠI TUYẾN / LỖI TẢI ẢNH: ĐỒ HỌA KIẾN TRÚC & KHOA HỌC ĐA LỚP TOÀN KHUNG
  // =====================================================================
  const isVnArch =
    artwork.id === 'khue-van-cac' ||
    artwork.id === 'chua-mot-cot-1049' ||
    artwork.id === 'thap-but-dai-nghien-1865' ||
    artwork.id === 'truong-quoc-hoc-hue-1896' ||
    artwork.id === 'gac-chuong-chua-keo-1632' ||
    artwork.id === 'dai-hoc-dong-duong-1906' ||
    artwork.id === 'ngo-mon-dien-thai-hoa' ||
    artwork.id === 'hoang-thanh-thang-long' ||
    artwork.id === 'thap-cham-my-son' ||
    artwork.id === 'thap-pho-minh';

  const isCelestial =
    artwork.category === 'math-astronomy' ||
    artwork.id === 'nguoi-chiem-tinh' ||
    artwork.id === 'nguoi-vitruvius' ||
    artwork.id === 'truong-hoc-athena';

  const isGeometry = artwork.category === 'architecture-art';

  return (
    <svg
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full select-none"
      aria-label={`Minh họa học thuật cho ${artwork.title}`}
    >
      <defs>
        <linearGradient id={indigoBgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10212E" />
          <stop offset="50%" stopColor="#183244" />
          <stop offset="100%" stopColor="#0C1722" />
        </linearGradient>
        <radialGradient id={paperGradId} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#E5B85B" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#D4A853" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#10212E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF3D1" />
          <stop offset="50%" stopColor="#E5B85B" />
          <stop offset="100%" stopColor="#C8963E" />
        </linearGradient>
      </defs>

      {/* Nền Chàm Hoàng Gia & Hào quang Hổ Phách */}
      <rect width="640" height="400" fill={`url(#${indigoBgId})`} />
      <circle cx="320" cy="180" r="210" fill={`url(#${paperGradId})`} />

      {/* Đường viền khung bảo tàng kép */}
      <rect
        x="16"
        y="16"
        width="608"
        height="368"
        rx="14"
        fill="none"
        stroke="#D4A853"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <rect
        x="26"
        y="26"
        width="588"
        height="348"
        rx="10"
        fill="none"
        stroke="#FAF5E8"
        strokeOpacity="0.14"
        strokeDasharray="4 6"
      />

      {/* Họa tiết đồng tâm Trống Đồng mờ */}
      <circle cx="320" cy="182" r="146" fill="none" stroke="#D4A853" strokeOpacity="0.16" />
      <circle
        cx="320"
        cy="182"
        r="116"
        fill="none"
        stroke="#D4A853"
        strokeOpacity="0.22"
        strokeDasharray="5 5"
      />

      {isVnArch ? (
        <g stroke={`url(#${goldGradId})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Mái đao cong nhiều tầng cổ truyền Việt Nam & Bóng nước phản chiếu */}
          <path
            d="M 196 156 Q 256 142 320 92 Q 384 142 444 156 Z"
            fill="#E5B85B"
            fillOpacity="0.18"
            strokeWidth="1.8"
          />
          <path
            d="M 224 198 Q 272 186 320 144 Q 368 186 416 198 Z"
            fill="#FAF5E8"
            fillOpacity="0.12"
            strokeWidth="1.6"
          />
          <rect
            x="246"
            y="198"
            width="148"
            height="68"
            fill="#142834"
            fillOpacity="0.72"
            strokeWidth="1.5"
          />
          <circle cx="320" cy="162" r="16" fill="#FAF5E8" fillOpacity="0.18" strokeWidth="1.5" />
          {[268, 294, 346, 372].map((px) => (
            <line key={px} x1={px} y1="198" x2={px} y2="266" strokeWidth="2.1" />
          ))}
          {/* Đường soi bóng mặt hồ */}
          <line x1="170" y1="274" x2="470" y2="274" strokeOpacity="0.6" strokeWidth="1.4" />
          <line
            x1="210"
            y1="288"
            x2="430"
            y2="288"
            stroke="#FAF5E8"
            strokeOpacity="0.32"
            strokeDasharray="8 6"
          />
          <line x1="240" y1="302" x2="400" y2="302" strokeOpacity="0.22" strokeDasharray="5 7" />
        </g>
      ) : isCelestial ? (
        <g stroke={`url(#${goldGradId})`} fill="none" strokeWidth="1.45">
          <circle cx="320" cy="182" r="18" fill="#E5B85B" fillOpacity="0.28" />
          <circle cx="320" cy="182" r="54" strokeOpacity="0.72" />
          <ellipse
            cx="320"
            cy="182"
            rx="124"
            ry="66"
            transform="rotate(-22 320 182)"
            stroke="#FAF5E8"
            strokeOpacity="0.68"
          />
          <ellipse
            cx="320"
            cy="182"
            rx="118"
            ry="58"
            transform="rotate(28 320 182)"
            stroke="#38BDF8"
            strokeOpacity="0.62"
          />
          <polygon points="320,96 394,226 246,226" stroke="#E5B85B" strokeOpacity="0.58" />
          <circle cx="394" cy="152" r="5" fill="#FAF5E8" stroke="none" />
          <circle cx="242" cy="204" r="4.5" fill="#38BDF8" stroke="none" />
        </g>
      ) : isGeometry ? (
        <g stroke={`url(#${goldGradId})`} fill="none" strokeWidth="1.5">
          <rect
            x="230"
            y="92"
            width="180"
            height="180"
            fill="#142834"
            fillOpacity="0.5"
            stroke="#FAF5E8"
            strokeOpacity="0.58"
          />
          <polygon
            points="320,82 414,150 378,260 262,260 226,150"
            fill="#E5B85B"
            fillOpacity="0.16"
          />
          <polygon points="320,104 378,244 262,244" stroke="#38BDF8" strokeOpacity="0.75" />
          <path d="M 188 182 H 452 M 320 68 V 296" stroke="#E5B85B" strokeOpacity="0.32" />
          <circle cx="320" cy="182" r="4" fill="#FAF5E8" stroke="none" />
        </g>
      ) : (
        /* Di sản Bản đồ, Mộc bản, Bia ký & Trống đồng Việt Nam */
        <g stroke={`url(#${goldGradId})`} fill="none" strokeWidth="1.45">
          <rect
            x="200"
            y="84"
            width="240"
            height="196"
            rx="10"
            fill="#FAF5E8"
            fillOpacity="0.08"
            strokeOpacity="0.65"
          />
          <circle cx="320" cy="182" r="70" strokeOpacity="0.6" />
          <circle
            cx="320"
            cy="182"
            r="46"
            stroke="#FAF5E8"
            strokeOpacity="0.45"
            strokeDasharray="3 4"
          />
          <path
            d="M 320 112 L 331 158 L 378 146 L 340 176 L 384 190 L 338 198 L 366 236 L 326 208 L 320 248 L 314 208 L 274 236 L 302 198 L 256 190 L 300 176 L 262 146 L 309 158 Z"
            fill="#E5B85B"
            fillOpacity="0.24"
          />
          <circle cx="320" cy="182" r="4.5" fill="#FAF5E8" stroke="none" />
        </g>
      )}

      {renderHeaderLabel}
    </svg>
  );
}

export function HeritageArtShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');
  const [isPaused, setIsPaused] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isMetadataOpen, setIsMetadataOpen] = useState(false);

  const imgMotionRef = useRef<HTMLImageElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const motionRafRef = useRef<number>(0);
  const transitionTimerRef = useRef<number>(0);
  const parallaxStateRef = useRef({
    curX: 0,
    curY: 0,
    curScale: 1,
    targetX: 0,
    targetY: 0,
    targetScale: 1,
    px: 0.5,
    py: 0.5,
    active: false,
    lastNow: 0,
  });

  const totalArtworks = HERITAGE_ARTWORKS.length;
  const currentArtwork = HERITAGE_ARTWORKS[currentIndex] ?? HERITAGE_ARTWORKS[0]!;
  const nextIndex = (currentIndex + 1) % totalArtworks;
  const thirdIndex = (currentIndex + 2) % totalArtworks;
  const nextArtwork = HERITAGE_ARTWORKS[nextIndex] ?? HERITAGE_ARTWORKS[0]!;
  const thirdArtwork = HERITAGE_ARTWORKS[thirdIndex] ?? HERITAGE_ARTWORKS[0]!;

  const goToArtwork = useCallback(
    (newIndex: number, direction: 'next' | 'prev' = 'next') => {
      setImageError(false);
      setSlideDirection(direction);
      if (transitionTimerRef.current !== 0) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = 0;
      }
      if (prefersReducedMotion) {
        setCurrentIndex((newIndex + totalArtworks) % totalArtworks);
        return;
      }
      setIsTransitioning(true);
      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = 0;
        setCurrentIndex((newIndex + totalArtworks) % totalArtworks);
        setIsTransitioning(false);
      }, SLIDE_TRANSITION_MS);
    },
    [prefersReducedMotion, totalArtworks],
  );

  const handleNext = useCallback(() => {
    goToArtwork(currentIndex + 1, 'next');
  }, [currentIndex, goToArtwork]);

  const handlePrev = useCallback(() => {
    goToArtwork(currentIndex - 1, 'prev');
  }, [currentIndex, goToArtwork]);

  // Luân phiên tự động mỗi 20 giây khi không tạm dừng do hover hoặc đang đọc lược sử
  useEffect(() => {
    if (isPaused || isMetadataOpen) {
      return;
    }
    const timer = window.setInterval(() => {
      handleNext();
    }, ROTATION_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [handleNext, isMetadataOpen, isPaused]);

  // Dọn dẹp animation frame & timer khi unmount
  useEffect(() => {
    return () => {
      if (motionRafRef.current !== 0) {
        window.cancelAnimationFrame(motionRafRef.current);
      }
      if (transitionTimerRef.current !== 0) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  // Chuyển động vi sai tinh tế 120fps+ (±4px + scale 1.03) với exponential damping bên trong khung ảnh
  const ensureParallaxTick = useCallback(() => {
    if (motionRafRef.current !== 0) return;
    parallaxStateRef.current.lastNow = performance.now();

    const step = (now: number) => {
      const state = parallaxStateRef.current;
      const { dtSeconds } = computeFrameDelta(now, state.lastNow || now);
      state.lastNow = now;
      const damp = frameDampFactor(12, dtSeconds);

      state.curX += (state.targetX - state.curX) * damp;
      state.curY += (state.targetY - state.curY) * damp;
      state.curScale += (state.targetScale - state.curScale) * damp;

      if (imgMotionRef.current) {
        imgMotionRef.current.style.transform = `translate3d(${state.curX.toFixed(2)}px, ${state.curY.toFixed(2)}px, 0px) scale(${state.curScale.toFixed(4)})`;
      }
      if (glareRef.current) {
        if (state.active) {
          glareRef.current.style.opacity = '1';
          glareRef.current.style.background = `radial-gradient(circle 220px at ${(state.px * 100).toFixed(1)}% ${(state.py * 100).toFixed(1)}%, rgba(255, 248, 224, 0.24), rgba(229, 184, 105, 0.08) 45%, transparent 72%)`;
        } else {
          glareRef.current.style.opacity = '0';
        }
      }

      const settled =
        Math.abs(state.targetX - state.curX) < 0.02 &&
        Math.abs(state.targetY - state.curY) < 0.02 &&
        Math.abs(state.targetScale - state.curScale) < 0.0005;

      if (!settled) {
        motionRafRef.current = window.requestAnimationFrame(step);
      } else {
        state.curX = state.targetX;
        state.curY = state.targetY;
        state.curScale = state.targetScale;
        if (imgMotionRef.current) {
          imgMotionRef.current.style.transform = `translate3d(${state.curX.toFixed(2)}px, ${state.curY.toFixed(2)}px, 0px) scale(${state.curScale.toFixed(4)})`;
        }
        motionRafRef.current = 0;
      }
    };

    motionRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const handleImageMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    parallaxStateRef.current.targetX = (px - 0.5) * 8;
    parallaxStateRef.current.targetY = (py - 0.5) * 8;
    parallaxStateRef.current.targetScale = 1.03;
    parallaxStateRef.current.px = px;
    parallaxStateRef.current.py = py;
    parallaxStateRef.current.active = true;
    ensureParallaxTick();
  };

  const handleImageMouseLeave = () => {
    parallaxStateRef.current.targetX = 0;
    parallaxStateRef.current.targetY = 0;
    parallaxStateRef.current.targetScale = 1;
    parallaxStateRef.current.active = false;
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
    if (prefersReducedMotion) {
      if (imgMotionRef.current) {
        imgMotionRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
      }
      return;
    }
    ensureParallaxTick();
  };

  const formattedIndex = String(currentIndex + 1).padStart(2, '0');
  const formattedTotal = String(totalArtworks).padStart(2, '0');

  const ambientGlowStyle =
    'radial-gradient(circle at 50% 45%, rgba(212, 163, 115, 0.32), rgba(22, 50, 79, 0.34) 48%, transparent 75%)';

  const stackShellTransition = 'transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)]';

  const slideHiddenClass =
    slideDirection === 'next' ? '-translate-x-5 opacity-0' : 'translate-x-5 opacity-0';

  return (
    <div
      data-testid="heritage-art-showcase"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative mx-auto w-full max-w-[780px] pb-6"
    >
      {/* Quầng sáng dịu tiệp bầu trời đêm và biển mây Hoàng Liên Sơn */}
      <div
        data-testid="heritage-ambient-glow"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-[2.5rem] blur-3xl transition-all duration-700"
        style={{ background: ambientGlowStyle }}
      />

      {/* LỚP XẾP CHỒNG 3: Thẻ thẳng góc sâu phía sau (z-10) */}
      <button
        type="button"
        onClick={() => goToArtwork(thirdIndex, 'next')}
        aria-label={`Chuyển đến tác phẩm kế thứ hai: ${thirdArtwork.title}`}
        data-testid="heritage-stack-card-3"
        className={cn(
          'absolute inset-x-0 top-0 bottom-6 z-10 origin-bottom cursor-pointer overflow-hidden rounded-3xl border shadow-md',
          'translate-y-4 scale-[0.92] opacity-45 hover:opacity-65',
          stackShellTransition,
          'border-[#E8A85A]/35 bg-[#0E221E]/88',
        )}
      >
        <div className="flex h-full w-full flex-col justify-between p-6 opacity-55">
          <div className="h-4 w-32 rounded bg-[#C5A262]/20" />
          <div className="my-auto flex h-[320px] items-center justify-center overflow-hidden rounded-xl border border-[#C5A262]/20 bg-[#102621]/60">
            <span className="font-mono text-[11px] tracking-widest text-[#E5C158]/70 uppercase">
              {thirdArtwork.yearOrEra}
            </span>
          </div>
          <div className="h-3 w-48 rounded bg-[#C5A262]/20" />
        </div>
      </button>

      {/* LỚP XẾP CHỒNG 2: Thẻ thẳng góc tầng giữa (z-20) */}
      <button
        type="button"
        onClick={handleNext}
        aria-label={`Chuyển sang tác phẩm kế tiếp: ${nextArtwork.title}`}
        data-testid="heritage-stack-card-2"
        className={cn(
          'absolute inset-x-0 top-0 bottom-6 z-20 origin-bottom cursor-pointer overflow-hidden rounded-3xl border shadow-lg',
          'translate-y-2 scale-[0.96] opacity-75 hover:opacity-90',
          stackShellTransition,
          'border-[#E8A85A]/45 bg-[#112722]/92',
        )}
      >
        <div className="flex h-full w-full flex-col justify-between p-6 opacity-80">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-widest text-[#E5C158] uppercase">
            <span>TIẾP THEO</span>
            <span>{nextArtwork.yearOrEra}</span>
          </div>
          <div className="my-auto flex h-[340px] flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#C5A262]/25 bg-[#102621]/70 p-4 text-center">
            <span className="font-serif text-base font-semibold text-[#F8F6F0]/85">
              {nextArtwork.title}
            </span>
            <span className="font-mono text-[11px] text-[#D1DCD6]/75">
              {nextArtwork.artistOrOrigin}
            </span>
          </div>
          <p className="truncate font-serif text-sm font-semibold text-[#E5C158]">
            {nextArtwork.title}
          </p>
        </div>
      </button>

      {/* LỚP TIỀN CẢNH (z-30): Khung thẻ đứng phẳng 100% (rotate-0), nút bấm cố định dễ thao tác */}
      <div
        data-testid="heritage-active-card"
        className="relative z-30 flex w-full scale-100 rotate-0 flex-col overflow-hidden rounded-3xl border border-[#E8A85A]/50 bg-[#122623]/84 p-5 text-[#FFF9F0] shadow-[0_24px_55px_-16px_rgba(9,24,22,0.65)] backdrop-blur-xl transition-colors duration-700 sm:p-7"
      >
        {/* Viền ánh sáng nhẹ phía trên */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#E3B448]/70 to-transparent"
        />

        {/* Top Header Bar */}
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-3.5 w-3.5 text-[#F6D383]" aria-hidden="true" />
            <span className="font-mono text-[10px] font-semibold tracking-widest text-[#F6D383] uppercase">
              DI SẢN HỌC THUẬT &amp; NGHỆ THUẬT
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] font-medium text-[#E6E0D4]/85">
              {formattedIndex} / {formattedTotal}
            </span>

            {/* Dots Indicator */}
            <div className="hidden items-center gap-1.5 sm:flex" role="tablist">
              {HERITAGE_ARTWORKS.map((art, idx) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => goToArtwork(idx, idx >= currentIndex ? 'next' : 'prev')}
                  aria-label={`Chuyển đến tác phẩm ${idx + 1}: ${art.title}`}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-all duration-300',
                    idx === currentIndex
                      ? 'w-5 bg-[#F6D383]'
                      : 'w-1.5 bg-white/25 hover:bg-[#86EFAC]',
                  )}
                />
              ))}
            </div>

            {/* Nút điều khiển lật trang (w-8 h-8 rounded-full dễ bấm) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Tác phẩm trước"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#F4F1EA] transition-all duration-200 hover:scale-105 hover:border-[#F6D383] hover:bg-white/20 hover:text-[#F6D383] active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? 'Tiếp tục trình chiếu tác phẩm' : 'Tạm dừng trình chiếu'}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#F4F1EA] transition-all duration-200 hover:scale-105 hover:border-[#F6D383] hover:bg-white/20 hover:text-[#F6D383] active:scale-95"
              >
                {isPaused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Tác phẩm tiếp theo"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#F4F1EA] transition-all duration-200 hover:scale-105 hover:border-[#F6D383] hover:bg-white/20 hover:text-[#F6D383] active:scale-95"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Frame Trưng bày Hình ảnh: Khung ngoài đứng yên, chỉ ảnh bên trong scale(1.03) + vi sai ±4px */}
        <div
          data-testid="heritage-art-frame"
          onMouseMove={handleImageMouseMove}
          onMouseLeave={handleImageMouseLeave}
          className="relative flex h-[350px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#E5B869]/35 bg-[#112722]/85 p-3 shadow-inner transition-colors duration-300 hover:border-[#F6D383]/65 md:h-[425px] xl:h-[460px]"
        >
          {imageError || isHeritageInlineSvg(currentArtwork) ? (
            <div
              data-testid="heritage-svg-fallback"
              className="flex h-full w-full items-center justify-center"
            >
              <HeritageFallbackIllustration artwork={currentArtwork} />
            </div>
          ) : (
            <img
              ref={imgMotionRef}
              src={currentArtwork.imageSrc}
              alt={currentArtwork.alt}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              style={{ backfaceVisibility: 'hidden' }}
              className={cn(
                'mx-auto h-full w-full object-contain transition-opacity duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform select-none',
                isTransitioning ? slideHiddenClass : 'translate-x-0 opacity-100',
              )}
            />
          )}

          {/* Ánh sáng viền dịu bám theo con trỏ bên trong khung ảnh */}
          <div
            ref={glareRef}
            data-testid="heritage-foil-glare"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen transition-opacity duration-300"
          />
        </div>

        {/* Thông tin tác phẩm trượt ngang + mờ dần khi chuyển trang */}
        <div
          className={cn(
            'mt-4 transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
            isTransitioning ? slideHiddenClass : 'translate-x-0 opacity-100',
          )}
        >
          <div>
            <h3 className="font-serif text-base font-bold text-[#F8F6F0] sm:text-lg">
              {currentArtwork.title}
            </h3>

            {/* Bố cục hàng Metadata */}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-xs font-semibold text-[#E5C158]">
                {currentArtwork.artistOrOrigin}
              </span>
              <span className="text-[#D1DCD6]/60" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center rounded-md border border-[#E8A85A]/35 bg-[#EBECE6] px-2 py-0.5 font-mono text-[11px] font-medium text-[#18221D]">
                {currentArtwork.yearOrEra}
              </span>
              <span className="text-[#D1DCD6]/60" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => setIsMetadataOpen((prev) => !prev)}
                aria-expanded={isMetadataOpen}
                data-testid="archival-metadata-trigger"
                className="cursor-pointer rounded-md border border-[#E5B869]/40 bg-white/10 px-2.5 py-1 font-mono text-[11px] text-[#E5C158] transition-colors hover:bg-white/20"
              >
                [Lược sử tác phẩm]
              </button>
            </div>
          </div>

          <p className="mt-2 font-serif text-xs text-[#E5C158]/95 italic">
            {currentArtwork.caption}
          </p>

          <p className="mt-2 text-xs leading-relaxed text-[#D1DCD6]">
            {currentArtwork.academicSignificance}
          </p>

          {/* Thẻ Lược sử Văn bản (Archival Metadata Popover / Drawer) */}
          {isMetadataOpen && (
            <div
              data-testid="archival-metadata-popover"
              role="region"
              aria-label={`Hồ sơ văn khố: ${currentArtwork.title}`}
              className="mt-4 rounded-2xl border border-[#E5B869]/35 bg-black/35 p-4 text-xs text-[#F4F1EA] shadow-xs"
            >
              <div className="mb-3 flex items-center justify-between border-b border-white/15 pb-2">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-wider text-[#F3C978] uppercase">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>HỒ SƠ LƯỢC SỬ &amp; VĂN KHỐ TÁC PHẨM</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMetadataOpen(false)}
                  aria-label="Đóng lược sử tác phẩm"
                  className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-white/20 bg-white/10 text-[#F4F1EA] hover:text-[#F3C978]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>

              <dl className="space-y-2 text-xs leading-relaxed">
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12 sm:gap-2">
                  <dt className="font-mono text-[11px] font-semibold text-[#F3C978] sm:col-span-4">
                    Tác phẩm:
                  </dt>
                  <dd className="font-serif font-medium sm:col-span-8">
                    {currentArtwork.originalTitle}
                  </dd>
                </div>

                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12 sm:gap-2">
                  <dt className="font-mono text-[11px] font-semibold text-[#F3C978] sm:col-span-4">
                    Niên đại &amp; Thời kỳ:
                  </dt>
                  <dd className="sm:col-span-8">{currentArtwork.eraAndPeriod}</dd>
                </div>

                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12 sm:gap-2">
                  <dt className="font-mono text-[11px] font-semibold text-[#F3C978] sm:col-span-4">
                    Chất liệu &amp; Kỹ thuật:
                  </dt>
                  <dd className="opacity-85 sm:col-span-8">
                    {currentArtwork.materialAndTechnique}
                  </dd>
                </div>

                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-12 sm:gap-2">
                  <dt className="font-mono text-[11px] font-semibold text-[#F3C978] sm:col-span-4">
                    Nơi lưu trữ gốc:
                  </dt>
                  <dd className="sm:col-span-8">{currentArtwork.archivalLocation}</dd>
                </div>

                <div className="grid grid-cols-1 gap-0.5 border-t border-white/15 pt-2 sm:grid-cols-12 sm:gap-2">
                  <dt className="font-mono text-[11px] font-semibold text-[#C89738] sm:col-span-4">
                    Giá trị học thuật cốt lõi:
                  </dt>
                  <dd className="sm:col-span-8">{currentArtwork.coreAcademicValue}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
