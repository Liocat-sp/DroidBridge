import { useState } from 'react';
import {
  Archive,
  Check,
  Download,
  File,
  FileText,
  Film,
  Folder,
  Image as ImageIcon,
  Music,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { AndroidFileItem } from '../types/droid';
import { formatBytes, formatShortDate, getCategoryLabel } from '../utils/fileHelpers';

interface InspectorPaneProps {
  item: AndroidFileItem | null;
  folderChildCount: number;
  onClose: () => void;
  onTransfer: (item: AndroidFileItem) => void;
  onToggleStar: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
  onOpenFolder: (folderId: string) => void;
}

export function InspectorPane({
  item,
  folderChildCount,
  onClose,
  onTransfer,
  onToggleStar,
  onRename,
  onDelete,
  onOpenFolder,
}: InspectorPaneProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');

  if (!item) {
    return (
      <aside
        aria-label="Quick Look inspector"
        className="hidden md:flex h-full w-[304px] shrink-0 flex-col border-l border-[#E4E7EC] bg-[#FAFBFD] dark:border-[#242832] dark:bg-[#15181E]"
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#E4E7EC] px-4 dark:border-[#242832]">
          <span className="text-[12px] font-semibold text-[#5B6372] dark:text-[#8E98AA]">Quick Look</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#667085] hover:bg-[#EBEEF3] dark:text-[#8E98AA] dark:hover:bg-[#232732]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center p-5 text-center">
          <File className="h-10 w-10 text-[#CBD2DC] dark:text-[#3A4150]" strokeWidth={1.3} />
          <p className="mt-3 text-[13px] font-medium text-[#344054] dark:text-[#CBD2DC]">
            No item selected
          </p>
          <p className="mt-1 max-w-[200px] text-[12px] text-[#667085] dark:text-[#8690A2]">
            Select any photo, video, audio file, or folder to inspect metadata and transfer it to your Mac.
          </p>
        </div>
      </aside>
    );
  }

  const imgSrc = item.objectUrl || item.thumbnailUrl;

  const startRename = () => {
    setDraftName(item.name);
    setEditing(true);
  };

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== item.name) {
      onRename(item.id, trimmed);
    }
    setEditing(false);
  };

  const metadataRows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: 'Kind', value: getCategoryLabel(item.category) },
    {
      label: item.category === 'folder' ? 'Contents' : 'Size',
      value: item.category === 'folder' ? `${folderChildCount} items` : formatBytes(item.sizeBytes),
      mono: true,
    },
    { label: 'Modified', value: formatShortDate(item.modifiedAt), mono: true },
    { label: 'Path', value: item.path, mono: true },
  ];

  if (item.exif?.resolution) {
    metadataRows.push({ label: 'Resolution', value: item.exif.resolution, mono: true });
  }
  if (item.exif?.camera) {
    metadataRows.push({ label: 'Camera', value: item.exif.camera });
  }
  if (item.exif?.aperture || item.exif?.iso) {
    metadataRows.push({
      label: 'Exposure',
      value: [item.exif.aperture, item.exif.iso].filter(Boolean).join(' · '),
      mono: true,
    });
  }
  if (item.exif?.duration) {
    metadataRows.push({ label: 'Duration', value: item.exif.duration, mono: true });
  }
  if (item.exif?.bitrate) {
    metadataRows.push({ label: 'Bitrate', value: item.exif.bitrate, mono: true });
  }
  if (item.exif?.codec) {
    metadataRows.push({ label: 'Codec', value: item.exif.codec });
  }
  if (item.exif?.sampleRate) {
    metadataRows.push({ label: 'Sample Rate', value: item.exif.sampleRate, mono: true });
  }
  if (item.exif?.pages) {
    metadataRows.push({ label: 'Pages', value: `${item.exif.pages}`, mono: true });
  }

  return (
    <aside
      aria-label="Quick Look inspector"
      className="hidden md:flex h-full w-[304px] shrink-0 flex-col border-l border-[#E4E7EC] bg-[#FAFBFD] dark:border-[#242832] dark:bg-[#15181E]"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#E4E7EC] px-4 dark:border-[#242832]">
        <span className="text-[12px] font-semibold text-[#5B6372] dark:text-[#8E98AA]">Quick Look</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#667085] hover:bg-[#EBEEF3] dark:text-[#8E98AA] dark:hover:bg-[#232732]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Preview surface */}
        <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-[#EBEEF3] dark:border-[#262B35] dark:bg-[#1D2129]">
          {(item.category === 'image' || item.category === 'video') && imgSrc ? (
            <img
              src={imgSrc}
              alt={item.name}
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2">
              {item.category === 'folder' && <Folder className="h-14 w-14 text-[#2E7CF6] fill-[#2E7CF6]/18 dark:text-[#60A5FA]" strokeWidth={1.4} />}
              {item.category === 'image' && <ImageIcon className="h-12 w-12 text-[#0A66E0] dark:text-[#60A5FA]" strokeWidth={1.4} />}
              {item.category === 'video' && <Film className="h-12 w-12 text-[#0891B2] dark:text-[#22D3EE]" strokeWidth={1.4} />}
              {item.category === 'audio' && <Music className="h-12 w-12 text-[#16A34A] dark:text-[#4ADE80]" strokeWidth={1.4} />}
              {item.category === 'document' && <FileText className="h-12 w-12 text-[#D97706] dark:text-[#FBBF24]" strokeWidth={1.4} />}
              {item.category === 'archive' && <Archive className="h-12 w-12 text-[#475569] dark:text-[#94A3B8]" strokeWidth={1.4} />}
              {item.category === 'other' && <File className="h-12 w-12 text-[#64748B] dark:text-[#94A3B8]" strokeWidth={1.4} />}
            </div>
          )}
        </div>

        {/* Name & inline rename */}
        <div>
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitRename();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                aria-label="Rename item"
                autoFocus
                className="h-8 flex-1 rounded-md border border-[#0A66E0] bg-white px-2 text-[13px] text-[#14171D] focus:outline-none dark:bg-[#111317] dark:text-[#EEF0F4]"
              />
              <button
                type="submit"
                aria-label="Save name"
                className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0A66E0] text-white"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Cancel rename"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E7EC] text-[#5B6372] dark:border-[#2C323F]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <h2 className="break-words text-[14px] font-semibold leading-snug text-[#14171D] dark:text-[#EEF0F4]">
                {item.name}
              </h2>
              <button
                type="button"
                onClick={startRename}
                aria-label={`Rename ${item.name}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#667085] hover:bg-[#EBEEF3] hover:text-[#14171D] dark:text-[#8E98AA] dark:hover:bg-[#232732]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {item.description && (
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#5B6372] dark:text-[#8E98AA]">
              {item.description}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2">
          {item.category === 'folder' ? (
            <button
              type="button"
              onClick={() => onOpenFolder(item.id)}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#0A66E0] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0854B8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              Open Folder
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onTransfer(item)}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#0A66E0] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0854B8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <Download className="h-4 w-4" />
                Transfer to Mac
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onToggleStar(item.id)}
                  className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white text-[12px] font-medium text-[#344054] hover:bg-[#F5F6F8] dark:border-[#2C323F] dark:bg-[#1B1F27] dark:text-[#CBD2DC] dark:hover:bg-[#232833]"
                >
                  <Star className={`h-3.5 w-3.5 ${item.starred ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`} />
                  {item.starred ? 'Starred' : 'Favorite'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white text-[12px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] dark:border-[#2C323F] dark:bg-[#1B1F27] dark:text-[#F87171] dark:hover:bg-[#2A1B1D]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>

        {/* Metadata list */}
        <div className="border-t border-[#E4E7EC] pt-4 dark:border-[#242832]">
          <div className="mb-2.5 text-[11px] font-semibold tracking-wide text-[#667085] dark:text-[#8690A2]">
            Information
          </div>
          <dl className="space-y-2.5 text-[12px]">
            {metadataRows.map((row) => (
              <div key={row.label} className="grid grid-cols-[78px_1fr] gap-2">
                <dt className="text-[#667085] dark:text-[#8690A2]">{row.label}</dt>
                <dd
                  title={row.value}
                  className={`text-[#14171D] dark:text-[#E5E7EB] ${
                    row.label === 'Path'
                      ? 'truncate font-mono text-[11px] tabular-nums'
                      : row.mono
                        ? 'font-mono text-[11.5px] tabular-nums'
                        : ''
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </aside>
  );
}
