export type WorkspaceView = 'explorer' | 'transfers' | 'device' | 'mac-setup';

export type FileViewMode = 'grid' | 'list';

export type FileCategory = 'folder' | 'image' | 'video' | 'audio' | 'document' | 'archive' | 'other';

export type SortField = 'name' | 'date' | 'size' | 'kind';

export type SortDirection = 'asc' | 'desc';

export type ConnectionMode = 'demo' | 'webusb' | 'disconnected';

export type TransferDirection = 'to-mac' | 'to-android';

export type TransferStatus = 'queued' | 'active' | 'paused' | 'completed' | 'failed';

export type SpeedPreset = 'max' | 'balanced' | 'background';

export interface FileExif {
  camera?: string;
  resolution?: string;
  aperture?: string;
  iso?: string;
  duration?: string;
  bitrate?: string;
  sampleRate?: string;
  codec?: string;
  pages?: number;
}

export interface AndroidFileItem {
  id: string;
  parentId: string;
  name: string;
  path: string;
  category: FileCategory;
  sizeBytes: number;
  modifiedAt: string; // ISO string
  mimeType: string;
  thumbnailUrl?: string;
  objectUrl?: string; // Real Blob/Object URL for uploaded files
  exif?: FileExif;
  starred?: boolean;
  childCount?: number;
  description?: string;
}

export interface UsbInterfaceSummary {
  interfaceNumber: number;
  classCode: number;
  subclassCode: number;
  protocolCode: number;
  protocolLabel: string;
  endpointCount: number;
}

export interface AndroidDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  androidVersion: string;
  serialNumber: string;
  vendorId: string; // Hex e.g. 0x18D1
  productId: string; // Hex e.g. 0x4EE1
  usbVersion: string;
  linkSpeed: string;
  maxBandwidthMBps: number;
  protocol: 'MTP' | 'ADB' | 'PTP' | 'USB Composite';
  batteryPercent: number;
  charging: boolean;
  totalStorageBytes: number;
  usedStorageBytes: number;
  connectionMode: ConnectionMode;
  connectedAt: string;
  interfaces: UsbInterfaceSummary[];
}

export interface TransferTask {
  id: string;
  fileId: string;
  fileName: string;
  sourcePath: string;
  targetPath: string;
  direction: TransferDirection;
  category: FileCategory;
  totalBytes: number;
  transferredBytes: number;
  speedBytesPerSec: number;
  status: TransferStatus;
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
  downloadUrl?: string;
}

export interface StorageBreakdownSegment {
  key: string;
  label: string;
  bytes: number;
  color: string;
  count: number;
}

export interface SidebarShortcut {
  id: string;
  label: string;
  folderId: string;
  icon: 'camera' | 'image' | 'film' | 'music' | 'download' | 'file' | 'folder' | 'star';
}
