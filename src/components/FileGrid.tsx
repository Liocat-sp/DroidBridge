import {
  Archive,
  Check,
  File,
  FileText,
  Film,
  Folder,
  Image as ImageIcon,
  Music,
  Play,
  Star,
} from 'lucide-react';
import type { AndroidFileItem } from '../types/droid';
import { formatBytes, formatShortDate } from '../utils/fileHelpers';

interface FileGridProps {
  items: AndroidFileItem[];
  selectedIds: Set<string>;
  focusedId: string | null;
  folderCounts: Map<string, number>;
  onSelect: (item: AndroidFileItem, multi: boolean) => void;
  onOpenFolder: (folderId: string) => void;
  onToggleStar: (id: string) => void;
}

function ItemVisual({ item }: { item: AndroidFileItem }) {
  const imgSrc = item.objectUrl || item.thumbnailUrl;

  if (item.category === 'folder') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F1F5FA] dark:bg-[#1B202A]">
        <Folder className="h-14 w-14 text-[#2E7CF6] fill-[#2E7CF6]/18 dark:text-[#60A5FA] dark:fill-[#60A5FA]/20" strokeWidth={1.5} />
      </div>
    );
  }

  if ((item.category === 'image' || item.category === 'video') && imgSrc) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#EBEEF3] dark:bg-[#1E222A]">
        <img
          src={imgSrc}
          alt={item.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
        {item.category === 'video' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm">
              <Play className="h-4 w-4 fill-current ml-0.5" />
            </span>
          </div>
        )}
        {item.category === 'video' && item.exif?.duration && (
          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
            {item.exif.duration}
          </span>
        )}
      </div>
    );
  }

  const iconCls = 'h-10 w-10 text-[#64748B] dark:text-[#94A3B8]';
  let icon = <File className={iconCls} strokeWidth={1.5} />;
  let bg = 'bg-[#F4F5F7] dark:bg-[#1C2028]';

  if (item.category === 'image') {
    icon = <ImageIcon className="h-10 w-10 text-[#0A66E0] dark:text-[#60A5FA]" strokeWidth={1.5} />;
    bg = 'bg-[#EFF5FE] dark:bg-[#172030]';
  } else if (item.category === 'video') {
    icon = <Film className="h-10 w-10 text-[#0891B2] dark:text-[#22D3EE]" strokeWidth={1.5} />;
    bg = 'bg-[#EEF9FC] dark:bg-[#15242B]';
  } else if (item.category === 'audio') {
    icon = <Music className="h-10 w-10 text-[#16A34A] dark:text-[#4ADE80]" strokeWidth={1.5} />;
    bg = 'bg-[#EFFAF3] dark:bg-[#14251B]';
  } else if (item.category === 'document') {
    icon = <FileText className="h-10 w-10 text-[#D97706] dark:text-[#FBBF24]" strokeWidth={1.5} />;
    bg = 'bg-[#FEF7EC] dark:bg-[#272015]';
  } else if (item.category === 'archive') {
    icon = <Archive className="h-10 w-10 text-[#475569] dark:text-[#94A3B8]" strokeWidth={1.5} />;
  }

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-1.5 ${bg}`}>
      {icon}
      <span className="font-mono text-[10px] uppercase tracking-wider text-[#667085] dark:text-[#8690A2]">
        {item.name.split('.').pop()}
      </span>
    </div>
  );
}

export function FileGrid({
  items,
  selectedIds,
  focusedId,
  folderCounts,
  onSelect,
  onOpenFolder,
  onToggleStar,
}: FileGridProps) {
  return (
    <div
      role="region"
      aria-label="Files grid"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
    >
      {items.map((item) => {
        const isSelected = selectedIds.has(item.id);
        const isFocused = focusedId === item.id;
        const count = folderCounts.get(item.id) ?? 0;

        return (
          <div
            key={item.id}
            className={`group relative flex flex-col overflow-hidden rounded-xl border transition-colors ${
              isSelected || isFocused
                ? 'border-[#0A66E0] bg-[#EFF6FF]/60 dark:border-[#3B82F6] dark:bg-[#1A2436]'
                : 'border-[#E4E7EC] bg-white hover:border-[#CFD6E2] dark:border-[#242832] dark:bg-[#161920] dark:hover:border-[#343B49]'
            }`}
          >
            {/* Primary open/select button */}
            <button
              type="button"
              onClick={() => {
                if (item.category === 'folder') {
                  onSelect(item, false);
                } else {
                  onSelect(item, false);
                }
              }}
              onDoubleClick={() => {
                if (item.category === 'folder') {
                  onOpenFolder(item.id);
                }
              }}
              aria-label={`${item.category === 'folder' ? 'Folder' : 'File'} ${item.name}`}
              className="flex flex-1 flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66E0]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#EDF0F4] dark:border-[#222630]">
                <ItemVisual item={item} />
              </div>

              <div className="flex flex-1 flex-col justify-between gap-1 p-3">
                <div className="truncate text-[13px] font-medium text-[#14171D] dark:text-[#EEF0F4]">
                  {item.name}
                </div>
                <div className="flex items-center gap-1.5 text-[11.5px] text-[#5B6372] dark:text-[#8E98AA] tabular-nums">
                  {item.category === 'folder' ? (
                    <span>
                      {count} {count === 1 ? 'item' : 'items'}
                    </span>
                  ) : (
                    <>
                      <span className="font-mono">{formatBytes(item.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{formatShortDate(item.modifiedAt)}</span>
                    </>
                  )}
                </div>
              </div>
            </button>

            {/* Quick open button for folders on single click */}
            {item.category === 'folder' && (
              <button
                type="button"
                onClick={() => onOpenFolder(item.id)}
                aria-label={`Open folder ${item.name}`}
                className="absolute right-2 top-2 rounded-md border border-[#D4D9E2]/90 bg-white/95 px-2 py-1 text-[11px] font-medium text-[#1F242D] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 dark:border-[#343B49] dark:bg-[#1E222B]/95 dark:text-[#E5E7EB]"
              >
                Open
              </button>
            )}

            {/* Selection checkbox */}
            {item.category !== 'folder' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(item, true);
                }}
                aria-label={isSelected ? `Deselect ${item.name}` : `Select ${item.name}`}
                aria-pressed={isSelected}
                className={`absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border transition-all ${
                  isSelected
                    ? 'border-[#0A66E0] bg-[#0A66E0] text-white opacity-100 dark:border-[#3B82F6] dark:bg-[#3B82F6]'
                    : 'border-white/80 bg-black/35 text-transparent opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/55'
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            )}

            {/* Favorite star */}
            {item.category !== 'folder' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar(item.id);
                }}
                aria-label={item.starred ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`}
                aria-pressed={Boolean(item.starred)}
                className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md transition-opacity ${
                  item.starred
                    ? 'bg-black/45 text-[#FBBF24] opacity-100'
                    : 'bg-black/35 text-white/90 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/55'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${item.starred ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
