import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, ArrowRight, Bell, Calendar, Check, CheckCheck, Clock} from 'lucide-react';
import type {TimelineNotificationItem} from '../types/fengShuiTimeline';

interface TimelineNotificationBellProps {
  notifications: TimelineNotificationItem[];
  readIds: string[];
  onMarkRead: (ids: string[]) => void;
  onSelectNotification: (item: TimelineNotificationItem) => void;
  onViewAllTable: () => void;
}

const KIND_STYLE: Record<
  TimelineNotificationItem['kind'],
  {kickerColor: string; iconColor: string}
> = {
  overdue: {kickerColor: 'text-[#DC2626]', iconColor: 'text-[#DC2626]'},
  upcoming: {kickerColor: 'text-[#D97706]', iconColor: 'text-[#D97706]'},
  active: {kickerColor: 'text-[#1D4E89]', iconColor: 'text-[#1D4E89]'},
  canchi: {kickerColor: 'text-[#9A6B16]', iconColor: 'text-[#9A6B16]'},
};

export default function TimelineNotificationBell({
  notifications,
  readIds,
  onMarkRead,
  onSelectNotification,
  onViewAllTable,
}: TimelineNotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const readSet = useMemo(() => new Set(readIds), [readIds]);

  const unreadItems = useMemo(
    () => notifications.filter((item) => !readSet.has(item.id)),
    [notifications, readSet]
  );

  const unreadCount = unreadItems.length;
  const hasUrgentUnread = useMemo(
    () => unreadItems.some((item) => item.kind === 'overdue' || item.isWarning),
    [unreadItems]
  );

  const visibleItems = useMemo(
    () => (filterMode === 'unread' ? unreadItems : notifications),
    [filterMode, unreadItems, notifications]
  );

  // Close popover on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleItemClick = (item: TimelineNotificationItem) => {
    if (!readSet.has(item.id)) {
      onMarkRead([item.id]);
    }
    setOpen(false);
    onSelectNotification(item);
  };

  const handleMarkAllRead = () => {
    if (unreadItems.length === 0) return;
    onMarkRead(unreadItems.map((it) => it.id));
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Thông báo công việc (${unreadCount} chưa đọc)`}
        title={
          unreadCount > 0
            ? `${unreadCount} thông báo cần xử lý chưa đọc`
            : 'Thông báo công việc (đã đọc hết)'
        }
        className={`relative w-10 h-10 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
          open
            ? 'bg-[#F1F5F9] border-[#142238] text-[#142238]'
            : 'bg-[#FFFFFF] border-[#CBD5E1] text-[#142238] hover:border-[#142238] hover:bg-[#F8FAFC]'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono tabular-nums font-bold leading-none inline-flex items-center justify-center border border-[#FFFFFF] ${
              hasUrgentUnread
                ? 'bg-[#DC2626] text-[#FFFFFF]'
                : 'bg-[#D6B779] text-[#142238]'
            }`}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Khung thông báo công việc Timeline"
          className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-[400px] bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-lg z-50 overflow-hidden"
        >
          {/* Popover Header */}
          <div className="px-4 py-3.5 border-b border-[#E2E8F0] space-y-2.5 bg-[#FFFFFF]">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-[#142238]">
                Thông báo công việc{' '}
                <span className="font-mono tabular-nums text-xs font-semibold text-[#64748B]">
                  ({unreadCount} chưa đọc)
                </span>
              </div>
              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4E89] hover:text-[#142238] disabled:text-[#94A3B8] disabled:cursor-default cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Đánh dấu đã đọc</span>
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-[#FFFFFF] text-[#142238] shadow-xs font-semibold'
                    : 'text-[#64748B] hover:text-[#142238]'
                }`}
              >
                Tất cả ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('unread')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filterMode === 'unread'
                    ? 'bg-[#FFFFFF] text-[#142238] shadow-xs font-semibold'
                    : 'text-[#64748B] hover:text-[#142238]'
                }`}
              >
                Chưa đọc ({unreadCount})
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-[#E2E8F0]">
            {visibleItems.length === 0 ? (
              <div className="px-4 py-10 text-center space-y-1.5">
                <div className="text-xs font-semibold text-[#142238]">
                  Không có thông báo chưa đọc
                </div>
                <p className="text-xs text-[#64748B]">
                  Tất cả cột mốc và nhắc lịch Can Chi hiện tại đã được xử lý gọn gàng.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const isRead = readSet.has(item.id);
                const styles = KIND_STYLE[item.kind];
                const kickerClass = item.isWarning ? 'text-[#DC2626]' : styles.kickerColor;
                const IconComp =
                  item.kind === 'overdue' || item.isWarning
                    ? AlertTriangle
                    : item.kind === 'canchi'
                      ? Calendar
                      : Clock;

                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2.5 px-4 py-3 transition-colors ${
                      isRead ? 'bg-[#FFFFFF] hover:bg-[#F8FAFC]' : 'bg-[#FBF8F1] hover:bg-[#F6EFE0]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className="flex-1 text-left min-w-0 space-y-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <IconComp
                          className={`w-3.5 h-3.5 shrink-0 ${
                            item.isWarning ? 'text-[#DC2626]' : styles.iconColor
                          }`}
                        />
                        <span className={`${kickerClass} truncate`}>{item.kicker}</span>
                        {!isRead && (
                          <>
                            <span aria-hidden="true" className="text-[#94A3B8]">
                              ·
                            </span>
                            <span className="text-[#9A6B16] font-bold shrink-0">Mới</span>
                          </>
                        )}
                      </div>

                      <div
                        className={`text-xs leading-snug line-clamp-2 ${
                          isRead ? 'font-medium text-[#475569]' : 'font-semibold text-[#142238]'
                        }`}
                      >
                        {item.title}
                      </div>

                      <div className="text-[11px] font-mono tabular-nums text-[#64748B] truncate">
                        {item.meta}
                      </div>
                    </button>

                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => onMarkRead([item.id])}
                        title="Đánh dấu mục này đã đọc"
                        aria-label="Đánh dấu đã đọc"
                        className="p-1.5 rounded-md text-[#64748B] hover:text-[#142238] hover:bg-[#FFFFFF] shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Popover Footer */}
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onViewAllTable();
              }}
              className="w-full inline-flex items-center justify-between text-xs font-semibold text-[#142238] hover:text-[#1D4E89] transition-colors cursor-pointer"
            >
              <span>Xem toàn bộ trong Bảng Điều phối</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
