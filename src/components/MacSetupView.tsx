import { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { buildMacLauncherScript, buildMacSyncScript } from '../utils/fileHelpers';

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/x-shellscript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function MacSetupView() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCommand = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const steps = [
    {
      id: 'brew',
      title: '1. Install Android Platform Tools on macOS',
      detail:
        'ADB bypasses flaky macOS MTP locks and delivers steady 250–400 MB/s transfers over a USB 3.2 cable.',
      command: 'brew install android-platform-tools',
    },
    {
      id: 'check',
      title: '2. Verify your USB-C connected Android phone',
      detail:
        'Enable Developer options and USB debugging on your phone, plug in via USB-C, and tap Allow on the prompt.',
      command: 'adb devices -l',
    },
    {
      id: 'chmod',
      title: '3. Make the downloaded launcher executable',
      detail: 'Run once after downloading DroidBridge-Launch.command so you can double-click it like a Mac app.',
      command: 'chmod +x ~/Downloads/DroidBridge-Launch.command',
    },
    {
      id: 'pull',
      title: '4. Fast pull all camera photos & 4K videos',
      detail: 'Preserves original timestamps and EXIF metadata without recompressing.',
      command: 'adb pull -a /sdcard/DCIM/Camera/. ~/Pictures/AndroidCamera/',
    },
    {
      id: 'dmg',
      title: '5. Build a standalone macOS .dmg installer (optional)',
      detail:
        'After exporting the repo to your Mac (or let GitHub Actions build it automatically on macos-latest), package DroidBridge into a drag-to-Applications .dmg:',
      command: 'npm install && npm run build:dmg',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 p-5 sm:p-7">
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242832] dark:bg-[#161920]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-[#0A66E0] dark:text-[#60A5FA]">
              <Terminal className="h-5 w-5" />
              <span className="text-[12.5px] font-semibold">Native macOS Companion</span>
            </div>
            <h2 className="mt-2 text-[22px] font-semibold tracking-tight text-[#14171D] dark:text-[#EEF0F4]">
              High-speed USB-C transfers straight to Finder
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#5B6372] dark:text-[#98A2B3]">
              Browser tabs can inspect connected Android devices via WebUSB, while macOS native ADB unlocks raw USB 3.2 speeds, zero 4 GB file limits, and one-click Finder sync. Download the companion scripts below to run locally on your Mac.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => downloadTextFile('DroidBridge-Launch.command', buildMacLauncherScript())}
            className="flex h-10 items-center gap-2 rounded-lg bg-[#0A66E0] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0854B8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Download DroidBridge-Launch.command
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile('adb-sync-media.sh', buildMacSyncScript())}
            className="flex h-10 items-center gap-2 rounded-lg border border-[#D4D9E2] bg-white px-4 text-[13px] font-medium text-[#1F242D] transition-colors hover:bg-[#F5F6F8] dark:border-[#303642] dark:bg-[#1E222A] dark:text-[#E5E7EB] dark:hover:bg-[#252A34] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Download adb-sync-media.sh
          </button>
        </div>
      </section>

      <section className="divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white dark:divide-[#242832] dark:border-[#242832] dark:bg-[#161920]">
        {steps.map((step) => (
          <div key={step.id} className="p-5">
            <h3 className="text-[14px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">{step.title}</h3>
            <p className="mt-1 text-[13px] text-[#5B6372] dark:text-[#8E98AA]">{step.detail}</p>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#E4E7EC] bg-[#F8F9FB] px-3.5 py-2.5 dark:border-[#272C38] dark:bg-[#111318]">
              <code className="overflow-x-auto font-mono text-[12.5px] text-[#14171D] dark:text-[#E2E8F0] whitespace-nowrap">
                {step.command}
              </code>
              <button
                type="button"
                onClick={() => copyCommand(step.id, step.command)}
                aria-label={`Copy command: ${step.command}`}
                className="flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium text-[#475467] hover:bg-[#E7E9EE] hover:text-[#14171D] dark:text-[#98A2B3] dark:hover:bg-[#232732] dark:hover:text-[#EEF0F4]"
              >
                {copiedId === step.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFD] p-5 text-[13px] text-[#475467] dark:border-[#242832] dark:bg-[#14171D] dark:text-[#98A2B3]">
        <h3 className="text-[13.5px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
          Troubleshooting macOS USB-C Detection
        </h3>
        <ul className="mt-2.5 space-y-1.5 list-disc pl-5">
          <li>Many bundled phone cords are charging-only. Use a USB 3.1/3.2 or Thunderbolt data cable for full speed.</li>
          <li>On the Android phone, pull down the notification shade and set USB preferences to File Transfer.</li>
          <li>Quit Google Android File Transfer, Apple Photos, and Image Capture so they do not lock the USB interface.</li>
        </ul>
      </section>
    </div>
  );
}
