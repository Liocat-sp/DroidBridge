import {
  Camera,
  Download,
  FileText,
  Film,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Music,
  Smartphone,
  Star,
  Terminal,
  ArrowLeftRight,
  Usb,
  X,
} from 'lucide-react';
import type { AndroidDeviceInfo, SidebarShortcut, WorkspaceView } from '../types/droid';
import { formatBytes } from '../utils/fileHelpers';

interface SidebarProps {
  device: AndroidDeviceInfo | null;
  activeView: WorkspaceView;
  currentFolderId: string;
  showingStarred: boolean;
  shortcuts: SidebarShortcut[];
  activeTransferCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: WorkspaceView) => void;
  onSelectFolder: (folderId: string) => void;
  onSelectStarred: () => void;
  onConnectUsb: () => void;
  isConnectingUsb: boolean;
}

function ShortcutIcon({ icon }: { icon: SidebarShortcut['icon'] }) {
  const cls = 'h-4 w-4 shrink-0';
  switch (icon) {
    case 'camera':
      return <Camera className={cls} />;
    case 'image':
      return <ImageIcon className={cls} />;
    case 'film':
      return <Film className={cls} />;
    case 'music':
      return <Music className={cls} />;
    case 'download':
      return <Download className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    case 'star':
      return <Star className={cls} />;
    default:
      return <Folder className={cls} />;
  }
}

export function Sidebar({
  device,
  activeView,
  currentFolderId,
  showingStarred,
  shortcuts,
  activeTransferCount,
  isOpenMobile,
  onCloseMobile,
  onSelectView,
  onSelectFolder,
  onSelectStarred,
  onConnectUsb,
  isConnectingUsb,
}: SidebarProps) {
  const storagePercent =
    device && device.totalStorageBytes > 0
      ? Math.min(100, Math.round((device.usedStorageBytes / device.totalStorageBytes) * 100))
      : 0;

  const content = (
    <aside
      aria-label="Workspace navigation"
      className="flex h-full w-[252px] shrink-0 flex-col border-r border-[#E4E7EC] bg-[#F5F6F8] dark:border-[#242832] dark:bg-[#171A20]"
    >
      {/* Brand header — macOS window chrome spacing */}
      <div className="flex h-14 items-center justify-between px-4">
        <button
          type="button"
          onClick={() => onSelectView('explorer')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66E0] rounded-md"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0A66E0] text-white">
            <Usb className="h-4 w-4" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-[#14171D] dark:text-[#EEF0F4] whitespace-nowrap">
            DroidBridge
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#5B6372] hover:bg-[#E7E9EE] lg:hidden dark:text-[#98A2B3] dark:hover:bg-[#232730]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Connected Device summary */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            onSelectView('device');
            onCloseMobile();
          }}
          className={`w-full rounded-lg border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66E0] ${
            activeView === 'device'
              ? 'border-[#0A66E0]/40 bg-white dark:border-[#3B82F6]/50 dark:bg-[#1E222A]'
              : 'border-[#E4E7EC] bg-white/80 hover:bg-white dark:border-[#262B35] dark:bg-[#1C2027] dark:hover:bg-[#21252E]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66E0] dark:text-[#60A5FA]" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
                {device ? device.name : 'No device connected'}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#5B6372] dark:text-[#98A2B3]">
                {device ? (
                  <>
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        device.connectionMode === 'webusb' ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {device.connectionMode === 'webusb' ? 'USB-C Live' : 'Demo Device'} · {device.protocol}
                    </span>
                  </>
                ) : (
                  <span>Plug in via USB-C</span>
                )}
              </div>
            </div>
          </div>

          {device && device.totalStorageBytes > 0 && (
            <div className="mt-2.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC] dark:bg-[#2B303B]">
                <div
                  className="h-full rounded-full bg-[#0A66E0] dark:bg-[#3B82F6] transition-all"
                  style={{ width: `${storagePercent}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[#5B6372] dark:text-[#98A2B3] tabular-nums">
                <span>{formatBytes(device.usedStorageBytes)} used</span>
                <span>{formatBytes(device.totalStorageBytes - device.usedStorageBytes)} free</span>
              </div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onConnectUsb}
          disabled={isConnectingUsb}
          className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#D4D9E2] bg-white px-3 text-[12px] font-medium text-[#1F242D] transition-colors hover:bg-[#F9FAFB] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66E0] dark:border-[#303642] dark:bg-[#1E222A] dark:text-[#E5E7EB] dark:hover:bg-[#252A34]"
        >
          <Usb className="h-3.5 w-3.5 text-[#0A66E0] dark:text-[#60A5FA]" />
          <span className="whitespace-nowrap">
            {isConnectingUsb ? 'Scanning USB-C...' : 'Connect USB-C Device'}
          </span>
        </button>
      </div>

      {/* Scrollable navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {/* Android Folders */}
        <div>
          <div className="px-2 pb-1.5 text-[11px] font-semibold tracking-wide text-[#667085] dark:text-[#8690A2]">
            Device Folders
          </div>
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectFolder('folder-root');
                  onCloseMobile();
                }}
                className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors whitespace-nowrap ${
                  activeView === 'explorer' && !showingStarred && currentFolderId === 'folder-root'
                    ? 'bg-[#E5EAF2] font-medium text-[#0A66E0] dark:bg-[#252B37] dark:text-[#93C5FD]'
                    : 'text-[#344054] hover:bg-[#EBEEF3] dark:text-[#CBD2DC] dark:hover:bg-[#222630]'
                }`}
              >
                <HardDrive className="h-4 w-4 shrink-0" />
                <span className="truncate">Internal Storage</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectStarred();
                  onCloseMobile();
                }}
                className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors whitespace-nowrap ${
                  activeView === 'explorer' && showingStarred
                    ? 'bg-[#E5EAF2] font-medium text-[#0A66E0] dark:bg-[#252B37] dark:text-[#93C5FD]'
                    : 'text-[#344054] hover:bg-[#EBEEF3] dark:text-[#CBD2DC] dark:hover:bg-[#222630]'
                }`}
              >
                <Star className="h-4 w-4 shrink-0" />
                <span className="truncate">Favorites</span>
              </button>
            </li>
            {shortcuts.map((shortcut) => {
              const isActive =
                activeView === 'explorer' && !showingStarred && currentFolderId === shortcut.folderId;
              return (
                <li key={shortcut.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFolder(shortcut.folderId);
                      onCloseMobile();
                    }}
                    className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#E5EAF2] font-medium text-[#0A66E0] dark:bg-[#252B37] dark:text-[#93C5FD]'
                        : 'text-[#344054] hover:bg-[#EBEEF3] dark:text-[#CBD2DC] dark:hover:bg-[#222630]'
                    }`}
                  >
                    <ShortcutIcon icon={shortcut.icon} />
                    <span className="truncate">{shortcut.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Utilities */}
        <div>
          <div className="px-2 pb-1.5 text-[11px] font-semibold tracking-wide text-[#667085] dark:text-[#8690A2]">
            Workspace
          </div>
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectView('transfers');
                  onCloseMobile();
                }}
                className={`flex h-8 w-full items-center justify-between gap-2 rounded-md px-2 text-[13px] transition-colors whitespace-nowrap ${
                  activeView === 'transfers'
                    ? 'bg-[#E5EAF2] font-medium text-[#0A66E0] dark:bg-[#252B37] dark:text-[#93C5FD]'
                    : 'text-[#344054] hover:bg-[#EBEEF3] dark:text-[#CBD2DC] dark:hover:bg-[#222630]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ArrowLeftRight className="h-4 w-4 shrink-0" />
                  <span className="truncate">Transfers</span>
                </span>
                {activeTransferCount > 0 && (
                  <span className="font-mono text-[11px] font-medium text-[#0A66E0] dark:text-[#60A5FA] tabular-nums">
                    {activeTransferCount}
                  </span>
                )}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectView('device');
                  onCloseMobile();
                }}
                className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors whitespace-nowrap ${
                  activeView === 'device'
                    ? 'bg-[#E5EAF2] font-medium text-[#0A66E0] dark:bg-[#252B37] dark:text-[#93C5FD]'
                    : 'text-[#344054] hover:bg-[#EBEEF3] dark:text-[#CBD2DC] dark:hover:bg-[#222630]'
                }`}
              >
                <Smartphone className="h-4 w-4 shrink-0" />
                <span className="truncate">Device Inspector</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectView('mac-setup');
                  onCloseMobile();
                }}
                className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors whitespace-nowrap ${
                  activeView === 'mac-setup'
                    ? 'bg-[#E5EAF2] font-medium text-[#0A66E0] dark:bg-[#252B37] dark:text-[#93C5FD]'
                    : 'text-[#344054] hover:bg-[#EBEEF3] dark:text-[#CBD2DC] dark:hover:bg-[#222630]'
                }`}
              >
                <Terminal className="h-4 w-4 shrink-0" />
                <span className="truncate">Mac App Setup</span>
              </button>
            </li>
          </ul>
        </div>
      </nav>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex h-full">{content}</div>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
