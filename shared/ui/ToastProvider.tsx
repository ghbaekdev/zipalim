'use client';

import { Check, CircleAlert, X } from 'lucide-react';
import { Toast } from 'radix-ui';
import { createContext, type ReactNode, useContext, useState } from 'react';

type Notice = { message: string; tone: 'success' | 'error'; id: string };
const ToastContext = createContext<(notice: Omit<Notice, 'id'>) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);

  function showToast(notice: Omit<Notice, 'id'>) {
    const id = crypto.randomUUID();
    setNotices((current) => [...current.slice(-2), { ...notice, id }]);
  }

  return (
    <ToastContext.Provider value={showToast}>
      <Toast.Provider label="알림" duration={4500} swipeDirection="right">
        {children}
        {notices.map(({ id, message, tone }) => {
          const Icon = tone === 'success' ? Check : CircleAlert;
          return (
            <Toast.Root
              key={id}
              type="foreground"
              onOpenChange={(open) => {
                if (!open) setNotices((current) => current.filter((notice) => notice.id !== id));
              }}
              className="text-hub-ink flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_4px_20px_rgb(25_31_40/0.16)]"
            >
              <span
                className={
                  tone === 'success'
                    ? 'bg-hub-soft text-hub-accent rounded-full p-2'
                    : 'bg-hub-danger-surface text-hub-danger rounded-full p-2'
                }
              >
                <Icon size={17} aria-hidden="true" />
              </span>
              <Toast.Title className="min-w-0 flex-1 text-sm font-semibold">{message}</Toast.Title>
              <Toast.Close
                aria-label="알림 닫기"
                className="text-hub-muted hover:bg-hub-soft rounded-xl p-2"
              >
                <X size={16} aria-hidden="true" />
              </Toast.Close>
            </Toast.Root>
          );
        })}
        <Toast.Viewport className="fixed right-4 bottom-[max(1rem+var(--hub-tab-bar),env(safe-area-inset-bottom))] z-50 m-0 flex w-[calc(100%-2rem)] max-w-sm list-none flex-col gap-2 p-0 outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}
