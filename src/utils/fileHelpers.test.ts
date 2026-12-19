import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBytes,
  formatSpeed,
  formatEta,
  getFileCategory,
  filterAndSortItems,
  getBreadcrumbs,
  computeStorageBreakdown,
  generateUniqueName,
} from './fileHelpers';
import {
  buildMtpCommandPacket,
  parseMtpContainerHeader,
  detectAndroidUsbInterfaces,
  toHexId,
} from './mtpProtocol';
import { INITIAL_FILES } from '../data/sampleDevice';

test('formatBytes formats byte sizes cleanly across units', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(5.5 * 1024 * 1024), '5.5 MB');
  assert.equal(formatBytes(2 * 1024 * 1024 * 1024), '2 GB');
});

test('formatSpeed and formatEta handle active and finished states', () => {
  assert.equal(formatSpeed(0), '0 MB/s');
  assert.equal(formatSpeed(320 * 1024 * 1024), '320 MB/s');
  assert.equal(formatSpeed(14.6 * 1024 * 1024), '14.6 MB/s');
  assert.equal(formatEta(0, 100), 'Done');
  assert.equal(formatEta(1000, 0), 'Calculating...');
  assert.equal(formatEta(45 * 1024, 1024), '45s left');
  assert.equal(formatEta(125 * 1024, 1024), '2m 5s left');
});

test('getFileCategory classifies common Android extensions and MIME types', () => {
  assert.equal(getFileCategory('PXL_01.dng', ''), 'image');
  assert.equal(getFileCategory('clip.mp4', 'video/mp4'), 'video');
  assert.equal(getFileCategory('track.flac', ''), 'audio');
  assert.equal(getFileCategory('notes.md', ''), 'document');
  assert.equal(getFileCategory('pack.zip', ''), 'archive');
  assert.equal(getFileCategory('data.mbtiles', ''), 'other');
});

test('filterAndSortItems keeps folders first and filters by query and category', () => {
  const rootItems = filterAndSortItems(INITIAL_FILES, {
    folderId: 'folder-root',
    searchQuery: '',
    categoryFilter: 'all',
    sortField: 'name',
    sortDirection: 'asc',
  });
  assert.ok(rootItems.length >= 6);
  assert.ok(rootItems.every((item) => item.category === 'folder'));

  const kyotoMatches = filterAndSortItems(INITIAL_FILES, {
    folderId: 'folder-root',
    searchQuery: 'Kyoto',
    categoryFilter: 'image',
    sortField: 'name',
    sortDirection: 'asc',
  });
  assert.equal(kyotoMatches.length, 1);
  assert.equal(kyotoMatches[0].name, 'PXL_20261218_Kyoto_Alley.jpg');

  const cameraBySize = filterAndSortItems(INITIAL_FILES, {
    folderId: 'folder-camera',
    searchQuery: '',
    categoryFilter: 'all',
    sortField: 'size',
    sortDirection: 'desc',
  });
  assert.equal(cameraBySize[0].category, 'video');
});

test('getBreadcrumbs returns ordered path chain from root to folder', () => {
  const crumbs = getBreadcrumbs(INITIAL_FILES, 'folder-camera');
  assert.deepEqual(
    crumbs.map((c) => c.name),
    ['Internal shared storage', 'DCIM', 'Camera'],
  );
});

test('computeStorageBreakdown computes media buckets plus system overhead', () => {
  const totalUsed = 100 * 1024 * 1024 * 1024;
  const segments = computeStorageBreakdown(INITIAL_FILES, totalUsed);
  const sum = segments.reduce((acc, s) => acc + s.bytes, 0);
  assert.equal(sum, totalUsed);
  assert.ok(segments.some((s) => s.key === 'image'));
  assert.ok(segments.some((s) => s.key === 'system'));
});

test('generateUniqueName avoids collisions', () => {
  assert.equal(generateUniqueName(['photo.jpg'], 'photo.jpg'), 'photo (2).jpg');
  assert.equal(generateUniqueName(['photo.jpg', 'photo (2).jpg'], 'photo.jpg'), 'photo (3).jpg');
  assert.equal(generateUniqueName(['other.jpg'], 'photo.jpg'), 'photo.jpg');
});

test('MTP command packet builder and parser round-trip little-endian headers', () => {
  const pkt = buildMtpCommandPacket(0x1002, 42, [1]);
  assert.equal(pkt.byteLength, 16);
  const header = parseMtpContainerHeader(new DataView(pkt.buffer));
  assert.ok(header);
  assert.equal(header.length, 16);
  assert.equal(header.type, 1);
  assert.equal(header.code, 0x1002);
  assert.equal(header.transactionId, 42);
});

test('detectAndroidUsbInterfaces identifies MTP and ADB protocols and hex IDs', () => {
  assert.equal(toHexId(0x18d1), '0x18D1');
  const mtpOnly = detectAndroidUsbInterfaces([
    { interfaceNumber: 0, classCode: 6, subclassCode: 1, protocolCode: 1, endpointCount: 3 },
  ]);
  assert.equal(mtpOnly.protocol, 'MTP');

  const withAdb = detectAndroidUsbInterfaces([
    { interfaceNumber: 0, classCode: 6, subclassCode: 1, protocolCode: 1, endpointCount: 3 },
    { interfaceNumber: 1, classCode: 255, subclassCode: 66, protocolCode: 1, endpointCount: 2 },
  ]);
  assert.equal(withAdb.protocol, 'ADB');
});
