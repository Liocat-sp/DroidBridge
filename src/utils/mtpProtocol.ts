import type { AndroidDeviceInfo, UsbInterfaceSummary } from '../types/droid';

/**
 * Common Android OEM USB Vendor IDs used by WebUSB requestDevice filters.
 */
export const ANDROID_USB_VENDOR_IDS = [
  0x18d1, // Google (Pixel, Nexus, Android ADB/MTP)
  0x04e8, // Samsung
  0x2a70, // OnePlus
  0x2717, // Xiaomi / Poco / Redmi
  0x054c, // Sony Xperia
  0x22b8, // Motorola
  0x1004, // LG
  0x12d1, // Huawei / Honor
  0x22d9, // Oppo / Realme
  0x2d95, // Vivo
  0x0b05, // Asus ROG / Zenfone
  0x05c6, // Qualcomm / Nothing
  0x0bb4, // HTC
  0x19d2, // ZTE
  0x17ef, // Lenovo
];

export const ANDROID_USB_FILTERS: Array<{ vendorId?: number; classCode?: number; subclassCode?: number }> = [
  ...ANDROID_USB_VENDOR_IDS.map((vendorId) => ({ vendorId })),
  { classCode: 6, subclassCode: 1 }, // PTP / MTP Still Image Capture
  { classCode: 255, subclassCode: 66 }, // Android Debug Bridge (ADB)
];

// Minimal TypeScript surface for WebUSB without relying on external @types/w3c-web-usb
interface WebUsbEndpoint {
  endpointNumber: number;
  direction: 'in' | 'out';
  type: 'bulk' | 'interrupt' | 'isochronous';
}

interface WebUsbAlternate {
  interfaceClass: number;
  interfaceSubclass: number;
  interfaceProtocol: number;
  endpoints: WebUsbEndpoint[];
}

interface WebUsbInterface {
  interfaceNumber: number;
  alternate: WebUsbAlternate;
  alternates: WebUsbAlternate[];
}

interface WebUsbConfiguration {
  configurationValue: number;
  interfaces: WebUsbInterface[];
}

interface WebUsbDevice {
  vendorId: number;
  productId: number;
  deviceClass: number;
  deviceSubclass: number;
  deviceProtocol: number;
  usbVersionMajor: number;
  usbVersionMinor: number;
  manufacturerName?: string;
  productName?: string;
  serialNumber?: string;
  configuration: WebUsbConfiguration | null;
  configurations: WebUsbConfiguration[];
  open(): Promise<void>;
  close(): Promise<void>;
  selectConfiguration(configurationValue: number): Promise<void>;
  claimInterface(interfaceNumber: number): Promise<void>;
  transferOut(endpointNumber: number, data: BufferSource): Promise<{ status: string }>;
  transferIn(endpointNumber: number, length: number): Promise<{ data?: DataView; status: string }>;
}

interface NavigatorWithUsb extends Navigator {
  usb?: {
    requestDevice(options: { filters: typeof ANDROID_USB_FILTERS }): Promise<WebUsbDevice>;
    getDevices(): Promise<WebUsbDevice[]>;
  };
}

export function isWebUsbSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as NavigatorWithUsb).usb);
}

export function toHexId(value: number): string {
  return `0x${value.toString(16).toUpperCase().padStart(4, '0')}`;
}

export function getManufacturerFromVendorId(vendorId: number): string {
  const map: Record<number, string> = {
    0x18d1: 'Google',
    0x04e8: 'Samsung',
    0x2a70: 'OnePlus',
    0x2717: 'Xiaomi',
    0x054c: 'Sony',
    0x22b8: 'Motorola',
    0x1004: 'LG',
    0x12d1: 'Huawei',
    0x22d9: 'OPPO',
    0x2d95: 'Vivo',
    0x0b05: 'ASUS',
    0x05c6: 'Nothing / Qualcomm',
    0x0bb4: 'HTC',
  };
  return map[vendorId] ?? `USB Vendor ${toHexId(vendorId)}`;
}

export function classifyUsbInterface(
  classCode: number,
  subclassCode: number,
  protocolCode: number,
): string {
  if (classCode === 6 && subclassCode === 1 && protocolCode === 1) {
    return 'MTP / PTP Media Transfer';
  }
  if (classCode === 255 && subclassCode === 66 && protocolCode === 1) {
    return 'ADB (Android Debug Bridge)';
  }
  if (classCode === 255 && subclassCode === 255 && protocolCode === 0) {
    return 'Vendor MTP Interface';
  }
  if (classCode === 255 && subclassCode === 66 && protocolCode === 3) {
    return 'Android Fastboot';
  }
  if (classCode === 8) {
    return 'USB Mass Storage';
  }
  if (classCode === 2 || classCode === 10) {
    return 'USB CDC / Tethering';
  }
  if (classCode === 3) {
    return 'HID Accessory';
  }
  return `USB Class ${classCode}/${subclassCode}/${protocolCode}`;
}

export function detectAndroidUsbInterfaces(
  rawInterfaces: Array<{
    interfaceNumber: number;
    classCode: number;
    subclassCode: number;
    protocolCode: number;
    endpointCount: number;
  }>,
): {
  protocol: AndroidDeviceInfo['protocol'];
  summaries: UsbInterfaceSummary[];
} {
  const summaries: UsbInterfaceSummary[] = rawInterfaces.map((iface) => ({
    ...iface,
    protocolLabel: classifyUsbInterface(iface.classCode, iface.subclassCode, iface.protocolCode),
  }));

  const hasAdb = summaries.some((s) => s.classCode === 255 && s.subclassCode === 66 && s.protocolCode === 1);
  const hasMtp = summaries.some(
    (s) =>
      (s.classCode === 6 && s.subclassCode === 1) ||
      (s.classCode === 255 && s.subclassCode === 255),
  );

  if (hasAdb) return { protocol: 'ADB', summaries };
  if (hasMtp) return { protocol: 'MTP', summaries };
  return { protocol: 'USB Composite', summaries };
}

/**
 * Builds a minimal PTP/MTP Command Container packet (12 bytes header + optional uint32 params).
 * Opcodes: OpenSession = 0x1002, GetDeviceInfo = 0x1001, GetStorageIDs = 0x1004.
 */
export function buildMtpCommandPacket(opcode: number, transactionId: number, params: number[] = []): Uint8Array {
  const length = 12 + params.length * 4;
  const buffer = new ArrayBuffer(length);
  const view = new DataView(buffer);
  view.setUint32(0, length, true); // Container length (little endian)
  view.setUint16(4, 1, true); // Container type: 1 = Command Block
  view.setUint16(6, opcode, true);
  view.setUint32(8, transactionId, true);
  params.forEach((param, idx) => {
    view.setUint32(12 + idx * 4, param, true);
  });
  return new Uint8Array(buffer);
}

export function parseMtpContainerHeader(view: DataView): {
  length: number;
  type: number;
  code: number;
  transactionId: number;
} | null {
  if (view.byteLength < 12) return null;
  return {
    length: view.getUint32(0, true),
    type: view.getUint16(4, true),
    code: view.getUint16(6, true),
    transactionId: view.getUint32(8, true),
  };
}

export interface WebUsbConnectResult {
  status: 'connected' | 'unsupported' | 'cancelled' | 'error';
  device?: AndroidDeviceInfo;
  notice?: string;
}

/**
 * Requests user permission to inspect a real USB-C Android device via WebUSB.
 * Safely reports browser limitations or macOS exclusive-lock notices.
 */
export async function connectRealWebUsbDevice(): Promise<WebUsbConnectResult> {
  if (!isWebUsbSupported()) {
    return {
      status: 'unsupported',
      notice:
        'WebUSB is not available in this browser. Open DroidBridge in Chrome, Edge, Arc, or Brave on macOS — or use the Mac Companion Bridge script.',
    };
  }

  try {
    const usb = (navigator as NavigatorWithUsb).usb!;
    const raw = await usb.requestDevice({ filters: ANDROID_USB_FILTERS });

    let claimedNotice: string | undefined;
    try {
      await raw.open();
      if (!raw.configuration && raw.configurations.length > 0) {
        await raw.selectConfiguration(raw.configurations[0].configurationValue);
      }
    } catch {
      claimedNotice =
        'Device detected over USB-C, but macOS is holding exclusive access (close Android File Transfer, Photos, or Image Capture and reconnect).';
    }

    const activeConfig = raw.configuration ?? raw.configurations[0];
    const rawIfaces = (activeConfig?.interfaces ?? []).map((iface) => {
      const alt = iface.alternate ?? iface.alternates[0];
      return {
        interfaceNumber: iface.interfaceNumber,
        classCode: alt?.interfaceClass ?? 0,
        subclassCode: alt?.interfaceSubclass ?? 0,
        protocolCode: alt?.interfaceProtocol ?? 0,
        endpointCount: alt?.endpoints?.length ?? 0,
      };
    });

    const { protocol, summaries } = detectAndroidUsbInterfaces(rawIfaces);
    const usbMajor = raw.usbVersionMajor || 2;
    const usbMinor = raw.usbVersionMinor || 0;
    const isUsb3 = usbMajor >= 3;

    const manufacturer = raw.manufacturerName?.trim() || getManufacturerFromVendorId(raw.vendorId);
    const product = raw.productName?.trim() || 'Android USB-C Device';

    const deviceInfo: AndroidDeviceInfo = {
      id: `usb-${toHexId(raw.vendorId)}-${toHexId(raw.productId)}-${raw.serialNumber || 'local'}`,
      name: product,
      manufacturer,
      model: product,
      androidVersion: 'Detected via WebUSB',
      serialNumber: raw.serialNumber || 'Hidden by USB permissions',
      vendorId: toHexId(raw.vendorId),
      productId: toHexId(raw.productId),
      usbVersion: `USB ${usbMajor}.${usbMinor}`,
      linkSpeed: isUsb3 ? 'SuperSpeed (5–10 Gbps)' : 'High-Speed (480 Mbps)',
      maxBandwidthMBps: isUsb3 ? 420 : 42,
      protocol,
      batteryPercent: 0,
      charging: true,
      totalStorageBytes: 0,
      usedStorageBytes: 0,
      connectionMode: 'webusb',
      connectedAt: new Date().toISOString(),
      interfaces: summaries,
    };

    try {
      await raw.close();
    } catch {
      // Ignore close error if device was already busy
    }

    return {
      status: 'connected',
      device: deviceInfo,
      notice:
        claimedNotice ??
        `Connected to ${manufacturer} ${product} via WebUSB (${protocol}). To stream full-speed folder pulls on macOS, download the Mac Companion script in Mac App Setup.`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.toLowerCase().includes('no device selected') || message.toLowerCase().includes('cancelled')) {
      return {
        status: 'cancelled',
        notice: 'No USB-C device was selected.',
      };
    }
    return {
      status: 'error',
      notice: `USB-C scan failed: ${message}`,
    };
  }
}
