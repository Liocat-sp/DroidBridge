import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { SpeedPreset, TransferDirection, TransferTask } from '../types/droid';
import { formatBytes, formatEta, formatSpeed } from '../utils/fileHelpers';

interface TransferQueueViewProps {
  transfers: TransferTask[];
  speedPreset: SpeedPreset;
  throughputHistory: number[];
  maxBandwidthMBps: number;
  onSpeedPresetChange: (preset: SpeedPreset) => void;
  onPauseTask: (id: string) => void;
  onResumeTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
  onRetryTask: (id: string) => void;
  onClearCompleted: () => void;
  onSaveToDisk: (task: TransferTask) => void;
}

export function TransferQueueView({
  transfers,
  speedPreset,
  throughputHistory,
  maxBandwidthMBps,
  onSpeedPresetChange,
  onPauseTask,
  onResumeTask,
  onRemoveTask,
  onRetryTask,
  onClearCompleted,
  onSaveToDisk,
}: TransferQueueViewProps) {
  const [directionFilter, setDirectionFilter] = useState<'all' | TransferDirection>('all');

  const visibleTransfers = transfers.filter((task) =>
    directionFilter === 'all' ? true : task.direction === directionFilter,
  );

  const activeTasks = transfers.filter((t) => t.status === 'active' || t.status === 'queued');
  const completedTasks = transfers.filter((t) => t.status === 'completed');
  const currentSpeedBytes = activeTasks
    .filter((t) => t.status === 'active')
    .reduce((sum, t) => sum + t.speedBytesPerSec, 0);
  const totalTransferredBytes = completedTasks.reduce((sum, t) => sum + t.totalBytes, 0);

  // Build inline SVG throughput area graph
  const graphWidth = 640;
  const graphHeight = 120;
  const maxMB = Math.max(maxBandwidthMBps, ...throughputHistory, 100);
  const points = throughputHistory.length >= 2 ? throughputHistory : [0, 0];
  const stepX = graphWidth / Math.max(1, points.length - 1);
  const linePath = points
    .map((val, idx) => {
      const x = idx * stepX;
      const y = graphHeight - (Math.min(val, maxMB) / maxMB) * (graphHeight - 12) - 4;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPath = `${linePath} L ${graphWidth} ${graphHeight} L 0 ${graphHeight} Z`;

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 p-5 sm:p-7">
      {/* Top summary row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 dark:border-[#242832] dark:bg-[#161920]">
          <div className="text-[12px] text-[#5B6372] dark:text-[#8E98AA]">Current Throughput</div>
          <div className="mt-1 font-mono text-[24px] font-semibold tracking-tight text-[#14171D] dark:text-[#EEF0F4] tabular-nums">
            {formatSpeed(currentSpeedBytes)}
          </div>
          <div className="mt-0.5 text-[12px] text-[#667085] dark:text-[#8690A2]">
            {activeTasks.length > 0 ? `${activeTasks.length} active in queue` : 'Idle — ready for transfer'}
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 dark:border-[#242832] dark:bg-[#161920]">
          <div className="text-[12px] text-[#5B6372] dark:text-[#8E98AA]">Completed Volume</div>
          <div className="mt-1 font-mono text-[24px] font-semibold tracking-tight text-[#14171D] dark:text-[#EEF0F4] tabular-nums">
            {formatBytes(totalTransferredBytes)}
          </div>
          <div className="mt-0.5 text-[12px] text-[#667085] dark:text-[#8690A2]">
            {completedTasks.length} {completedTasks.length === 1 ? 'file' : 'files'} finished
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 dark:border-[#242832] dark:bg-[#161920]">
          <div className="text-[12px] text-[#5B6372] dark:text-[#8E98AA]">Transfer Speed Mode</div>
          <div className="mt-2 flex items-center gap-1 rounded-lg bg-[#F5F6F8] p-1 dark:bg-[#1E222B]">
            {(
              [
                { id: 'max', label: 'Max' },
                { id: 'balanced', label: 'Balanced' },
                { id: 'background', label: 'Quiet' },
              ] as Array<{ id: SpeedPreset; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSpeedPresetChange(opt.id)}
                className={`flex-1 rounded-md py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                  speedPreset === opt.id
                    ? 'bg-white text-[#14171D] shadow-sm dark:bg-[#2C3341] dark:text-[#EEF0F4]'
                    : 'text-[#5B6372] hover:text-[#14171D] dark:text-[#8E98AA] dark:hover:text-[#EEF0F4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Throughput Chart */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 dark:border-[#242832] dark:bg-[#161920]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold text-[#14171D] dark:text-[#EEF0F4]">
              USB-C Transfer Rate
            </h2>
            <p className="text-[12px] text-[#5B6372] dark:text-[#8E98AA]">
              Simulated preview throughput up to {maxBandwidthMBps} MB/s. Use Mac App Setup for real ADB transfers.
            </p>
          </div>
          <span className="font-mono text-[12px] text-[#5B6372] dark:text-[#8E98AA] tabular-nums">
            Peak scale: {Math.round(maxMB)} MB/s
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#F0F2F5] bg-[#FAFBFD] p-2 dark:border-[#20242E] dark:bg-[#111419]">
          <svg
            viewBox={`0 0 ${graphWidth} ${graphHeight}`}
            className="h-[120px] w-full"
            role="img"
            aria-label="Live transfer speed chart in megabytes per second"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0A66E0" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0A66E0" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1="0" y1="30" x2={graphWidth} y2="30" stroke="currentColor" strokeOpacity="0.08" />
            <line x1="0" y1="60" x2={graphWidth} y2="60" stroke="currentColor" strokeOpacity="0.08" />
            <line x1="0" y1="90" x2={graphWidth} y2="90" stroke="currentColor" strokeOpacity="0.08" />
            <path d={areaPath} fill="url(#speedFill)" />
            <path d={linePath} fill="none" stroke="#0A66E0" strokeWidth="2.2" strokeLinejoin="round" />
          </svg>
        </div>
      </section>

      {/* Queue list */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white dark:border-[#242832] dark:bg-[#161920]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] px-4 py-3 dark:border-[#242832]">
          <div className="flex items-center gap-1 rounded-lg bg-[#F5F6F8] p-0.5 dark:bg-[#1E222B]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'to-mac', label: 'To Mac' },
                { id: 'to-android', label: 'To Android' },
              ] as Array<{ id: 'all' | TransferDirection; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirectionFilter(tab.id)}
                className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                  directionFilter === tab.id
                    ? 'bg-white text-[#14171D] shadow-sm dark:bg-[#2C3341] dark:text-[#EEF0F4]'
                    : 'text-[#5B6372] hover:text-[#14171D] dark:text-[#8E98AA] dark:hover:text-[#EEF0F4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {completedTasks.length > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#5B6372] hover:bg-[#F2F4F7] hover:text-[#14171D] dark:text-[#8E98AA] dark:hover:bg-[#222630] dark:hover:text-[#EEF0F4]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Completed
            </button>
          )}
        </div>

        {visibleTransfers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
            <ArrowDownLeft className="h-8 w-8 text-[#CBD2DC] dark:text-[#3A4150]" />
            <p className="mt-3 text-[13.5px] font-medium text-[#344054] dark:text-[#CBD2DC]">
              No transfers in this view
            </p>
            <p className="mt-1 text-[12px] text-[#667085] dark:text-[#8690A2]">
              Select files in the Explorer and choose Transfer to Mac, or upload files from your computer.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#F0F2F5] dark:divide-[#1E222B]">
            {visibleTransfers.map((task) => {
              const pct =
                task.totalBytes > 0
                  ? Math.min(100, Math.round((task.transferredBytes / task.totalBytes) * 100))
                  : 100;
              const remaining = Math.max(0, task.totalBytes - task.transferredBytes);

              return (
                <li key={task.id} className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5F6F8] text-[#0A66E0] dark:bg-[#1F242E] dark:text-[#60A5FA]">
                    {task.direction === 'to-mac' ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-medium text-[#14171D] dark:text-[#EEF0F4]">
                        {task.fileName}
                      </span>
                      <span className="font-mono text-[11.5px] text-[#5B6372] dark:text-[#8E98AA] tabular-nums">
                        {formatBytes(task.transferredBytes)} / {formatBytes(task.totalBytes)}
                      </span>
                    </div>

                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF2] dark:bg-[#252A34]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          task.status === 'completed'
                            ? 'bg-[#16A34A]'
                            : task.status === 'paused'
                              ? 'bg-[#D97706]'
                              : task.status === 'failed'
                                ? 'bg-[#DC2626]'
                                : 'bg-[#0A66E0] dark:bg-[#3B82F6]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[#667085] dark:text-[#8690A2]">
                      <span>{task.direction === 'to-mac' ? 'Android → Mac' : 'Mac → Android'}</span>
                      <span aria-hidden="true">·</span>
                      {task.status === 'completed' && (
                        <span className="flex items-center gap-1 text-[#16A34A] dark:text-[#4ADE80]">
                          <CheckCircle2 className="h-3 w-3" />
                          Completed
                        </span>
                      )}
                      {task.status === 'active' && (
                        <span className="font-mono tabular-nums text-[#0A66E0] dark:text-[#60A5FA]">
                          {formatSpeed(task.speedBytesPerSec)} · {formatEta(remaining, task.speedBytesPerSec)}
                        </span>
                      )}
                      {task.status === 'queued' && <span>Queued</span>}
                      {task.status === 'paused' && (
                        <span className="text-[#D97706] dark:text-[#FBBF24]">Paused ({pct}%)</span>
                      )}
                      {task.status === 'failed' && (
                        <span className="text-[#DC2626] dark:text-[#F87171]">
                          {task.errorMessage || 'Transfer interrupted'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {task.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => onPauseTask(task.id)}
                        aria-label={`Pause ${task.fileName}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E7EC] text-[#475467] hover:bg-[#F5F6F8] dark:border-[#2C323F] dark:text-[#CBD2DC] dark:hover:bg-[#222630]"
                      >
                        <Pause className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {(task.status === 'paused' || task.status === 'queued') && (
                      <button
                        type="button"
                        onClick={() => onResumeTask(task.id)}
                        aria-label={`Resume ${task.fileName}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E7EC] text-[#0A66E0] hover:bg-[#EFF6FF] dark:border-[#2C323F] dark:text-[#60A5FA] dark:hover:bg-[#1E293B]"
                      >
                        <Play className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {task.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => onRetryTask(task.id)}
                        aria-label={`Retry ${task.fileName}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E7EC] text-[#475467] hover:bg-[#F5F6F8] dark:border-[#2C323F] dark:text-[#CBD2DC]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {task.status === 'completed' && task.downloadUrl && (
                      <button
                        type="button"
                        onClick={() => onSaveToDisk(task)}
                        aria-label={`Download ${task.fileName}`}
                        className="flex h-8 items-center gap-1.5 rounded-md border border-[#E4E7EC] px-2.5 text-[12px] font-medium text-[#344054] hover:bg-[#F5F6F8] dark:border-[#2C323F] dark:text-[#CBD2DC] dark:hover:bg-[#222630]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveTask(task.id)}
                      aria-label={`Remove ${task.fileName} from queue`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#667085] hover:bg-[#F5F6F8] hover:text-[#DC2626] dark:text-[#8E98AA] dark:hover:bg-[#222630] dark:hover:text-[#F87171]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
