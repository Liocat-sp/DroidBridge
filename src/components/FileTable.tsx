import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  File,
  FileText,
  Film,
  Folder,
  Image as ImageIcon,
  Music,
  Star,
} from 'lucide-react';
import type { AndroidFileItem, SortDirection, SortField } from '../types/droid';
import { formatBytes, formatShortDate, getCategoryLabel } from '../utils/fileHelpers';

interface FileTableProps {
  items: AndroidFileItem[];
  selectedIds: Set<string>;
  focusedId: string | null;
  folderCounts: Map<string, number>;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortChange: (field: SortField) => void;
  onSelect: (item: AndroidFileItem, multi: boolean) => void;
  onToggleSelectAll: () => void;
  onOpenFolder: (folderId: string) => void;
  onToggleStar: (id: string) => void;
  onTransferSingle: (item: AndroidFileItem) => void;
}

function RowIcon({ item }: { item: AndroidFileItem }) {
  const imgSrc = item.objectUrl || item.thumbnailUrl;
  if ((item.category === 'image' || item.category === 'video') && imgSrc) {
    return (
      <img
        src={imgSrc}
        alt=""
        referrerPolicy="no-referrer"
        className="h-7 w-7 shrink-0 rounded object-cover border border-[#E4E7EC] dark:border-[#2C323F]"
      />
    );
  }
  const cls = 'h-4 w-4 shrink-0';
  switch (item.category) {
    case 'folder':
      return <Folder className={`${cls} text-[#2E7CF6] fill-[#2E7CF6]/18 dark:text-[#60A5FA]`} />;
    case 'image':
      return <ImageIcon className={`${cls} text-[#0A66E0] dark:text-[#60A5FA]`} />;
    case 'video':
      return <Film className={`${cls} text-[#0891B2] dark:text-[#22D3EE]`} />;
    case 'audio':
      return <Music className={`${cls} text-[#16A34A] dark:text-[#4ADE80]`} />;
    case 'document':
      return <FileText className={`${cls} text-[#D97706] dark:text-[#FBBF24]`} />;
    case 'archive':
      return <Archive className={`${cls} text-[#475569] dark:text-[#94A3B8]`} />;
    default:
      return <File className={`${cls} text-[#64748B] dark:text-[#94A3B8]`} />;
  }
}

export function FileTable({
  items,
  selectedIds,
  focusedId,
  folderCounts,
  sortField,
  sortDirection,
  onSortChange,
  onSelect,
  onToggleSelectAll,
  onOpenFolder,
  onToggleStar,
  onTransferSingle,
}: FileTableProps) {
  const selectableFiles = items.filter((i) => i.category !== 'folder');
  const allSelected =
    selectableFiles.length > 0 && selectableFiles.every((i) => selectedIds.has(i.id));

  const SortIndicator = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3 w-3 inline ml-1" />
    ) : (
      <ArrowDown className="h-3 w-3 inline ml-1" />
    );
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E4E7EC] bg-white dark:border-[#242832] dark:bg-[#14171D]">
      <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-b border-[#E4E7EC] bg-[#F8F9FB] text-[11.5px] font-semibold text-[#5B6372] dark:border-[#242832] dark:bg-[#191C23] dark:text-[#8E98AA]">
            <th className="w-10 px-3 py-2.5">
              <button
                type="button"
                onClick={onToggleSelectAll}
                disabled={selectableFiles.length === 0}
                aria-label={allSelected ? 'Deselect all files' : 'Select all files'}
                className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                  allSelected
                    ? 'border-[#0A66E0] bg-[#0A66E0] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6]'
                    : 'border-[#CFD6E2] bg-white disabled:opacity-40 dark:border-[#3C4352] dark:bg-[#14171D]'
                }`}
              >
                {allSelected && <Check className="h-3 w-3" strokeWidth={2.5} />}
              </button>
            </th>
            <th className="px-2 py-2.5">
              <button type="button" onClick={() => onSortChange('name')} className="hover:text-[#14171D] dark:hover:text-[#EEF0F4]">
                Name
                <SortIndicator field="name" />
              </button>
            </th>
            <th className="px-3 py-2.5">
              <button type="button" onClick={() => onSortChange('date')} className="hover:text-[#14171D] dark:hover:text-[#EEF0F4]">
                Date Modified
                <SortIndicator field="date" />
              </button>
            </th>
            <th className="px-3 py-2.5">
              <button type="button" onClick={() => onSortChange('kind')} className="hover:text-[#14171D] dark:hover:text-[#EEF0F4]">
                Kind
                <SortIndicator field="kind" />
              </button>
            </th>
            <th className="px-3 py-2.5 text-right">
              <button type="button" onClick={() => onSortChange('size')} className="hover:text-[#14171D] dark:hover:text-[#EEF0F4]">
                Size
                <SortIndicator field="size" />
              </button>
            </th>
            <th className="w-24 px-3 py-2.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F2F5] dark:divide-[#1E222B]">
          {items.map((item) => {
            const isSelected = selectedIds.has(item.id);
            const isFocused = focusedId === item.id;
            const count = folderCounts.get(item.id) ?? 0;

            return (
              <tr
                key={item.id}
                className={`group h-11 transition-colors ${
                  isSelected || isFocused
                    ? 'bg-[#EFF6FF] dark:bg-[#1B2536]'
                    : 'hover:bg-[#F8F9FB] dark:hover:bg-[#1A1E26]'
                }`}
              >
                <td className="px-3">
                  {item.category !== 'folder' && (
                    <button
                      type="button"
                      onClick={() => onSelect(item, true)}
                      aria-label={isSelected ? `Deselect ${item.name}` : `Select ${item.name}`}
                      className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                        isSelected
                          ? 'border-[#0A66E0] bg-[#0A66E0] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6]'
                          : 'border-[#CFD6E2] bg-white dark:border-[#3C4352] dark:bg-[#14171D]'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </button>
                  )}
                </td>
                <td className="px-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.category === 'folder') {
                        onOpenFolder(item.id);
                      } else {
                        onSelect(item, false);
                      }
                    }}
                    className="flex w-full items-center gap-2.5 py-1.5 text-left focus:outline-none focus-visible:underline"
                  >
                    <RowIcon item={item} />
                    <span className="truncate font-medium text-[#14171D] dark:text-[#EEF0F4]">
                      {item.name}
                    </span>
                  </button>
                </td>
                <td className="px-3 text-[#5B6372] dark:text-[#8E98AA] whitespace-nowrap tabular-nums">
                  {formatShortDate(item.modifiedAt)}
                </td>
                <td className="px-3 text-[#5B6372] dark:text-[#8E98AA] whitespace-nowrap">
                  {getCategoryLabel(item.category)}
                </td>
                <td className="px-3 text-right font-mono text-[12px] text-[#344054] dark:text-[#CBD2DC] whitespace-nowrap tabular-nums">
                  {item.category === 'folder' ? `${count} items` : formatBytes(item.sizeBytes)}
                </td>
                <td className="px-3 text-right">
                  {item.category !== 'folder' && (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleStar(item.id)}
                        aria-label={item.starred ? `Unfavorite ${item.name}` : `Favorite ${item.name}`}
                        className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[#EBEEF3] dark:hover:bg-[#262B36] ${
                          item.starred ? 'text-[#D97706] dark:text-[#FBBF24]' : 'text-[#98A2B3]'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${item.starred ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTransferSingle(item)}
                        aria-label={`Transfer ${item.name} to Mac`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#475467] transition-colors hover:bg-[#EBEEF3] hover:text-[#0A66E0] dark:text-[#98A2B3] dark:hover:bg-[#262B36] dark:hover:text-[#60A5FA]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
