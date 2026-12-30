import {
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  Download,
  FileDown,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderUp,
  ImagePlus,
  Keyboard,
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { type FC, type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import type { InkFolder, InkNotebook, PaperConfig, PaperPattern } from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface InkDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly folders: readonly InkFolder[];
  readonly notebooks: readonly InkNotebook[];
  readonly activeNotebook: InkNotebook;
  readonly onSelectNotebook: (notebookId: string) => void;
  readonly onCreateNotebook: (title?: string, folderId?: string | null) => InkNotebook | void;
  readonly onRenameNotebook: (notebookId: string, title: string) => void;
  readonly onDeleteNotebook: (notebookId: string) => void;
  readonly onMoveNotebook: (notebookId: string, folderId: string | null) => void;
  readonly onCreateFolder: (name: string, parentId?: string | null, color?: string) => void;
  readonly onRenameFolder: (folderId: string, name: string) => void;
  readonly onDeleteFolder: (folderId: string) => void;
  readonly paper: PaperConfig;
  readonly onUpdatePaper: (patch: Partial<PaperConfig>) => void;
  readonly smartDarkBoard: boolean;
  readonly onToggleSmartDarkBoard: () => void;
  readonly isZenMode: boolean;
  readonly onToggleZenMode: () => void;
  readonly onInsertImage: () => void;
  /** Slot sạch dành cho Nhập PDF (kích hoạt ở Đợt 3) */
  readonly pdfImportSlot?: ReactNode;
  readonly onExportPng: () => void;
  readonly onCopyPagePng?: () => void;
  readonly onExportPdf: () => void;
  readonly isExportingPdf: boolean;
  readonly onExportLuink?: () => void;
  readonly onImportLuink?: () => void;
  readonly onOpenShortcutGuide?: () => void;
}

const FOLDER_COLORS = ['#1D4F6E', '#1B5E4A', '#8C5828', '#8F3D35', '#6D28D9', '#0F766E'] as const;

const PAPER_PATTERNS: readonly { readonly id: PaperPattern; readonly label: string }[] = [
  { id: 'blank', label: 'Trắng' },
  { id: 'ruled', label: 'Kẻ ngang' },
  { id: 'math-sm', label: 'Ô li nhỏ' },
  { id: 'math', label: 'Ô li vừa' },
  { id: 'math-lg', label: 'Ô li lớn' },
  { id: 'dotted', label: 'Chấm bi' },
];

const PAPER_COLOR_TINTS: readonly {
  readonly id: string;
  readonly hex: string;
  readonly label: string;
}[] = [
  { id: 'white', hex: '#FFFFFF', label: 'Trắng tinh' },
  { id: 'cream', hex: '#FCFBF7', label: 'Kem dịu mắt' },
  { id: 'vintage', hex: '#FAF5E4', label: 'Vàng cổ điển' },
  { id: 'sage', hex: '#F2F7F5', label: 'Xanh học thuật' },
];

export const InkDrawer: FC<InkDrawerProps> = ({
  open,
  onClose,
  folders,
  notebooks,
  activeNotebook,
  onSelectNotebook,
  onCreateNotebook,
  onRenameNotebook,
  onDeleteNotebook,
  onMoveNotebook,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  paper,
  onUpdatePaper,
  smartDarkBoard,
  onToggleSmartDarkBoard,
  isZenMode,
  onToggleZenMode,
  onInsertImage,
  pdfImportSlot,
  onExportPng,
  onCopyPagePng,
  onExportPdf,
  isExportingPdf,
  onExportLuink,
  onImportLuink,
  onOpenShortcutGuide,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const f of folders) map[f.id] = true;
    return map;
  });

  const [newFolderParentId, setNewFolderParentId] = useState<string | null | undefined>(undefined);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState<string>(FOLDER_COLORS[0]);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [editingNotebookId, setEditingNotebookId] = useState<string | null>(null);
  const [editingNotebookTitle, setEditingNotebookTitle] = useState('');
  const [movingNotebookId, setMovingNotebookId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredNotebooks = useMemo(() => {
    if (!normalizedQuery) return notebooks;
    return notebooks.filter((nb) => nb.title.toLowerCase().includes(normalizedQuery));
  }, [normalizedQuery, notebooks]);

  const validFolderIds = useMemo(() => new Set(folders.map((f) => f.id)), [folders]);
  const unfiledNotebooks = useMemo(
    () => filteredNotebooks.filter((nb) => !nb.folderId || !validFolderIds.has(nb.folderId)),
    [filteredNotebooks, validFolderIds],
  );

  const toggleExpand = (folderId: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !(prev[folderId] ?? true) }));
  };

  const handleCreateFolderSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const parentId = newFolderParentId ?? null;
    onCreateFolder(newFolderName.trim(), parentId, newFolderColor);
    if (parentId) {
      setExpandedFolders((prev) => ({ ...prev, [parentId]: true }));
    }
    setNewFolderName('');
    setNewFolderParentId(undefined);
  };

  const handleRenameFolderSubmit = (e: FormEvent, folderId: string) => {
    e.preventDefault();
    if (editingFolderName.trim()) {
      onRenameFolder(folderId, editingFolderName.trim());
    }
    setEditingFolderId(null);
  };

  const commitRenameNotebook = (notebookId: string) => {
    const trimmed = editingNotebookTitle.trim();
    if (trimmed) {
      onRenameNotebook(notebookId, trimmed);
    }
    setEditingNotebookId(null);
  };

  const renderNotebookRow = (nb: InkNotebook) => {
    const isActive = nb.id === activeNotebook.id;
    const isMoving = movingNotebookId === nb.id;
    const isRenaming = editingNotebookId === nb.id;

    return (
      <div
        key={nb.id}
        data-testid={`sidebar-notebook-${nb.id}`}
        className={cn(
          'group rounded-lg border px-2 py-1.5 transition-colors',
          isActive
            ? 'border-[var(--accent-os)]/50 bg-[var(--bg-surface)] shadow-2xs'
            : 'border-transparent hover:bg-[var(--bg-surface)]/70',
        )}
      >
        <div className="flex items-center justify-between gap-1">
          {isRenaming ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitRenameNotebook(nb.id);
              }}
              className="flex min-w-0 flex-1 items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                data-testid="sidebar-rename-notebook-input"
                value={editingNotebookTitle}
                onChange={(e) => setEditingNotebookTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setEditingNotebookId(null);
                  }
                }}
                onBlur={() => commitRenameNotebook(nb.id)}
                aria-label="Tên mới của vở ghi chép"
                className="min-w-0 flex-1 rounded border border-[var(--accent-os)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-main)] focus:outline-none"
              />
              <button
                type="submit"
                onMouseDown={(e) => e.preventDefault()}
                aria-label="Lưu tên vở"
                className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded bg-[var(--accent-os)] text-white"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onSelectNotebook(nb.id);
                  onClose();
                }}
                onDoubleClick={() => {
                  setEditingNotebookId(nb.id);
                  setEditingNotebookTitle(nb.title);
                }}
                title={`${nb.title} (Bấm để mở, nhấp đúp để đổi tên)`}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
              >
                <FileText
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    isActive ? 'text-[var(--accent-os)]' : 'text-[var(--text-muted)]',
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'truncate text-[12.5px]',
                    isActive ? 'font-semibold text-[var(--accent-os)]' : 'text-[var(--text-main)]',
                  )}
                >
                  {nb.title}
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-0.5">
                <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                  {nb.pages.length}tr
                </span>
                <button
                  type="button"
                  data-testid={`rename-notebook-btn-${nb.id}`}
                  title="Đổi tên file vở"
                  aria-label={`Đổi tên vở ${nb.title}`}
                  onClick={() => {
                    setEditingNotebookId(nb.id);
                    setEditingNotebookTitle(nb.title);
                  }}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--accent-os)]"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Chuyển thư mục"
                  aria-label={`Chuyển thư mục cho ${nb.title}`}
                  onClick={() => setMovingNotebookId(isMoving ? null : nb.id)}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]"
                >
                  <Folder className="h-3 w-3" aria-hidden="true" />
                </button>
                {notebooks.length > 1 && (
                  <button
                    type="button"
                    title="Xóa vở"
                    aria-label={`Xóa vở ${nb.title}`}
                    onClick={() => onDeleteNotebook(nb.id)}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {isMoving && (
          <div className="mt-1.5 flex items-center gap-1 border-t border-[var(--border-hairline)] pt-1.5">
            <select
              aria-label={`Chọn thư mục đích cho ${nb.title}`}
              value={nb.folderId ?? ''}
              onChange={(e) => {
                onMoveNotebook(nb.id, e.target.value || null);
                setMovingNotebookId(null);
              }}
              className="min-w-0 flex-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-[11px] text-[var(--text-main)]"
            >
              <option value="">Chưa phân mục</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.parentId ? `↳ ${f.name}` : f.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMovingNotebookId(null)}
              aria-label="Hủy chuyển thư mục"
              className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[var(--text-muted)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderFolderTree = (parentId: string | null, depth: number) => {
    const children = folders.filter((f) => (f.parentId ?? null) === parentId);
    if (children.length === 0) return null;

    return (
      <div
        className={cn(
          'space-y-1',
          depth > 0 && 'ml-2.5 border-l border-[var(--border-hairline)] pl-2',
        )}
      >
        {children.map((folder) => {
          const isExpanded = expandedFolders[folder.id] ?? true;
          const folderNotebooks = filteredNotebooks.filter((nb) => nb.folderId === folder.id);
          const hasSubFolders = folders.some((sub) => sub.parentId === folder.id);
          const isEditing = editingFolderId === folder.id;

          return (
            <div key={folder.id} data-testid={`ink-folder-${folder.id}`} className="space-y-0.5">
              <div className="group flex items-center justify-between gap-1 rounded-lg px-1.5 py-1 hover:bg-[var(--bg-surface)]/80">
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleRenameFolderSubmit(e, folder.id)}
                    className="flex min-w-0 flex-1 items-center gap-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingFolderName}
                      onChange={(e) => setEditingFolderName(e.target.value)}
                      onBlur={() => setEditingFolderId(null)}
                      aria-label="Tên mới của thư mục"
                      className="min-w-0 flex-1 rounded border border-[var(--accent-os)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-xs text-[var(--text-main)] focus:outline-none"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleExpand(folder.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    )}
                    {isExpanded ? (
                      <FolderOpen
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: folder.color }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Folder
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: folder.color }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate text-[12.5px] font-semibold text-[var(--text-main)]">
                      {folder.name}
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                      ({folderNotebooks.length})
                    </span>
                  </button>
                )}

                {!isEditing && (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      title="Thêm vở mới vào mục này"
                      aria-label={`Thêm vở mới vào ${folder.name}`}
                      onClick={() => {
                        setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }));
                        const created = onCreateNotebook(undefined, folder.id);
                        if (created) {
                          setEditingNotebookId(created.id);
                          setEditingNotebookTitle(created.title);
                        }
                      }}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--accent-os)]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {depth < 2 && (
                      <button
                        type="button"
                        title="Tạo thư mục con"
                        aria-label={`Tạo mục con trong ${folder.name}`}
                        onClick={() => {
                          setNewFolderParentId(folder.id);
                          setNewFolderColor(folder.color);
                          setNewFolderName('');
                        }}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--accent-os)]"
                      >
                        <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Đổi tên thư mục"
                      aria-label={`Đổi tên ${folder.name}`}
                      onClick={() => {
                        setEditingFolderId(folder.id);
                        setEditingFolderName(folder.name);
                      }}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      title="Xóa thư mục (giữ lại vở)"
                      aria-label={`Xóa thư mục ${folder.name}`}
                      onClick={() => onDeleteFolder(folder.id)}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {isExpanded && (
                <div className="space-y-1 pl-2.5">
                  {renderFolderTree(folder.id, depth + 1)}
                  {folderNotebooks.map(renderNotebookRow)}
                  {folderNotebooks.length === 0 && !hasSubFolders && (
                    <p className="px-2 py-0.5 text-[10.5px] text-[var(--text-muted)] italic">
                      Trống — bấm + để tạo vở
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Lớp phủ mờ (không làm co giãn canvas) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] transition-opacity duration-200 print:hidden',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      {/* Ngăn kéo nổi cố định bên trái (width 300px, height 100dvh, GPU transform) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Ngăn kéo vở và cài đặt Bảng viết"
        aria-hidden={!open}
        data-testid="ink-overlay-drawer"
        className={cn(
          'fixed top-0 left-0 z-50 flex h-[100dvh] w-[300px] max-w-[88vw] flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 text-[var(--text-main)] shadow-2xl backdrop-blur-md transition-transform duration-200 ease-out print:hidden',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Đầu ngăn kéo */}
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3.5">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-[var(--text-main)]">
              Bảng viết Toán học
            </p>
            <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">
              Ctrl+B đóng/mở · {notebooks.length} cuốn vở
            </p>
          </div>
          <button
            type="button"
            data-testid="ink-drawer-close"
            onClick={onClose}
            aria-label="Đóng ngăn kéo (Esc)"
            title="Đóng ngăn kéo (Esc)"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Nội dung cuộn 4 nhóm lệnh rõ ràng */}
        <div className="os-thin-scrollbar flex-1 space-y-4 overflow-y-auto p-3.5">
          {/* 1. THƯ MỤC & VỞ */}
          <section aria-label="Thư mục và Vở" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                Thư mục & Vở
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="ink-new-notebook-btn"
                  onClick={() => {
                    const created = onCreateNotebook(undefined, activeNotebook.folderId ?? null);
                    if (created) {
                      setEditingNotebookId(created.id);
                      setEditingNotebookTitle(created.title);
                    }
                  }}
                  title="Tạo vở mới"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[11px] font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>Vở</span>
                </button>
                <button
                  type="button"
                  data-testid="ink-new-folder-btn"
                  onClick={() => {
                    setNewFolderParentId(null);
                    setNewFolderName('');
                  }}
                  title="Tạo thư mục mới"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-[var(--accent-os)] px-2 text-[11px] font-semibold text-white hover:opacity-95"
                >
                  <FolderPlus className="h-3 w-3" aria-hidden="true" />
                  <span>Mục</span>
                </button>
              </div>
            </div>

            <div className="flex h-8 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5">
              <Search
                className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm vở ghi chép..."
                aria-label="Tìm kiếm vở ghi chép"
                className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            {newFolderParentId !== undefined && (
              <form
                onSubmit={handleCreateFolderSubmit}
                data-testid="ink-new-folder-form"
                className="space-y-2 rounded-xl border border-[var(--accent-os)]/40 bg-[var(--bg-surface)] p-2.5"
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>
                    {newFolderParentId
                      ? `Mục con trong "${folders.find((f) => f.id === newFolderParentId)?.name ?? ''}"`
                      : 'Tạo thư mục mới'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNewFolderParentId(undefined)}
                    aria-label="Hủy tạo thư mục"
                    className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
                <input
                  type="text"
                  autoFocus
                  data-testid="ink-new-folder-input"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="VD: Ôn thi Giải tích..."
                  aria-label="Tên thư mục mới"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-1 text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {FOLDER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Chọn màu thư mục ${c}`}
                        onClick={() => setNewFolderColor(c)}
                        style={{ backgroundColor: c }}
                        className={cn(
                          'h-4 w-4 cursor-pointer rounded-full',
                          newFolderColor === c && 'ring-2 ring-[var(--accent-os)] ring-offset-1',
                        )}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-md bg-[var(--accent-os)] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Tạo
                  </button>
                </div>
              </form>
            )}

            <div className="max-h-[220px] space-y-1 overflow-y-auto pr-0.5">
              {renderFolderTree(null, 0)}
              {unfiledNotebooks.length > 0 && (
                <div className="space-y-1 border-t border-[var(--border-hairline)] pt-2">
                  <p className="px-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    Chưa phân mục ({unfiledNotebooks.length})
                  </p>
                  {unfiledNotebooks.map(renderNotebookRow)}
                </div>
              )}
            </div>
          </section>

          {/* 2. CHÈN & TÀI LIỆU */}
          <section
            aria-label="Chèn và Tài liệu"
            className="space-y-2 border-t border-[var(--border-hairline)] pt-3.5"
          >
            <h2 className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Chèn & Tài liệu
            </h2>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                data-testid="drawer-insert-image-btn"
                onClick={() => {
                  onClose();
                  onInsertImage();
                }}
                className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
              >
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Chèn ảnh từ máy tính</span>
              </button>
              {pdfImportSlot}
            </div>
          </section>

          {/* 3. GIẤY & GIAO DIỆN */}
          <section
            aria-label="Giấy và Giao diện"
            className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3.5"
          >
            <h2 className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Giấy & Giao diện
            </h2>
            <div className="grid grid-cols-3 gap-1.5">
              {PAPER_PATTERNS.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  data-testid={`paper-pattern-${tpl.id}`}
                  onClick={() => onUpdatePaper({ pattern: tpl.id })}
                  className={cn(
                    'h-8 cursor-pointer rounded-lg border px-1.5 text-[11.5px] font-medium transition-colors',
                    paper.pattern === tpl.id
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            {/* 4 Tông màu giấy học thuật dịu mắt */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/65 px-2.5 py-1.5">
              <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                Màu giấy
              </span>
              <div className="flex items-center gap-1.5">
                {PAPER_COLOR_TINTS.map((tint) => {
                  const selected = paper.backgroundColor.toLowerCase() === tint.hex.toLowerCase();
                  return (
                    <button
                      key={tint.id}
                      type="button"
                      data-testid={`paper-tint-${tint.id}`}
                      aria-pressed={selected}
                      aria-label={`Màu giấy ${tint.label}`}
                      title={tint.label}
                      onClick={() => onUpdatePaper({ backgroundColor: tint.hex })}
                      style={{ backgroundColor: tint.hex }}
                      className={cn(
                        'h-5 w-5 cursor-pointer rounded-full border border-black/20 transition-transform hover:scale-110',
                        selected && 'ring-2 ring-[var(--accent-os)] ring-offset-1',
                      )}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onUpdatePaper({ orientation: 'portrait' })}
                  className={cn(
                    'cursor-pointer rounded-md px-2 py-1 font-medium',
                    paper.orientation === 'portrait'
                      ? 'bg-[var(--accent-os)] text-white'
                      : 'text-[var(--text-secondary)]',
                  )}
                >
                  Dọc
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePaper({ orientation: 'landscape' })}
                  className={cn(
                    'cursor-pointer rounded-md px-2 py-1 font-medium',
                    paper.orientation === 'landscape'
                      ? 'bg-[var(--accent-os)] text-white'
                      : 'text-[var(--text-secondary)]',
                  )}
                >
                  Ngang
                </button>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={paper.showBorderLines}
                  onChange={(e) => onUpdatePaper({ showBorderLines: e.target.checked })}
                  className="accent-[var(--accent-os)]"
                />
                <span>Lề đỏ</span>
              </label>
            </div>

            <button
              type="button"
              data-testid="drawer-smart-dark-board-toggle"
              aria-pressed={smartDarkBoard}
              onClick={onToggleSmartDarkBoard}
              className={cn(
                'flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border px-3 text-xs font-semibold transition-colors',
                smartDarkBoard
                  ? 'border-[#38BDF8]/60 bg-[#14181F] text-[#F1F5F9]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--accent-os)]',
              )}
            >
              <span className="flex items-center gap-2">
                {smartDarkBoard ? (
                  <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                )}
                <span>Chế độ bảng tối thông minh</span>
              </span>
              <span className="font-mono text-[10px] opacity-80">
                {smartDarkBoard ? 'BẬT' : 'TẮT'}
              </span>
            </button>

            <button
              type="button"
              data-testid="drawer-zen-mode-toggle"
              aria-pressed={isZenMode}
              onClick={() => {
                onToggleZenMode();
                onClose();
              }}
              className={cn(
                'flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border px-3 text-xs font-semibold transition-colors',
                isZenMode
                  ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/12 text-[var(--accent-os)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--accent-os)]',
              )}
            >
              <span className="flex items-center gap-2">
                {isZenMode ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Toàn màn hình viết (Zen)</span>
              </span>
              <span className="font-mono text-[10px] opacity-80">{isZenMode ? 'BẬT' : 'TẮT'}</span>
            </button>
          </section>

          {/* 4. XUẤT TỆP & SAO LƯU */}
          <section
            aria-label="Xuất tệp"
            className="space-y-2 border-t border-[var(--border-hairline)] pt-3.5"
          >
            <h2 className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Xuất tệp
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="ink-export-png"
                onClick={() => {
                  onClose();
                  onExportPng();
                }}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xuất PNG</span>
              </button>
              <button
                type="button"
                data-testid="ink-export-pdf"
                disabled={isExportingPdf}
                onClick={() => {
                  onClose();
                  onExportPdf();
                }}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isExportingPdf ? 'Đang xuất...' : 'Xuất PDF...'}</span>
              </button>
            </div>
            {onCopyPagePng && (
              <button
                type="button"
                data-testid="ink-copy-page-png"
                onClick={() => {
                  onClose();
                  onCopyPagePng();
                }}
                title="Sao chép toàn bộ trang bài giải hiện tại thành ảnh PNG vào Clipboard (dán Ctrl+V vào Zalo / Classroom)"
                className="flex h-8.5 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-os)]/35 bg-[var(--accent-os)]/8 px-3 text-xs font-semibold text-[var(--accent-os)] transition-colors hover:bg-[var(--accent-os)] hover:text-white"
              >
                <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chép PNG trang hiện tại (Ctrl+V)</span>
              </button>
            )}
            {(onExportLuink || onImportLuink) && (
              <div className="grid grid-cols-2 gap-1.5">
                {onExportLuink && (
                  <button
                    type="button"
                    data-testid="ink-export-luink"
                    onClick={() => {
                      onClose();
                      onExportLuink();
                    }}
                    title="Lưu toàn bộ vở (vector, công thức, 3D, hình động, PDF) ra tệp .luink để sao lưu hoặc chia sẻ"
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Lưu vở .luink</span>
                  </button>
                )}
                {onImportLuink && (
                  <button
                    type="button"
                    data-testid="ink-import-luink"
                    onClick={() => {
                      onClose();
                      onImportLuink();
                    }}
                    title="Mở tệp vở .luink đã lưu để chỉnh sửa tiếp toàn bộ vector & hình toán"
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
                  >
                    <FolderUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mở vở .luink</span>
                  </button>
                )}
              </div>
            )}
            {onOpenShortcutGuide && (
              <button
                type="button"
                data-testid="drawer-shortcuts-btn"
                onClick={() => {
                  onClose();
                  onOpenShortcutGuide();
                }}
                className="flex h-8.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-os)] hover:text-[var(--text-main)]"
              >
                <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bảng phím tắt & Cử chỉ (?)</span>
              </button>
            )}
          </section>
        </div>
      </aside>
    </>
  );
};

export default InkDrawer;
