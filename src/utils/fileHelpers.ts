import type {
  AndroidFileItem,
  FileCategory,
  SortDirection,
  SortField,
  SpeedPreset,
  StorageBreakdownSegment,
} from '../types/droid';

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = Math.max(0, decimals);
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const value = bytes / Math.pow(k, i);
  const formatted = i === 0 ? Math.round(value).toString() : value.toFixed(dm);
  return `${formatted.replace(/\.0$/, '')} ${sizes[i]}`;
}

export function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0 MB/s';
  const mb = bytesPerSec / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB/s`;
  }
  const kb = bytesPerSec / 1024;
  return `${Math.round(kb)} KB/s`;
}

export function formatEta(remainingBytes: number, speedBytesPerSec: number): string {
  if (remainingBytes <= 0) return 'Done';
  if (!Number.isFinite(speedBytesPerSec) || speedBytesPerSec <= 0) return 'Calculating...';
  const totalSeconds = Math.ceil(remainingBytes / speedBytesPerSec);
  if (totalSeconds < 60) return `${totalSeconds}s left`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s left` : `${mins}m left`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m left`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getFileCategory(name: string, mimeType = ''): FileCategory {
  const lowerMime = mimeType.toLowerCase();
  const ext = name.split('.').pop()?.toLowerCase() ?? '';

  if (lowerMime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'heic', 'dng', 'raw', 'gif'].includes(ext)) {
    return 'image';
  }
  if (lowerMime.startsWith('video/') || ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'].includes(ext)) {
    return 'video';
  }
  if (lowerMime.startsWith('audio/') || ['flac', 'mp3', 'wav', 'm4a', 'ogg', 'aac'].includes(ext)) {
    return 'audio';
  }
  if (
    lowerMime === 'application/pdf' ||
    lowerMime.startsWith('text/') ||
    ['pdf', 'doc', 'docx', 'txt', 'md', 'csv', 'xlsx', 'json', 'pptx'].includes(ext)
  ) {
    return 'document';
  }
  if (['zip', 'tar', 'gz', 'rar', '7z', 'apk'].includes(ext)) {
    return 'archive';
  }
  return 'other';
}

export function getCategoryLabel(category: FileCategory): string {
  switch (category) {
    case 'folder':
      return 'Folder';
    case 'image':
      return 'Photo';
    case 'video':
      return 'Video';
    case 'audio':
      return 'Audio';
    case 'document':
      return 'Document';
    case 'archive':
      return 'Archive';
    default:
      return 'File';
  }
}

export function filterAndSortItems(
  items: AndroidFileItem[],
  options: {
    folderId: string;
    searchQuery: string;
    categoryFilter: FileCategory | 'all' | 'starred';
    sortField: SortField;
    sortDirection: SortDirection;
  },
): AndroidFileItem[] {
  const query = options.searchQuery.trim().toLowerCase();

  let filtered: AndroidFileItem[];
  if (options.categoryFilter === 'starred') {
    filtered = items.filter((item) => item.starred && item.category !== 'folder');
  } else if (query.length > 0) {
    filtered = items.filter((item) => {
      const matchesName = item.name.toLowerCase().includes(query);
      const matchesPath = item.path.toLowerCase().includes(query);
      const matchesCategory = item.category.toLowerCase().includes(query);
      const matchesExt = options.categoryFilter === 'all' || item.category === options.categoryFilter;
      return (matchesName || matchesPath || matchesCategory) && matchesExt;
    });
  } else {
    filtered = items.filter((item) => {
      if (item.parentId !== options.folderId) return false;
      if (options.categoryFilter !== 'all' && item.category !== options.categoryFilter) return false;
      return true;
    });
  }

  const direction = options.sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    // Always pin folders above files for macOS Finder parity
    if (a.category === 'folder' && b.category !== 'folder') return -1;
    if (a.category !== 'folder' && b.category === 'folder') return 1;

    switch (options.sortField) {
      case 'size':
        return (a.sizeBytes - b.sizeBytes) * direction;
      case 'date':
        return (new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime()) * direction;
      case 'kind': {
        const cmp = getCategoryLabel(a.category).localeCompare(getCategoryLabel(b.category));
        return cmp !== 0 ? cmp * direction : a.name.localeCompare(b.name);
      }
      case 'name':
      default:
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }) * direction;
    }
  });
}

export function getBreadcrumbs(items: AndroidFileItem[], folderId: string): AndroidFileItem[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const chain: AndroidFileItem[] = [];
  let current = byId.get(folderId);
  const guard = new Set<string>();

  while (current && !guard.has(current.id)) {
    guard.add(current.id);
    chain.unshift(current);
    if (!current.parentId || current.parentId === '__root__') break;
    current = byId.get(current.parentId);
  }
  return chain;
}

export function computeStorageBreakdown(
  items: AndroidFileItem[],
  totalUsedBytes: number,
): StorageBreakdownSegment[] {
  const buckets: Record<string, { label: string; bytes: number; color: string; count: number }> = {
    image: { label: 'Photos', bytes: 0, color: '#0A66E0', count: 0 },
    video: { label: 'Videos', bytes: 0, color: '#0891B2', count: 0 },
    audio: { label: 'Audio', bytes: 0, color: '#16A34A', count: 0 },
    document: { label: 'Documents', bytes: 0, color: '#D97706', count: 0 },
    other: { label: 'Downloads & Archives', bytes: 0, color: '#64748B', count: 0 },
  };

  let mediaTotal = 0;
  for (const item of items) {
    if (item.category === 'folder') continue;
    const key =
      item.category === 'image' ||
      item.category === 'video' ||
      item.category === 'audio' ||
      item.category === 'document'
        ? item.category
        : 'other';
    buckets[key].bytes += item.sizeBytes;
    buckets[key].count += 1;
    mediaTotal += item.sizeBytes;
  }

  // Account for OS / App data on device beyond the visible user files
  const systemBytes = Math.max(0, totalUsedBytes - mediaTotal);

  const segments: StorageBreakdownSegment[] = Object.entries(buckets)
    .map(([key, val]) => ({ key, ...val }))
    .filter((seg) => seg.bytes > 0);

  if (systemBytes > 0) {
    segments.push({
      key: 'system',
      label: 'Apps & Android OS',
      bytes: systemBytes,
      color: '#94A3B8',
      count: 0,
    });
  }

  return segments;
}

export function getPresetThroughputBytesPerSec(preset: SpeedPreset, maxDeviceMBps: number): number {
  const baseMBps = Math.max(40, maxDeviceMBps);
  switch (preset) {
    case 'max':
      return baseMBps * 0.86 * 1024 * 1024;
    case 'balanced':
      return baseMBps * 0.45 * 1024 * 1024;
    case 'background':
      return Math.min(28, baseMBps * 0.16) * 1024 * 1024;
  }
}

export function generateUniqueName(existingNames: string[], desiredName: string): string {
  const taken = new Set(existingNames.map((n) => n.toLowerCase()));
  if (!taken.has(desiredName.toLowerCase())) return desiredName;

  const lastDot = desiredName.lastIndexOf('.');
  const base = lastDot > 0 ? desiredName.slice(0, lastDot) : desiredName;
  const ext = lastDot > 0 ? desiredName.slice(lastDot) : '';

  let counter = 2;
  while (taken.has(`${base} (${counter})${ext}`.toLowerCase())) {
    counter += 1;
  }
  return `${base} (${counter})${ext}`;
}

export function buildMacLauncherScript(): string {
  return `#!/bin/bash
# DroidBridge — macOS High-Speed USB-C Android Launcher
# Save and double-click (after running: chmod +x DroidBridge-Launch.command)

set -e
clear
echo "=========================================================="
echo "  DroidBridge — USB-C Android Inspector & Media Transfer"
echo "=========================================================="
echo ""

if ! command -v adb >/dev/null 2>&1; then
  echo "Android Platform Tools (adb) is not installed."
  if command -v brew >/dev/null 2>&1; then
    echo "Installing via Homebrew..."
    brew install android-platform-tools
  else
    echo "Install Homebrew from https://brew.sh, then run:"
    echo "  brew install android-platform-tools"
    exit 1
  fi
fi

echo "Scanning USB-C ports for connected Android devices..."
adb start-server >/dev/null 2>&1
DEVICES=$(adb devices -l | awk 'NR>1 && $2=="device" {print $0}')

if [ -z "$DEVICES" ]; then
  echo ""
  echo "No authorized Android device detected yet."
  echo "Check these steps on your phone:"
  echo "  1. Plug in via a USB-C data cable."
  echo "  2. Enable Settings > Developer options > USB debugging."
  echo "  3. Tap 'Allow USB debugging' on the phone screen."
  echo ""
  read -p "Press Enter to exit..."
  exit 0
fi

echo ""
echo "Connected device(s):"
echo "$DEVICES"
echo ""

MODEL=$(adb shell getprop ro.product.model | tr -d '\\r')
ANDROID_VER=$(adb shell getprop ro.build.version.release | tr -d '\\r')
BATTERY=$(adb shell dumpsys battery | awk '/level:/ {print $2; exit}' | tr -d '\\r')
echo "Device  : $MODEL (Android $ANDROID_VER)"
echo "Battery : \${BATTERY:-?}%"
echo ""

DEST="$HOME/Desktop/Android-Import-$(date +%Y-%m-%d)"
echo "Choose an action:"
echo "  1) Pull DCIM/Camera photos & videos -> $DEST"
echo "  2) Pull Downloads folder -> $DEST/Downloads"
echo "  3) Check internal storage usage"
echo "  4) Exit"
echo ""
read -p "Selection [1-4]: " CHOICE

case "$CHOICE" in
  1)
    mkdir -p "$DEST/Camera"
    echo "Transferring /sdcard/DCIM/Camera at maximum USB speed..."
    adb pull -a /sdcard/DCIM/Camera/. "$DEST/Camera/"
    open "$DEST/Camera"
    echo "Done! Opened $DEST/Camera in Finder."
    ;;
  2)
    mkdir -p "$DEST/Downloads"
    adb pull -a /sdcard/Download/. "$DEST/Downloads/"
    open "$DEST/Downloads"
    ;;
  3)
    adb shell df -h /sdcard
    ;;
  *)
    echo "Bye."
    ;;
esac
`;
}

export function buildMacSyncScript(): string {
  return `#!/bin/bash
# adb-sync-media.sh — Incremental high-speed Android media backup for macOS
# Usage: ./adb-sync-media.sh [destination_dir]

DEST="\${1:-$HOME/Pictures/AndroidBackup}"
mkdir -p "$DEST/Camera" "$DEST/Screenshots" "$DEST/Movies"

echo "Checking USB-C Android connection..."
adb wait-for-device

MODEL=$(adb shell getprop ro.product.model | tr -d '\\r')
echo "Syncing media from: $MODEL -> $DEST"

echo "-> Syncing DCIM/Camera..."
adb pull -a /sdcard/DCIM/Camera/. "$DEST/Camera/" || true

echo "-> Syncing DCIM/Screenshots..."
adb pull -a /sdcard/DCIM/Screenshots/. "$DEST/Screenshots/" || true

echo "-> Syncing Movies..."
adb pull -a /sdcard/Movies/. "$DEST/Movies/" || true

echo "Completed backup to $DEST"
open "$DEST"
`;
}
