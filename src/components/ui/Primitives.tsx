import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MinusCircle,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { ModuleAccent } from '../../types/cbr';
import { useOnlineStatus, usePWAInstall } from '../../lib/pwa';

export const GlossyCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}> = ({ children, className = '', interactive = false, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`glossy-card ${interactive ? 'glossy-card-interactive cursor-pointer' : ''} ${className}`}
    >
      <div className="relative z-[1]">{children}</div>
    </div>
  );
};

export const PillButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ModuleAccent | 'secondary' | 'danger';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'blue', size = 'md', className = '', children, ...props }) => {
  const sizeCls =
    size === 'sm'
      ? 'px-3.5 py-1.5 text-xs min-h-[34px]'
      : size === 'lg'
      ? 'px-6 py-3 text-sm min-h-[44px]'
      : 'px-4.5 py-2 text-sm min-h-[40px]';

  const variantCls =
    variant === 'secondary'
      ? 'btn-3d-secondary'
      : variant === 'danger'
      ? 'btn-3d glossy-surface-red text-white'
      : `btn-3d glossy-surface-${variant} text-white`;

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${sizeCls} ${variantCls} ${className}`}
    >
      {children}
    </button>
  );
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className = '' }) => {
  const s = status.toLowerCase();
  let tone = 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
  let Icon = MinusCircle;

  if (
    s.includes('critical') ||
    s.includes('overdue') ||
    s.includes('expired') ||
    s.includes('rejected') ||
    s.includes('unfit') ||
    s.includes('ineffective') ||
    s.includes('delayed')
  ) {
    tone = 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800';
    Icon = XCircle;
  } else if (
    s.includes('pending') ||
    s.includes('due') ||
    s.includes('partial') ||
    s.includes('applied') ||
    s.includes('open') ||
    s.includes('rework') ||
    s.includes('high')
  ) {
    tone = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800';
    Icon = AlertTriangle;
  } else if (
    s.includes('progress') ||
    s.includes('planned') ||
    s.includes('lifting') ||
    s.includes('lowering') ||
    s.includes('action') ||
    s.includes('conversion') ||
    s.includes('inspection')
  ) {
    tone = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800';
    Icon = Clock;
  } else if (
    s.includes('complete') ||
    s.includes('valid') ||
    s.includes('approved') ||
    s.includes('closed') ||
    s === 'fit' ||
    s.includes('ready') ||
    s === 'present'
  ) {
    tone = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800';
    Icon = CheckCircle2;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};

export const CountUpNumber: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const duration = 380;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + diff * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{display.toLocaleString('en-IN')}</span>;
};

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-3 p-4">
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 rounded-2xl shimmer" />
      ))}
    </div>
    <div className="space-y-2 pt-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-11 rounded-xl shimmer" />
      ))}
    </div>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}> = ({ title, description, actionLabel, onAction, icon }) => (
  <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
        {icon}
      </div>
    )}
    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">{description}</p>
    {actionLabel && onAction && (
      <div className="mt-4">
        <PillButton onClick={onAction}>{actionLabel}</PillButton>
      </div>
    )}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, wide = false, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-5" role="dialog" aria-modal="true">
      <div className={`relative w-full ${wide ? 'max-w-4xl' : 'max-w-xl'} max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Archive Record', busy = false, onConfirm, onCancel }) => (
  <Modal open={open} onClose={onCancel} title={title}>
    <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
    <div className="mt-6 flex items-center justify-end gap-3">
      <PillButton variant="secondary" onClick={onCancel} disabled={busy}>
        Cancel
      </PillButton>
      <PillButton variant="danger" onClick={onConfirm} disabled={busy}>
        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        {confirmLabel}
      </PillButton>
    </div>
  </Modal>
);

export const InputClass =
  'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px]';

export const LabelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1';

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <GlossyCard className="max-w-lg w-full p-6">
            <h2 className="text-lg font-bold text-red-700 dark:text-red-400">Unable to load view</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 break-words">{this.state.message}</p>
            <div className="mt-4">
              <PillButton onClick={() => window.location.reload()}>Reload App</PillButton>
            </div>
          </GlossyCard>
        </div>
      );
    }
    return this.props.children;
  }
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOS, setShowIOS] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <PillButton variant="indigo" size="sm" onClick={install}>
        <Download className="w-3.5 h-3.5" />
        {!compact && 'Install App'}
      </PillButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <PillButton variant="secondary" size="sm" onClick={() => setShowIOS(true)}>
          <Download className="w-3.5 h-3.5" />
          {!compact && 'Install'}
        </PillButton>
        <Modal open={showIOS} onClose={() => setShowIOS(false)} title="Install on iPhone / iPad">
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
            <li>Tap the <strong>Share</strong> icon in Safari toolbar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          </ol>
          <div className="mt-5 flex justify-end">
            <PillButton variant="secondary" onClick={() => setShowIOS(false)}>Close</PillButton>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-full bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline mode — showing cached data</span>
    </div>
  );
};
