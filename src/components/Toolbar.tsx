import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Menu,
  Moon,
  PanelRight,
  Search,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type {
  AndroidFileItem,
  FileViewMode,
  SortDirection,
  SortField,
  WorkspaceView,
} from '../types/droid';

interface ToolbarProps {
  activeView: WorkspaceView;
  breadcrumbs: AndroidFileItem[];
  showingStarred: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  searchQuery: string;
  viewMode: FileViewMode;
  sortField: SortField;
  sortDirection: SortDirection;
  inspectorOpen: boolean;
  darkMode: boolean;
  onOpenMobileSidebar: () => void;
  onBack: () => void;
  onForward: () => void;
  onNavigateFolder: (folderId: string) => void;
  onSearchChange: (query: string) => void;
  onViewModeChange: (mode: FileViewMode) => void;
  onSortChange: (field: SortField) => void;
  onToggleInspector: () => void;
  onTriggerUpload: () => void;
  onToggleDarkMode: () => void;
}

const VIEW_TITLES: Record<WorkspaceView, string> = {
  explorer: 'Explorer',
  transfers: 'Transfer Queue',
  device: 'Device Inspector',
  'mac-setup': 'Mac App Setup',
};

export function Toolbar({
  activeView,
  breadcrumbs,
  showingStarred,
  canGoBack,
  canGoForward,
  searchQuery,
  viewMode,
  sortField,
  sortDirection,
  inspectorOpen,
  darkMode,
  onOpenMobileSidebar,
  onBack,
  onForward,
  onNavigateFolder,
  onSearchChange,
  onViewModeChange,
  onSortChange,
  onToggleInspector,
  onTriggerUpload,
  onToggleDarkMode,
}: ToolbarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E4E7EC] bg-white px-4 dark:border-[#242832] dark:bg-[#111317]">
      {/* Left: Mobile menu + history arrows + breadcrumbs/title */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475467] hover:bg-[#F2F4F7] lg:hidden dark:text-[#98A2B3] dark:hover:bg-[#1E222A]"
        >
          <Menu className="h-4 w-4" />
        </button>

        {activeView === 'explorer' && (
          <div className="hidden sm:flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onBack}
              disabled={!canGoBack}
              aria-label="Go back"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#475467] hover:bg-[#F2F4F7] disabled:opacity-30 disabled:hover:bg-transparent dark:text-[#CBD2DC] dark:hover:bg-[#1E222A]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onForward}
              disabled={!canGoForward}
              aria-label="Go forward"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#475467] hover:bg-[#F2F4F7] disabled:opacity-30 disabled:hover:bg-transparent dark:text-[#CBD2DC] dark:hover:bg-[#1E222A]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeView === 'explorer' ? (
          <nav aria-label="Folder path" className="flex min-w-0 items-center gap-1 overflow-hidden">
            {showingStarred ? (
              <h1 className="truncate text-[15px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
                Favorites
              </h1>
            ) : (
              breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <div key={crumb.id} className="flex min-w-0 items-center gap-1">
                    {idx > 0 && (
                      <ChevronRight
                        className="hidden sm:block h-3.5 w-3.5 shrink-0 text-[#98A2B3]"
                        aria-hidden="true"
                      />
                    )}
                    {isLast ? (
                      <h1 className="truncate text-[15px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
                        {crumb.name === 'Internal shared storage' ? 'Internal Storage' : crumb.name}
                      </h1>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigateFolder(crumb.id)}
                        className="hidden sm:inline-block truncate text-[13px] text-[#5B6372] hover:text-[#14171D] dark:text-[#98A2B3] dark:hover:text-[#EEF0F4] whitespace-nowrap"
                      >
                        {crumb.name === 'Internal shared storage' ? 'Storage' : crumb.name}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </nav>
        ) : (
          <h1 className="truncate text-[15px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
            {VIEW_TITLES[activeView]}
          </h1>
        )}
      </div>

      {/* Right: Search, view switch, sort, upload, inspector, theme */}
      <div className="flex shrink-0 items-center gap-2">
        {activeView === 'explorer' && (
          <>
            <div className="relative hidden md:block">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085] dark:text-[#8690A2]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search device files"
                aria-label="Search device files"
                className="h-8 w-44 lg:w-56 rounded-lg border border-[#E4E7EC] bg-[#F8F9FB] pl-8 pr-7 text-[12.5px] text-[#14171D] placeholder:text-[#667085] focus:border-[#0A66E0] focus:bg-white focus:outline-none dark:border-[#2A2F3A] dark:bg-[#191C23] dark:text-[#EEF0F4] dark:placeholder:text-[#8690A2] dark:focus:border-[#3B82F6] dark:focus:bg-[#1D212A]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#14171D] dark:text-[#8690A2] dark:hover:text-[#EEF0F4]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="File layout"
              className="hidden sm:flex items-center rounded-lg border border-[#E4E7EC] bg-[#F5F6F8] p-0.5 dark:border-[#2A2F3A] dark:bg-[#191C23]"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#14171D] shadow-sm dark:bg-[#2A2F3B] dark:text-[#EEF0F4]'
                    : 'text-[#667085] hover:text-[#14171D] dark:text-[#8690A2] dark:hover:text-[#EEF0F4]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#14171D] shadow-sm dark:bg-[#2A2F3B] dark:text-[#EEF0F4]'
                    : 'text-[#667085] hover:text-[#14171D] dark:text-[#8690A2] dark:hover:text-[#EEF0F4]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>

            <select
              aria-label="Sort files"
              value={sortField}
              onChange={(e) => onSortChange(e.target.value as SortField)}
              title={`Sorted by ${sortField} (${sortDirection})`}
              className="hidden xl:block h-8 rounded-lg border border-[#E4E7EC] bg-white pl-3 pr-7 text-[12px] font-medium text-[#344054] focus:border-[#0A66E0] focus:outline-none dark:border-[#2A2F3A] dark:bg-[#191C23] dark:text-[#CBD2DC]"
            >
              <option value="name">Sort: Name</option>
              <option value="date">Sort: Date</option>
              <option value="size">Sort: Size</option>
              <option value="kind">Sort: Kind</option>
            </select>

            <button
              type="button"
              onClick={onTriggerUpload}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-[#0A66E0] px-3 text-[12px] font-medium text-white transition-colors hover:bg-[#0854B8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66E0] focus-visible:ring-offset-2 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Upload from Mac</span>
              <span className="sm:hidden">Upload</span>
            </button>

            <button
              type="button"
              onClick={onToggleInspector}
              aria-label={inspectorOpen ? 'Hide inspector' : 'Show inspector'}
              aria-pressed={inspectorOpen}
              className={`hidden md:flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                inspectorOpen
                  ? 'border-[#0A66E0]/40 bg-[#EFF6FF] text-[#0A66E0] dark:border-[#3B82F6]/40 dark:bg-[#1E293B] dark:text-[#60A5FA]'
                  : 'border-[#E4E7EC] bg-white text-[#475467] hover:bg-[#F5F6F8] dark:border-[#2A2F3A] dark:bg-[#191C23] dark:text-[#98A2B3] dark:hover:bg-[#222630]'
              }`}
            >
              <PanelRight className="h-4 w-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#475467] transition-colors hover:bg-[#F5F6F8] dark:border-[#2A2F3A] dark:bg-[#191C23] dark:text-[#CBD2DC] dark:hover:bg-[#222630]"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
