import { BatteryCharging, CheckCircle2, RefreshCw, Smartphone, Usb, AlertCircle } from 'lucide-react';
import type { AndroidDeviceInfo, AndroidFileItem } from '../types/droid';
import { computeStorageBreakdown, formatBytes } from '../utils/fileHelpers';
import { isWebUsbSupported } from '../utils/mtpProtocol';

interface DeviceInspectorViewProps {
  device: AndroidDeviceInfo | null;
  files: AndroidFileItem[];
  isConnecting: boolean;
  usbNotice: string | null;
  onConnectUsb: () => void;
  onSwitchToDemo: () => void;
  onOpenMacSetup: () => void;
}

export function DeviceInspectorView({
  device,
  files,
  isConnecting,
  usbNotice,
  onConnectUsb,
  onSwitchToDemo,
  onOpenMacSetup,
}: DeviceInspectorViewProps) {
  const webUsbAvailable = isWebUsbSupported();
  const breakdown =
    device && device.totalStorageBytes > 0
      ? computeStorageBreakdown(files, device.usedStorageBytes)
      : [];

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6 p-5 sm:p-7">
      {/* Device Hero */}
      <section className="flex flex-col gap-5 rounded-xl border border-[#E4E7EC] bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#242832] dark:bg-[#161920]">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#0A66E0] dark:bg-[#1C273A] dark:text-[#60A5FA]">
            <Smartphone className="h-7 w-7" strokeWidth={1.6} />
          </div>
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight text-[#14171D] dark:text-[#EEF0F4]">
              {device ? device.name : 'No USB-C Device Selected'}
            </h2>
            {device && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[#5B6372] dark:text-[#8E98AA]">
                <span>{device.manufacturer}</span>
                <span aria-hidden="true">·</span>
                <span>{device.androidVersion}</span>
                <span aria-hidden="true">·</span>
                <span>{device.linkSpeed}</span>
              </div>
            )}
            <div className="mt-2 flex items-center gap-2 text-[12px] font-medium">
              {device?.connectionMode === 'webusb' ? (
                <span className="flex items-center gap-1.5 text-[#16A34A] dark:text-[#4ADE80]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Live WebUSB connection
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-[#D97706] dark:text-[#FBBF24]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Sample demo device loaded (no physical phone required to preview)
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {device?.connectionMode === 'webusb' && (
            <button
              type="button"
              onClick={onSwitchToDemo}
              className="flex h-9 items-center gap-2 rounded-lg border border-[#E4E7EC] bg-white px-3.5 text-[13px] font-medium text-[#344054] hover:bg-[#F5F6F8] dark:border-[#2C323F] dark:bg-[#1E222A] dark:text-[#CBD2DC]"
            >
              Load Sample Device
            </button>
          )}
          <button
            type="button"
            onClick={onConnectUsb}
            disabled={isConnecting}
            className="flex h-9 items-center gap-2 rounded-lg bg-[#0A66E0] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0854B8] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            {isConnecting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Usb className="h-4 w-4" />}
            {isConnecting ? 'Scanning...' : 'Connect USB-C Device'}
          </button>
        </div>
      </section>

      {usbNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE6F5] bg-[#F5F9FF] px-4 py-3 text-[13px] text-[#1D3B6B] dark:border-[#293B59] dark:bg-[#172133] dark:text-[#BFDBFE]"
        >
          <span>{usbNotice}</span>
          <button
            type="button"
            onClick={onOpenMacSetup}
            className="text-[12px] font-semibold text-[#0A66E0] hover:underline dark:text-[#93C5FD] whitespace-nowrap"
          >
            Open Mac App Setup →
          </button>
        </div>
      )}

      {/* Storage breakdown */}
      {device && device.totalStorageBytes > 0 && (
        <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242832] dark:bg-[#161920]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
              Internal Storage Breakdown
            </h3>
            <span className="font-mono text-[12.5px] text-[#5B6372] dark:text-[#8E98AA] tabular-nums">
              {formatBytes(device.usedStorageBytes)} of {formatBytes(device.totalStorageBytes)} used
            </span>
          </div>

          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#ECEEF2] dark:bg-[#252A34]">
            {breakdown.map((seg) => (
              <div
                key={seg.key}
                style={{
                  width: `${Math.max(1, (seg.bytes / device.totalStorageBytes) * 100)}%`,
                  backgroundColor: seg.color,
                }}
                title={`${seg.label}: ${formatBytes(seg.bytes)}`}
              />
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {breakdown.map((seg) => (
              <div key={seg.key} className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 text-[12px] text-[#5B6372] dark:text-[#8E98AA]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{seg.label}</span>
                </div>
                <span className="pl-4 font-mono text-[12.5px] font-medium text-[#14171D] dark:text-[#EEF0F4] tabular-nums">
                  {formatBytes(seg.bytes)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Hardware & USB Descriptors */}
      {device && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242832] dark:bg-[#161920]">
            <h3 className="text-[14px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
              USB-C Link Details
            </h3>
            <dl className="mt-4 divide-y divide-[#F0F2F5] text-[13px] dark:divide-[#20242E]">
              {[
                { label: 'Model', value: device.model },
                { label: 'Vendor ID', value: device.vendorId, mono: true },
                { label: 'Product ID', value: device.productId, mono: true },
                { label: 'Serial Number', value: device.serialNumber, mono: true },
                { label: 'USB Standard', value: device.usbVersion, mono: true },
                { label: 'Active Protocol', value: device.protocol },
                {
                  label: 'Power',
                  value:
                    device.batteryPercent > 0
                      ? `${device.batteryPercent}% ${device.charging ? '(Charging via USB-C)' : ''}`
                      : 'USB-C Bus Powered',
                },
                {
                  label: 'Browser WebUSB',
                  value: webUsbAvailable ? 'Supported in this browser' : 'Unavailable (use Chrome / Mac script)',
                },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#5B6372] dark:text-[#8E98AA]">{row.label}</dt>
                  <dd
                    className={`flex items-center gap-1.5 text-right text-[#14171D] dark:text-[#EEF0F4] ${
                      row.mono ? 'font-mono text-[12px] tabular-nums' : ''
                    }`}
                  >
                    {row.label === 'Power' && device.charging && (
                      <BatteryCharging className="h-3.5 w-3.5 text-[#16A34A]" />
                    )}
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242832] dark:bg-[#161920]">
            <h3 className="text-[14px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
              Detected USB Interfaces
            </h3>
            <p className="mt-1 text-[12px] text-[#5B6372] dark:text-[#8E98AA]">
              macOS allows only one app to claim the MTP interface at a time. Quit Android File Transfer or Photos before connecting live.
            </p>
            <div className="mt-4 divide-y divide-[#F0F2F5] dark:divide-[#20242E]">
              {device.interfaces.length > 0 ? (
                device.interfaces.map((iface) => (
                  <div key={iface.interfaceNumber} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-[#14171D] dark:text-[#EEF0F4]">
                        {iface.protocolLabel}
                      </span>
                      <span className="font-mono text-[11.5px] text-[#5B6372] dark:text-[#8E98AA] tabular-nums">
                        Interface #{iface.interfaceNumber}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11.5px] text-[#667085] dark:text-[#8690A2] tabular-nums">
                      Class {iface.classCode} / Subclass {iface.subclassCode} / Protocol {iface.protocolCode} ·{' '}
                      {iface.endpointCount} endpoints
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-4 text-[13px] text-[#667085] dark:text-[#8690A2]">
                  No interfaces exposed. Make sure your Android USB mode is set to File Transfer (MTP).
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
