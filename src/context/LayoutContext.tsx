import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from 'react';

const RAIL_COLLAPSED_STORAGE_KEY = 'lu_rail_collapsed';
const TABLET_MIN_WIDTH = 768;
const TABLET_MAX_WIDTH = 1024;
const DESKTOP_EXPANDED_MIN_WIDTH = 1280;

function isTabletViewport(width: number): boolean {
  return width >= TABLET_MIN_WIDTH && width < TABLET_MAX_WIDTH;
}

function readSavedRailCollapsed(): boolean | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const saved = window.localStorage.getItem(RAIL_COLLAPSED_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // Bỏ qua lỗi lưu trữ cục bộ
  }
  return null;
}

function resolveRailCollapsedForWidth(width: number): boolean {
  // Trên dải tablet (768px–1023px), luôn ưu tiên thu gọn Rail mặc định để không để
  // tùy chọn `lu_rail_collapsed = 'false'` từ desktop ép Rail bung che khu vực học tập.
  if (isTabletViewport(width)) {
    return true;
  }
  const saved = readSavedRailCollapsed();
  if (saved !== null) {
    return saved;
  }
  if (width >= TABLET_MAX_WIDTH && width < DESKTOP_EXPANDED_MIN_WIDTH) {
    return true;
  }
  return false;
}

export interface LayoutContextValue {
  readonly isRailCollapsed: boolean;
  readonly toggleRail: () => void;
  readonly setRailCollapsed: (collapsed: boolean) => void;
  readonly isMobileMenuOpen: boolean;
  readonly setMobileMenuOpen: (open: boolean) => void;
  readonly toggleMobileMenu: () => void;
  readonly isCommandOpen: boolean;
  readonly setCommandOpen: (open: boolean) => void;
  readonly openCommandPalette: () => void;
  readonly closeCommandPalette: () => void;
  readonly topBarRightSlot: ReactNode;
  readonly setTopBarRightSlot: (slot: ReactNode) => void;
  readonly isInkZenMode: boolean;
  readonly setInkZenMode: (zen: boolean) => void;
}

const DEFAULT_LAYOUT_CONTEXT: LayoutContextValue = {
  isRailCollapsed: false,
  toggleRail: () => {},
  setRailCollapsed: () => {},
  isMobileMenuOpen: false,
  setMobileMenuOpen: () => {},
  toggleMobileMenu: () => {},
  isCommandOpen: false,
  setCommandOpen: () => {},
  openCommandPalette: () => {},
  closeCommandPalette: () => {},
  topBarRightSlot: null,
  setTopBarRightSlot: () => {},
  isInkZenMode: false,
  setInkZenMode: () => {},
};

const LayoutContext = createContext<LayoutContextValue | null>(null);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function readInitialRailCollapsed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return resolveRailCollapsedForWidth(window.innerWidth);
}

export interface LayoutProviderProps {
  readonly children: ReactNode;
  readonly initialRailCollapsed?: boolean;
}

const LayoutInternalProvider: FC<LayoutProviderProps> = ({ children, initialRailCollapsed }) => {
  const [isRailCollapsed, setIsRailCollapsedState] = useState<boolean>(() =>
    initialRailCollapsed !== undefined ? initialRailCollapsed : readInitialRailCollapsed(),
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [topBarRightSlot, setTopBarRightSlot] = useState<ReactNode>(null);
  const [isInkZenMode, setIsInkZenMode] = useState(false);

  const isCommandOpenRef = useRef(isCommandOpen);
  useEffect(() => {
    isCommandOpenRef.current = isCommandOpen;
  }, [isCommandOpen]);

  // Theo dõi chuyển dải kích thước vào/ra khỏi tablet (768px–1023px) để tự thu gọn Rail
  // khi thu nhỏ sang tablet và khôi phục tùy chọn desktop khi mở rộng trở lại.
  const wasTabletRef = useRef<boolean>(
    typeof window !== 'undefined' ? isTabletViewport(window.innerWidth) : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      const nowTablet = isTabletViewport(window.innerWidth);
      if (nowTablet === wasTabletRef.current) return;
      wasTabletRef.current = nowTablet;
      if (nowTablet) {
        setIsRailCollapsedState(true);
      } else if (window.innerWidth >= TABLET_MAX_WIDTH) {
        setIsRailCollapsedState(resolveRailCollapsedForWidth(window.innerWidth));
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const persistRailPreferenceIfDesktop = useCallback((collapsed: boolean) => {
    // Không ghi đè tùy chọn desktop `lu_rail_collapsed` khi người dùng đóng/mở tạm thời trên tablet
    if (typeof window !== 'undefined' && isTabletViewport(window.innerWidth)) {
      return;
    }
    try {
      window.localStorage.setItem(RAIL_COLLAPSED_STORAGE_KEY, String(collapsed));
    } catch {
      // Bỏ qua lỗi lưu trữ cục bộ
    }
  }, []);

  const setRailCollapsed = useCallback(
    (collapsed: boolean) => {
      setIsRailCollapsedState(collapsed);
      persistRailPreferenceIfDesktop(collapsed);
    },
    [persistRailPreferenceIfDesktop],
  );

  const toggleRail = useCallback(() => {
    setIsRailCollapsedState((prev) => {
      const next = !prev;
      persistRailPreferenceIfDesktop(next);
      return next;
    });
  }, [persistRailPreferenceIfDesktop]);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev);
  }, []);

  const openCommandPalette = useCallback(() => {
    setIsCommandOpen(true);
  }, []);

  const closeCommandPalette = useCallback(() => {
    setIsCommandOpen(false);
  }, []);

  // Phím tắt toàn cục OS: Cmd/Ctrl + K mở/đóng Command Palette; phím `[` thu gọn/mở rộng Rail trái
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const editable = isEditableTarget(event.target) || isEditableTarget(document.activeElement);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (editable && !isCommandOpenRef.current) {
          return;
        }
        event.preventDefault();
        setIsCommandOpen((prev) => !prev);
        return;
      }

      if (
        event.key === '[' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !editable &&
        !isCommandOpenRef.current
      ) {
        event.preventDefault();
        toggleRail();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [toggleRail]);

  const value = useMemo<LayoutContextValue>(
    () => ({
      isRailCollapsed,
      toggleRail,
      setRailCollapsed,
      isMobileMenuOpen,
      setMobileMenuOpen: setIsMobileMenuOpen,
      toggleMobileMenu,
      isCommandOpen,
      setCommandOpen: setIsCommandOpen,
      openCommandPalette,
      closeCommandPalette,
      topBarRightSlot,
      setTopBarRightSlot,
      isInkZenMode,
      setInkZenMode: setIsInkZenMode,
    }),
    [
      isRailCollapsed,
      toggleRail,
      setRailCollapsed,
      isMobileMenuOpen,
      toggleMobileMenu,
      isCommandOpen,
      openCommandPalette,
      closeCommandPalette,
      topBarRightSlot,
      isInkZenMode,
    ],
  );

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
};

export const LayoutProvider: FC<LayoutProviderProps> = ({ children, ...props }) => {
  const existing = useContext(LayoutContext);
  if (existing) {
    return <>{children}</>;
  }
  return <LayoutInternalProvider {...props}>{children}</LayoutInternalProvider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useLayout(): LayoutContextValue {
  const ctx = useContext(LayoutContext);
  return ctx ?? DEFAULT_LAYOUT_CONTEXT;
}

export default LayoutProvider;
