import React, {useMemo, useState} from 'react';
import {Check, Download, Plus, RotateCcw, Rocket, Trash2} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import {LAUNCH_ROADMAP, RoadmapTask} from '../data/dailyMixBlueprint';

interface LaunchRoadmapViewProps {
  onToast: (msg: string) => void;
}

const WEEK_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Tuần 1 · Nguồn hàng & Chốt mẫu',
  2: 'Tuần 2 · Sản xuất lô đầu & Studio Media',
  3: 'Tuần 3 · Mở bán Shopee & Kéo Review 5⭐',
  4: 'Tuần 4 · Chạy Ads & Tối ưu lợi nhuận',
};

export default function LaunchRoadmapView({onToast}: LaunchRoadmapViewProps) {
  const {activeProduct, updateProductWorkspace} = useWorkspace();
  const [weekFilter, setWeekFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');

  const doneMap = activeProduct.roadmapDone || {};
  const notesMap = activeProduct.roadmapNotes || {};
  const customTasks = activeProduct.roadmapCustomTasks || [];

  const [newWeek, setNewWeek] = useState<1 | 2 | 3 | 4>(1);
  const [newTitle, setNewTitle] = useState('');
  const [newOwner, setNewOwner] = useState('Founder');
  const [newDeliverable, setNewDeliverable] = useState('');
  const [newPriority, setNewPriority] = useState<'Cao' | 'Trung bình'>('Cao');
  const [addingTask, setAddingTask] = useState(false);

  const baseTasks = useMemo(() => {
    if (activeProduct.id === 'bp-10' || activeProduct.id === 'bp-12' || activeProduct.id === 'bp-diy') {
      return LAUNCH_ROADMAP;
    }
    return [
      {
        id: `${activeProduct.id}-rm-1`,
        week: 1 as const,
        phase: WEEK_LABELS[1],
        title: `Chốt nhà cung cấp & test mẫu phôi thực tế cho ${activeProduct.sku}`,
        owner: 'Founder',
        deliverable: 'Mẫu phôi đạt chuẩn QC & dung sai',
        priority: 'Cao' as const,
      },
      {
        id: `${activeProduct.id}-rm-2`,
        week: 2 as const,
        phase: WEEK_LABELS[2],
        title: `Thiết kế bao bì, ảnh bìa & chạy lô thử nghiệm ${activeProduct.initialStock} bộ`,
        owner: 'Content & Sản xuất',
        deliverable: 'Bộ ảnh + video mẫu & lô đầu sẵn sàng',
        priority: 'Cao' as const,
      },
      {
        id: `${activeProduct.id}-rm-3`,
        week: 3 as const,
        phase: WEEK_LABELS[3],
        title: `Mở bán ${activeProduct.sku} trên Shopee/TikTok Shop & kéo 10 review đầu`,
        owner: 'E-commerce',
        deliverable: 'Gian hàng live + đơn test đầu tiên',
        priority: 'Cao' as const,
      },
      {
        id: `${activeProduct.id}-rm-4`,
        week: 4 as const,
        phase: WEEK_LABELS[4],
        title: 'Theo dõi Project Red Threshold, tối ưu ROAS & chốt lô nhập 2',
        owner: 'Founder',
        deliverable: 'Lãi ròng dương sau Ads',
        priority: 'Trung bình' as const,
      },
    ];
  }, [activeProduct]);

  const allTasks = useMemo(() => [...baseTasks, ...customTasks], [baseTasks, customTasks]);
  const filteredTasks = useMemo(
    () => (weekFilter === 'all' ? allTasks : allTasks.filter((t) => t.week === weekFilter)),
    [allTasks, weekFilter],
  );

  const completedCount = useMemo(
    () => allTasks.filter((t) => Boolean(doneMap[t.id])).length,
    [allTasks, doneMap],
  );
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const toggleTask = (id: string) => {
    const next = {...doneMap, [id]: !doneMap[id]};
    updateProductWorkspace(activeProduct.id, {roadmapDone: next});
  };

  const updateNote = (id: string, value: string) => {
    const next = {...notesMap, [id]: value};
    updateProductWorkspace(activeProduct.id, {roadmapNotes: next});
  };

  const handleAddTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) {
      onToast('Vui lòng nhập nội dung đầu việc.');
      return;
    }

    const created: RoadmapTask = {
      id: `rm-custom-${Date.now()}`,
      week: newWeek,
      phase: WEEK_LABELS[newWeek],
      title,
      owner: newOwner.trim() || 'Founder',
      deliverable: newDeliverable.trim() || 'Hoàn thành theo tiến độ tuần',
      priority: newPriority,
    };

    const next = [...customTasks, created];
    updateProductWorkspace(activeProduct.id, {roadmapCustomTasks: next});
    setNewTitle('');
    setNewDeliverable('');
    setAddingTask(false);
    onToast(`Đã thêm đầu việc vào lộ trình ${activeProduct.sku}.`);
  };

  const handleDeleteCustomTask = (id: string) => {
    const next = customTasks.filter((t) => t.id !== id);
    updateProductWorkspace(activeProduct.id, {roadmapCustomTasks: next});
    onToast('Đã xóa đầu việc tùy chỉnh.');
  };

  const handleResetProgress = () => {
    updateProductWorkspace(activeProduct.id, {roadmapDone: {}});
    onToast(`Đã đặt lại tiến độ lộ trình ${activeProduct.sku}.`);
  };

  const handleExportCsv = () => {
    const esc = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows: string[] = [
      ['SKU', 'Tuần', 'Giai đoạn', 'Đầu việc', 'Phụ trách', 'Kết quả đầu ra', 'Ưu tiên', 'Trạng thái', 'Ghi chú']
        .map(esc)
        .join(','),
    ];
    allTasks.forEach((task) => {
      rows.push(
        [
          activeProduct.sku,
          `Tuần ${task.week}`,
          task.phase,
          task.title,
          task.owner,
          task.deliverable,
          task.priority,
          doneMap[task.id] ? 'Đã hoàn thành' : 'Đang thực hiện',
          notesMap[task.id] || '',
        ]
          .map(esc)
          .join(','),
      );
    });
    const blob = new Blob(['\uFEFF' + rows.join('\n')], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lo_trinh_mo_ban_${activeProduct.sku}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Đã tải file lộ trình mở bán (.csv).');
  };

  const totalBudget = activeProduct.budgetLines.reduce((s, b) => s + Number(b.amount || 0), 0);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 bg-[#0F172A] text-[#FFFFFF] rounded-lg p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Rocket className="w-4 h-4 mt-0.5 shrink-0 text-[#FFFFFF]/80" />
              <div>
                <h2 className="text-sm font-bold">
                  Lộ trình Mở bán & Vận hành 30 Ngày — {activeProduct.sku} ({activeProduct.name})
                </h2>
                <p className="text-xs text-[#FFFFFF]/70 mt-0.5">
                  Đồng bộ trực tiếp theo Product Workspace trên tất cả thiết bị.
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] font-semibold text-[#FFFFFF]/70">Tiến độ tổng</div>
              <div className="text-xl font-extrabold tabular-nums">
                {completedCount}/{allTasks.length} ({progressPct}%)
              </div>
            </div>
          </div>

          <div className="w-full h-2 rounded-sm bg-[#FFFFFF]/15 overflow-hidden">
            <div className="h-full bg-[#16A34A] transition-all duration-300" style={{width: `${progressPct}%`}} />
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-md bg-[#0F172A]/[0.03] px-3 py-2 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-[#0F172A]/60">Lô nhập mục tiêu</span>
            <span className="text-sm font-extrabold tabular-nums text-[#0F172A]">
              {activeProduct.initialStock} bộ
            </span>
          </div>
          <div className="rounded-md bg-[#0F172A]/[0.03] px-3 py-2 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-[#0F172A]/60">Ngân sách dự toán</span>
            <span className="text-sm font-extrabold tabular-nums text-[#0F172A]">
              {totalBudget.toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
          {(
            [
              {key: 'all', label: 'Tất cả 4 tuần'},
              {key: 1, label: 'Tuần 1 · Nguồn hàng'},
              {key: 2, label: 'Tuần 2 · Sản xuất'},
              {key: 3, label: 'Tuần 3 · Mở bán'},
              {key: 4, label: 'Tuần 4 · Ads & Lãi'},
            ] as Array<{key: 'all' | 1 | 2 | 3 | 4; label: string}>
          ).map((tab) => (
            <button
              key={String(tab.key)}
              type="button"
              onClick={() => setWeekFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                weekFilter === tab.key ? 'bg-[#0F172A] text-[#FFFFFF]' : 'text-[#0F172A]/70 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddingTask((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm đầu việc</span>
          </button>
          <button
            type="button"
            onClick={handleResetProgress}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải Lộ trình (.csv)</span>
          </button>
        </div>
      </section>

      {addingTask && (
        <form onSubmit={handleAddTask} className="bg-[#FFFFFF]/95 border border-[#0F172A]/20 rounded-lg p-4 space-y-3">
          <div className="text-xs font-bold text-[#0F172A]">Thêm đầu việc triển khai mới</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#0F172A]/70">Tuần triển khai</span>
              <select
                value={newWeek}
                onChange={(e) => setNewWeek(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md"
              >
                <option value={1}>Tuần 1 · Nguồn hàng & Chốt mẫu</option>
                <option value={2}>Tuần 2 · Sản xuất & Media</option>
                <option value={3}>Tuần 3 · Mở bán & KOC</option>
                <option value={4}>Tuần 4 · Ads & Tối ưu</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#0F172A]/70">Người phụ trách</span>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#0F172A]/70">Mức ưu tiên</span>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as 'Cao' | 'Trung bình')}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md"
              >
                <option value="Cao">Cao</option>
                <option value="Trung bình">Trung bình</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#0F172A]/70">Kết quả đầu ra</span>
              <input
                type="text"
                value={newDeliverable}
                onChange={(e) => setNewDeliverable(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md"
              />
            </label>
          </div>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Nhập chi tiết công việc cần thực hiện..."
            className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingTask(false)}
              className="px-3 py-1.5 rounded-md border border-[#0F172A]/20 text-xs font-semibold"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold"
            >
              Lưu đầu việc
            </button>
          </div>
        </form>
      )}

      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
        <div className="divide-y divide-[#0F172A]/10">
          {filteredTasks.map((task) => {
            const done = Boolean(doneMap[task.id]);
            const isCustom = task.id.startsWith('rm-custom-');
            return (
              <div key={task.id} className={`p-3.5 sm:p-4 ${done ? 'bg-[#16A34A]/[0.04]' : 'hover:bg-[#0F172A]/[0.02]'}`}>
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className={`mt-0.5 w-5 h-5 rounded-md border shrink-0 grid place-items-center ${
                      done ? 'bg-[#16A34A] border-[#16A34A] text-[#FFFFFF]' : 'border-[#0F172A]/30 bg-[#FFFFFF]'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#0F172A]">{task.phase}</span>
                        <span>·</span>
                        <span className="font-semibold text-[#0F172A]/75">Phụ trách: {task.owner}</span>
                        <span>·</span>
                        <span className={task.priority === 'Cao' ? 'font-semibold text-[#D97706]' : 'text-[#0F172A]/60'}>
                          Ưu tiên {task.priority}
                        </span>
                      </div>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTask(task.id)}
                          className="p-1 text-[#0F172A]/45 hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className={`text-[13px] font-semibold ${done ? 'line-through text-[#0F172A]/50' : 'text-[#0F172A]'}`}>
                      {task.title}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="text-xs text-[#0F172A]/70 bg-[#0F172A]/[0.03] rounded-md px-2.5 py-1.5">
                        <strong>Đầu ra:</strong> {task.deliverable}
                      </div>
                      <input
                        type="text"
                        value={notesMap[task.id] || ''}
                        onChange={(e) => updateNote(task.id, e.target.value)}
                        placeholder="Ghi chú thực tế (link xưởng, ngày xong, vướng mắc...)"
                        className="w-full px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#0F172A]/15 rounded-md"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
