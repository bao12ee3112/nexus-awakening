import { useState } from 'react';
import { Plus, Sparkles, X } from 'lucide-react';
import type { CoreStats } from '../../types';

interface AddHk1SubjectModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (input: {
    subjectCode: string;
    subjectName: string;
    credits: number;
    relicName?: string;
    stat1: keyof CoreStats;
    stat2: keyof CoreStats;
  }) => Promise<void>;
}

const STAT_OPTIONS: Array<{ key: keyof CoreStats; label: string }> = [
  { key: 'int', label: 'INT — Trí Tuệ / Bản Chất' },
  { key: 'str', label: 'STR — Thực Chiến' },
  { key: 'dex', label: 'DEX — Chính Xác' },
  { key: 'agi', label: 'AGI — Tốc Độ Tư Duy' },
  { key: 'vit', label: 'VIT — Sức Bền Tập Trung' },
  { key: 'wis', label: 'WIS — Trí Nhớ Bền Vững' },
];

export function AddHk1SubjectModal({ open, onClose, onAdd }: AddHk1SubjectModalProps) {
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [credits, setCredits] = useState(3);
  const [relicName, setRelicName] = useState('');
  const [stat1, setStat1] = useState<keyof CoreStats>('int');
  const [stat2, setStat2] = useState<keyof CoreStats>('agi');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    setSubmitting(true);
    try {
      await onAdd({
        subjectCode: subjectCode.trim() || 'HK1-DC',
        subjectName: subjectName.trim(),
        credits: Math.max(1, Math.min(8, Number(credits) || 3)),
        relicName: relicName.trim() || undefined,
        stat1,
        stat2,
      });
      setSubjectCode('');
      setSubjectName('');
      setCredits(3);
      setRelicName('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="add-hk1-subject-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hud-panel-glow hud-bracket w-full max-w-lg p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-300" />
            <h2 className="font-display text-base font-bold text-white">
              Thêm Môn Di Sản HK1 Mới
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="hk1-add-code" className="font-medium text-slate-300">
                Mã môn
              </label>
              <input
                id="hk1-add-code"
                type="text"
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                placeholder="CO1005"
                className="hud-input font-mono text-xs"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label htmlFor="hk1-add-name" className="font-medium text-slate-300">
                Tên môn học *
              </label>
              <input
                id="hk1-add-name"
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="VD: Nhập môn Kỹ thuật / Triết học Mác-Lênin"
                className="hud-input text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="hk1-add-credits" className="font-medium text-slate-300">
                Số tín chỉ
              </label>
              <input
                id="hk1-add-credits"
                type="number"
                min={1}
                max={8}
                value={credits}
                onChange={(e) => setCredits(Number(e.target.value))}
                className="hud-input font-mono text-xs"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label htmlFor="hk1-add-relic" className="font-medium text-slate-300">
                Tên Thánh Vật (để trống sẽ tự sinh)
              </label>
              <input
                id="hk1-add-relic"
                type="text"
                value={relicName}
                onChange={(e) => setRelicName(e.target.value)}
                placeholder="VD: Ấn Ký Mạch Logic"
                className="hud-input text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="hk1-add-stat1" className="font-medium text-slate-300">
                Chỉ số Di Sản chính 1
              </label>
              <select
                id="hk1-add-stat1"
                value={stat1}
                onChange={(e) => setStat1(e.target.value as keyof CoreStats)}
                className="hud-input text-xs"
              >
                {STAT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="hk1-add-stat2" className="font-medium text-slate-300">
                Chỉ số Di Sản chính 2
              </label>
              <select
                id="hk1-add-stat2"
                value={stat2}
                onChange={(e) => setStat2(e.target.value as keyof CoreStats)}
                className="hud-input text-xs"
              >
                {STAT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="hud-btn-ghost py-2 text-xs">
              Hủy
            </button>
            <button
              id="btn-confirm-add-hk1"
              type="submit"
              disabled={submitting || !subjectName.trim()}
              className="hud-btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Tạo Môn &amp; Thánh Vật HK1
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
