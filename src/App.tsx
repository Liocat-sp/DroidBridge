import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FolderPlus, Search, Trash2, Upload, X } from 'lucide-react';
import type {
  AndroidDeviceInfo,
  AndroidFileItem,
  FileCategory,
  FileViewMode,
  SortDirection,
  SortField,
  SpeedPreset,
  TransferTask,
  WorkspaceView,
} from './types/droid';
import {
  INITIAL_FILES,
  INITIAL_TRANSFERS,
  ROOT_FOLDER_ID,
  SAMPLE_DEVICE,
  SIDEBAR_SHORTCUTS,
} from './data/sampleDevice';
import {
  filterAndSortItems,
  formatBytes,
  generateUniqueName,
  getBreadcrumbs,
  getFileCategory,
  getPresetThroughputBytesPerSec,
} from './utils/fileHelpers';
import { connectRealWebUsbDevice } from './utils/mtpProtocol';
import { Sidebar } from './components/Sidebar';
import { Toolbar } from './components/Toolbar';
import { FileGrid } from './components/FileGrid';
import { FileTable } from './components/FileTable';
import { InspectorPane } from './components/InspectorPane';
import { TransferQueueView } from './components/TransferQueueView';
import { DeviceInspectorView } from './components/DeviceInspectorView';
import { MacSetupView } from './components/MacSetupView';

const STORAGE_VIEW_KEY = 'droidbridge-view-mode';
const STORAGE_THEME_KEY = 'droidbridge-theme';

function triggerRealDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [activeView, setActiveView] = useState<WorkspaceView>('explorer');
  const [device, setDevice] = useState<AndroidDeviceInfo>(SAMPLE_DEVICE);
  const [files, setFiles] = useState<AndroidFileItem[]>(INITIAL_FILES);
  const [transfers, setTransfers] = useState<TransferTask[]>(INITIAL_TRANSFERS);

  // Navigation history for macOS Finder back/forward buttons
  const [history, setHistory] = useState<string[]>(['folder-camera']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentFolderId = history[historyIndex] ?? ROOT_FOLDER_ID;
  const [showingStarred, setShowingStarred] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<FileViewMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VIEW_KEY);
      return saved === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [focusedId, setFocusedId] = useState<string | null>('file-cam-01');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [speedPreset, setSpeedPreset] = useState<SpeedPreset>('max');
  const [throughputHistory, setThroughputHistory] = useState<number[]>(() =>
    Array.from({ length: 24 }, () => 0),
  );

  const [isConnectingUsb, setIsConnectingUsb] = useState(false);
  const [usbNotice, setUsbNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Sync dark mode class & persistence
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VIEW_KEY, viewMode);
    } catch {
      // Ignore storage error
    }
  }, [viewMode]);

  // Simulate smooth progress ticks for active transfers + throughput graph
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTransfers((prev) => {
        const hasActive = prev.some((t) => t.status === 'active');
        if (!hasActive) {
          setThroughputHistory((hist) => [...hist.slice(1), 0]);
          return prev;
        }

        const targetSpeed = getPresetThroughputBytesPerSec(speedPreset, device.maxBandwidthMBps);
        const tickSeconds = 0.25;
        let totalTickMBps = 0;

        const next = prev.map((task) => {
          if (task.status !== 'active') return task;
          const jitter = 0.88 + Math.random() * 0.22;
          const speed = targetSpeed * jitter;
          totalTickMBps += speed / (1024 * 1024);
          const nextTransferred = Math.min(task.totalBytes, task.transferredBytes + speed * tickSeconds);

          if (nextTransferred >= task.totalBytes) {
            return {
              ...task,
              transferredBytes: task.totalBytes,
              speedBytesPerSec: speed,
              status: 'completed' as const,
              completedAt: new Date().toISOString(),
            };
          }
          return {
            ...task,
            transferredBytes: nextTransferred,
            speedBytesPerSec: speed,
          };
        });

        setThroughputHistory((hist) => [...hist.slice(1), Math.round(totalTickMBps)]);
        return next;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [speedPreset, device.maxBandwidthMBps]);

  const navigateToFolder = useCallback(
    (folderId: string) => {
      setActiveView('explorer');
      setShowingStarred(false);
      setSearchQuery('');
      setCategoryFilter('all');
      setSelectedIds(new Set());
      setFocusedId(null);

      if (folderId !== history[historyIndex]) {
        const nextHistory = history.slice(0, historyIndex + 1);
        nextHistory.push(folderId);
        setHistory(nextHistory);
        setHistoryIndex(nextHistory.length - 1);
      }
    },
    [history, historyIndex],
  );

  const handleBack = () => {
    if (historyIndex > 0) {
      setShowingStarred(false);
      setSelectedIds(new Set());
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) {
      setShowingStarred(false);
      setSelectedIds(new Set());
      setHistoryIndex(historyIndex + 1);
    }
  };

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'name' || field === 'kind' ? 'asc' : 'desc');
    }
  };

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of files) {
      counts.set(item.parentId, (counts.get(item.parentId) ?? 0) + 1);
    }
    return counts;
  }, [files]);

  const visibleItems = useMemo(
    () =>
      filterAndSortItems(files, {
        folderId: currentFolderId,
        searchQuery,
        categoryFilter: showingStarred ? 'starred' : categoryFilter,
        sortField,
        sortDirection,
      }),
    [files, currentFolderId, searchQuery, showingStarred, categoryFilter, sortField, sortDirection],
  );

  const breadcrumbs = useMemo(() => getBreadcrumbs(files, currentFolderId), [files, currentFolderId]);
  const focusedItem = useMemo(
    () => files.find((item) => item.id === focusedId) ?? null,
    [files, focusedId],
  );

  const activeTransferCount = useMemo(
    () => transfers.filter((t) => t.status === 'active' || t.status === 'queued').length,
    [transfers],
  );

  const handleSelectItem = (item: AndroidFileItem, multi: boolean) => {
    setFocusedId(item.id);
    if (item.category === 'folder') {
      if (!multi) {
        setSelectedIds(new Set());
      }
      return;
    }

    setSelectedIds((prev) => {
      const next = new Set(multi ? prev : []);
      if (multi && prev.has(item.id)) {
        next.delete(item.id);
      } else {
        next.add(item.id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    const selectable = visibleItems.filter((i) => i.category !== 'folder');
    const allSelected = selectable.length > 0 && selectable.every((i) => selectedIds.has(i.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectable.map((i) => i.id)));
    }
  };

  const handleToggleStar = (id: string) => {
    setFiles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, starred: !item.starred } : item)),
    );
  };

  const handleRenameItem = (id: string, newName: string) => {
    setFiles((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const parentDir = item.path.slice(0, item.path.lastIndexOf('/'));
        return { ...item, name: newName, path: `${parentDir}/${newName}` };
      }),
    );
    showToast(`Renamed to "${newName}"`);
  };

  const handleDeleteItems = (ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setFiles((prev) => prev.filter((item) => !idSet.has(item.id) && !idSet.has(item.parentId)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    if (focusedId && idSet.has(focusedId)) {
      setFocusedId(null);
    }
    showToast(`Removed ${ids.length} ${ids.length === 1 ? 'item' : 'items'}`);
  };

  const enqueueTransferToMac = (itemsToSend: AndroidFileItem[]) => {
    const valid = itemsToSend.filter((i) => i.category !== 'folder');
    if (valid.length === 0) return;

    const now = new Date().toISOString();
    const initialSpeed = getPresetThroughputBytesPerSec(speedPreset, device.maxBandwidthMBps);
    const newTasks: TransferTask[] = valid.map((item, idx) => ({
      id: `tx-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      fileId: item.id,
      fileName: item.name,
      sourcePath: item.path,
      targetPath: `~/Downloads/DroidBridge/${item.name}`,
      direction: 'to-mac',
      category: item.category,
      totalBytes: item.sizeBytes,
      transferredBytes: 0,
      speedBytesPerSec: initialSpeed,
      status: 'active',
      startedAt: now,
      downloadUrl: item.objectUrl || item.thumbnailUrl,
    }));

    setTransfers((prev) => [...newTasks, ...prev]);

    // Trigger real browser file download for single real image/uploaded file
    if (valid.length === 1) {
      const single = valid[0];
      const url = single.objectUrl || single.thumbnailUrl;
      if (url) {
        triggerRealDownload(url, single.name);
      }
      showToast(`Transferring ${single.name} to Mac`);
    } else {
      showToast(`Queued ${valid.length} files for transfer to Mac`);
    }
  };

  const handleUploadFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const parentFolder = files.find((f) => f.id === currentFolderId);
    const targetDir = parentFolder ? parentFolder.path : '/sdcard';
    const existingNames = files
      .filter((f) => f.parentId === currentFolderId)
      .map((f) => f.name);

    const addedItems: AndroidFileItem[] = [];
    const addedTasks: TransferTask[] = [];
    const now = new Date().toISOString();
    const speed = getPresetThroughputBytesPerSec(speedPreset, device.maxBandwidthMBps);

    Array.from(fileList).forEach((rawFile, idx) => {
      const uniqueName = generateUniqueName([...existingNames, ...addedItems.map((i) => i.name)], rawFile.name);
      const category = getFileCategory(uniqueName, rawFile.type);
      const objectUrl = URL.createObjectURL(rawFile);
      const newId = `upload-${Date.now()}-${idx}`;
      const newPath = `${targetDir}/${uniqueName}`;

      addedItems.push({
        id: newId,
        parentId: currentFolderId,
        name: uniqueName,
        path: newPath,
        category,
        sizeBytes: rawFile.size,
        modifiedAt: now,
        mimeType: rawFile.type || 'application/octet-stream',
        objectUrl,
        thumbnailUrl: category === 'image' ? objectUrl : undefined,
      });

      addedTasks.push({
        id: `tx-up-${Date.now()}-${idx}`,
        fileId: newId,
        fileName: uniqueName,
        sourcePath: `~/Mac/${rawFile.name}`,
        targetPath: newPath,
        direction: 'to-android',
        category,
        totalBytes: rawFile.size || 1024,
        transferredBytes: 0,
        speedBytesPerSec: speed,
        status: 'active',
        startedAt: now,
        downloadUrl: objectUrl,
      });
    });

    setFiles((prev) => [...addedItems, ...prev]);
    setTransfers((prev) => [...addedTasks, ...prev]);
    if (addedItems[0]) {
      setFocusedId(addedItems[0].id);
    }
    showToast(`Uploading ${addedItems.length} ${addedItems.length === 1 ? 'file' : 'files'} to ${parentFolder?.name ?? 'device'}`);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    const parentFolder = files.find((f) => f.id === currentFolderId);
    const existingNames = files
      .filter((f) => f.parentId === currentFolderId)
      .map((f) => f.name);
    const safeName = generateUniqueName(existingNames, trimmed);
    const folderId = `folder-custom-${Date.now()}`;

    const newFolder: AndroidFileItem = {
      id: folderId,
      parentId: currentFolderId,
      name: safeName,
      path: `${parentFolder?.path ?? '/sdcard'}/${safeName}`,
      category: 'folder',
      sizeBytes: 0,
      modifiedAt: new Date().toISOString(),
      mimeType: 'inode/directory',
    };

    setFiles((prev) => [newFolder, ...prev]);
    setNewFolderName('');
    setNewFolderOpen(false);
    setFocusedId(folderId);
    showToast(`Created folder "${safeName}"`);
  };

  const handleConnectUsb = async () => {
    setIsConnectingUsb(true);
    setUsbNotice(null);
    const result = await connectRealWebUsbDevice();
    setIsConnectingUsb(false);

    if (result.status === 'connected' && result.device) {
      setDevice(result.device);
      setActiveView('device');
      setUsbNotice(result.notice ?? null);
      showToast(`Connected to ${result.device.name}`);
    } else if (result.notice) {
      setUsbNotice(result.notice);
      setActiveView('device');
      showToast(result.status === 'unsupported' ? 'WebUSB unavailable in this browser' : result.notice);
    }
  };

  const selectedItemsList = useMemo(
    () => files.filter((f) => selectedIds.has(f.id) && f.category !== 'folder'),
    [files, selectedIds],
  );
  const selectedTotalBytes = selectedItemsList.reduce((sum, f) => sum + f.sizeBytes, 0);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-[#14171D] dark:bg-[#111317] dark:text-[#EEF0F4]">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        aria-label="Choose files to upload from Mac"
        onChange={(e) => {
          handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <Sidebar
        device={device}
        activeView={activeView}
        currentFolderId={currentFolderId}
        showingStarred={showingStarred}
        shortcuts={SIDEBAR_SHORTCUTS}
        activeTransferCount={activeTransferCount}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectView={(view) => setActiveView(view)}
        onSelectFolder={navigateToFolder}
        onSelectStarred={() => {
          setActiveView('explorer');
          setShowingStarred(true);
          setSearchQuery('');
          setSelectedIds(new Set());
        }}
        onConnectUsb={handleConnectUsb}
        isConnectingUsb={isConnectingUsb}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Toolbar
          activeView={activeView}
          breadcrumbs={breadcrumbs}
          showingStarred={showingStarred}
          canGoBack={historyIndex > 0}
          canGoForward={historyIndex < history.length - 1}
          searchQuery={searchQuery}
          viewMode={viewMode}
          sortField={sortField}
          sortDirection={sortDirection}
          inspectorOpen={inspectorOpen}
          darkMode={darkMode}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onBack={handleBack}
          onForward={handleForward}
          onNavigateFolder={navigateToFolder}
          onSearchChange={setSearchQuery}
          onViewModeChange={setViewMode}
          onSortChange={handleSortChange}
          onToggleInspector={() => setInspectorOpen((o) => !o)}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
        />

        <main className="flex min-h-0 flex-1 overflow-hidden">
          {activeView === 'explorer' && (
            <>
              <div
                className="relative flex min-w-0 flex-1 flex-col overflow-y-auto"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingUpload(true);
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget === e.target) setIsDraggingUpload(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingUpload(false);
                  handleUploadFiles(e.dataTransfer.files);
                }}
              >
                {/* Drop overlay */}
                {isDraggingUpload && (
                  <div className="pointer-events-none absolute inset-4 z-30 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#0A66E0] bg-[#EFF6FF]/90 text-[#0A66E0] backdrop-blur-sm dark:border-[#3B82F6] dark:bg-[#172338]/90 dark:text-[#93C5FD]">
                    <Upload className="h-9 w-9" />
                    <p className="mt-2 text-[14px] font-semibold">Drop files to transfer to Android</p>
                  </div>
                )}

                {/* Filter & action sub-bar */}
                <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-[#EDF0F4] px-3 py-2 sm:px-5 sm:py-2.5 dark:border-[#1E222B]">
                  <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'image', label: 'Photos' },
                        { id: 'video', label: 'Videos' },
                        { id: 'audio', label: 'Audio' },
                        { id: 'document', label: 'Docs' },
                      ] as Array<{ id: FileCategory | 'all'; label: string }>
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setShowingStarred(false);
                          setCategoryFilter(cat.id);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          categoryFilter === cat.id && !showingStarred
                            ? 'bg-[#EBF2FE] text-[#0A66E0] dark:bg-[#1E2C44] dark:text-[#93C5FD]'
                            : 'text-[#5B6372] hover:bg-[#F2F4F7] hover:text-[#14171D] dark:text-[#8E98AA] dark:hover:bg-[#1E222B] dark:hover:text-[#EEF0F4]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-[12px] text-[#5B6372] dark:text-[#8E98AA]">
                    <span className="hidden sm:inline tabular-nums">
                      {visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewFolderOpen((o) => !o)}
                      aria-label="New Folder"
                      className="flex h-7 items-center gap-1.5 rounded-md px-2 font-medium text-[#344054] hover:bg-[#F2F4F7] dark:text-[#CBD2DC] dark:hover:bg-[#1E222B] whitespace-nowrap"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">New Folder</span>
                    </button>
                  </div>
                </div>

                {/* Inline New Folder form */}
                {newFolderOpen && (
                  <form
                    onSubmit={handleCreateFolder}
                    className="flex items-center gap-2 border-b border-[#E4E7EC] bg-[#F8F9FB] px-5 py-2.5 dark:border-[#242832] dark:bg-[#171A21]"
                  >
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Folder name (e.g. Trip_2027)"
                      aria-label="New folder name"
                      autoFocus
                      className="h-8 flex-1 max-w-xs rounded-md border border-[#D4D9E2] bg-white px-2.5 text-[12.5px] focus:border-[#0A66E0] focus:outline-none dark:border-[#303642] dark:bg-[#111317] dark:text-[#EEF0F4]"
                    />
                    <button
                      type="submit"
                      className="h-8 rounded-md bg-[#0A66E0] px-3 text-[12px] font-medium text-white hover:bg-[#0854B8]"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewFolderOpen(false);
                        setNewFolderName('');
                      }}
                      className="h-8 rounded-md px-2.5 text-[12px] text-[#5B6372] hover:bg-[#E7E9EE] dark:text-[#8E98AA] dark:hover:bg-[#232732]"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                {/* Mobile search bar */}
                <div className="border-b border-[#EDF0F4] px-4 py-2 md:hidden dark:border-[#1E222B]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search device files"
                      aria-label="Search device files mobile"
                      className="h-9 w-full rounded-lg border border-[#E4E7EC] bg-[#F8F9FB] pl-8 pr-3 text-[13px] focus:border-[#0A66E0] focus:outline-none dark:border-[#2A2F3A] dark:bg-[#191C23] dark:text-[#EEF0F4]"
                    />
                  </div>
                </div>

                {/* Files viewport */}
                <div className="flex-1 p-4 sm:p-5">
                  {visibleItems.length === 0 ? (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D4D9E2] p-8 text-center dark:border-[#2A2F3A]">
                      <p className="text-[14px] font-medium text-[#344054] dark:text-[#CBD2DC]">
                        {searchQuery ? `No files match "${searchQuery}"` : 'This folder is empty'}
                      </p>
                      <p className="mt-1 text-[12.5px] text-[#667085] dark:text-[#8690A2]">
                        {searchQuery
                          ? 'Try clearing the search query or switching to All.'
                          : 'Drag and drop files from your Mac here, or click Upload from Mac.'}
                      </p>
                      {searchQuery ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setCategoryFilter('all');
                          }}
                          className="mt-4 h-8 rounded-lg border border-[#D4D9E2] bg-white px-3 text-[12px] font-medium text-[#1F242D] hover:bg-[#F5F6F8] dark:border-[#303642] dark:bg-[#1E222A] dark:text-[#E5E7EB]"
                        >
                          Clear Filters
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-4 flex h-8 items-center gap-1.5 rounded-lg bg-[#0A66E0] px-3 text-[12px] font-medium text-white hover:bg-[#0854B8]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Upload from Mac
                        </button>
                      )}
                    </div>
                  ) : viewMode === 'grid' ? (
                    <FileGrid
                      items={visibleItems}
                      selectedIds={selectedIds}
                      focusedId={focusedId}
                      folderCounts={folderCounts}
                      onSelect={handleSelectItem}
                      onOpenFolder={navigateToFolder}
                      onToggleStar={handleToggleStar}
                    />
                  ) : (
                    <FileTable
                      items={visibleItems}
                      selectedIds={selectedIds}
                      focusedId={focusedId}
                      folderCounts={folderCounts}
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSortChange={handleSortChange}
                      onSelect={handleSelectItem}
                      onToggleSelectAll={handleToggleSelectAll}
                      onOpenFolder={navigateToFolder}
                      onToggleStar={handleToggleStar}
                      onTransferSingle={(item) => enqueueTransferToMac([item])}
                    />
                  )}
                </div>

                {/* Contextual multi-select action bar */}
                {selectedItemsList.length > 0 && (
                  <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4D9E2] bg-white/95 px-4 py-3 backdrop-blur-md sm:px-5 dark:border-[#2C323F] dark:bg-[#161920]/95">
                    <div className="text-[13px] font-medium text-[#14171D] dark:text-[#EEF0F4] tabular-nums">
                      {selectedItemsList.length} selected ·{' '}
                      <span className="font-mono text-[12px] text-[#5B6372] dark:text-[#8E98AA]">
                        {formatBytes(selectedTotalBytes)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteItems(selectedItemsList.map((i) => i.id))}
                        className="flex h-8 items-center gap-1.5 rounded-lg border border-[#E4E7EC] px-3 text-[12px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] dark:border-[#303642] dark:text-[#F87171] dark:hover:bg-[#2A1B1D]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          enqueueTransferToMac(selectedItemsList);
                          setSelectedIds(new Set());
                          setActiveView('transfers');
                        }}
                        className="flex h-8 items-center gap-1.5 rounded-lg bg-[#0A66E0] px-3.5 text-[12px] font-medium text-white hover:bg-[#0854B8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Transfer to Mac
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds(new Set())}
                        aria-label="Clear selection"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#667085] hover:bg-[#F2F4F7] dark:text-[#8E98AA] dark:hover:bg-[#232732]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {inspectorOpen && (
                <InspectorPane
                  item={focusedItem}
                  folderChildCount={focusedItem ? folderCounts.get(focusedItem.id) ?? 0 : 0}
                  onClose={() => setInspectorOpen(false)}
                  onTransfer={(item) => enqueueTransferToMac([item])}
                  onToggleStar={handleToggleStar}
                  onRename={handleRenameItem}
                  onDelete={(id) => handleDeleteItems([id])}
                  onOpenFolder={navigateToFolder}
                />
              )}
            </>
          )}

          {activeView === 'transfers' && (
            <div className="flex-1 overflow-y-auto bg-[#FAFBFD] dark:bg-[#111317]">
              <TransferQueueView
                transfers={transfers}
                speedPreset={speedPreset}
                throughputHistory={throughputHistory}
                maxBandwidthMBps={device.maxBandwidthMBps}
                onSpeedPresetChange={setSpeedPreset}
                onPauseTask={(id) =>
                  setTransfers((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, status: 'paused', speedBytesPerSec: 0 } : t)),
                  )
                }
                onResumeTask={(id) =>
                  setTransfers((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, status: 'active' } : t)),
                  )
                }
                onRemoveTask={(id) => setTransfers((prev) => prev.filter((t) => t.id !== id))}
                onRetryTask={(id) =>
                  setTransfers((prev) =>
                    prev.map((t) =>
                      t.id === id ? { ...t, status: 'active', transferredBytes: 0 } : t,
                    ),
                  )
                }
                onClearCompleted={() =>
                  setTransfers((prev) => prev.filter((t) => t.status !== 'completed'))
                }
                onSaveToDisk={(task) => {
                  if (task.downloadUrl) {
                    triggerRealDownload(task.downloadUrl, task.fileName);
                    showToast(`Saved ${task.fileName}`);
                  }
                }}
              />
            </div>
          )}

          {activeView === 'device' && (
            <div className="flex-1 overflow-y-auto bg-[#FAFBFD] dark:bg-[#111317]">
              <DeviceInspectorView
                device={device}
                files={files}
                isConnecting={isConnectingUsb}
                usbNotice={usbNotice}
                onConnectUsb={handleConnectUsb}
                onSwitchToDemo={() => {
                  setDevice(SAMPLE_DEVICE);
                  setUsbNotice(null);
                  showToast('Loaded sample Pixel 9 Pro');
                }}
                onOpenMacSetup={() => setActiveView('mac-setup')}
              />
            </div>
          )}

          {activeView === 'mac-setup' && (
            <div className="flex-1 overflow-y-auto bg-[#FAFBFD] dark:bg-[#111317]">
              <MacSetupView />
            </div>
          )}
        </main>
      </div>

      {/* Transient feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-[#2C323F] bg-[#14171D] px-4 py-2.5 text-[12.5px] font-medium text-white shadow-lg dark:border-[#3A4252] dark:bg-[#EEF0F4] dark:text-[#14171D]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
