import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  exportFullBackup,
  importFullBackup,
  resetAllLocalData,
} from '../services/backupService';
import { testGeminiConnection } from '../services/geminiService';
import { useHeroStore } from '../store/useHeroStore';
import { useRealityStore } from '../store/useRealityStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';

export function SettingsPage() {
  const settings = useSystemStore((s) => s.settings);
  const updateSettings = useSystemStore((s) => s.updateSettings);
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const hydrateSystem = useSystemStore((s) => s.hydrate);

  const profile = useHeroStore((s) => s.profile);
  const updateHeroName = useHeroStore((s) => s.updateHeroName);
  const updateTargets = useHeroStore((s) => s.updateTargets);
  const hydrateHero = useHeroStore((s) => s.hydrate);
  const hydrateStudy = useStudyStore((s) => s.hydrate);
  const hydrateReality = useRealityStore((s) => s.hydrate);

  const [apiKey, setApiKey] = useState(settings.geminiApiKey);
  const [model, setModel] = useState(settings.geminiModel);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [heroName, setHeroName] = useState(profile.name);
  const [targetMin, setTargetMin] = useState(profile.dailyTargetMinutes);
  const [targetQ, setTargetQ] = useState(profile.dailyTargetQuestions);
  const [dungeonLimit, setDungeonLimit] = useState(settings.dailyDungeonLimitMinutes);
  const [pomoMin, setPomoMin] = useState(settings.defaultPomodoroMinutes);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveAi = async () => {
    await updateSettings({
      geminiApiKey: apiKey.trim(),
      geminiModel: model.trim() || 'gemini-2.5-flash',
    });
    pushNotification(
      'ĐÃ LƯU CẤU HÌNH AI',
      apiKey.trim()
        ? 'Gemini API Key đã được lưu an toàn cục bộ trong IndexedDB.'
        : 'Đã xóa API Key — Hệ thống hoạt động ở Chế độ Demo/Offline Thông minh.',
      'info'
    );
  };

  const handleTestAi = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testGeminiConnection(apiKey, model);
    setTestResult({ ok: res.ok, message: res.message });
    setTesting(false);
  };

  const handleSaveDiscipline = async () => {
    await updateHeroName(heroName);
    await updateTargets(targetMin, targetQ);
    await updateSettings({
      dailyDungeonLimitMinutes: Math.max(5, Math.min(60, Number(dungeonLimit) || 15)),
      defaultPomodoroMinutes: Math.max(5, Math.min(90, Number(pomoMin) || 25)),
    });
    pushNotification(
      'CẬP NHẬT KHẾ ƯỚC THÀNH CÔNG',
      'Đã lưu tên Anh Hùng, chỉ tiêu ngày và giới hạn Hầm Ngục 3D.',
      'quest'
    );
  };

  const handleExport = async () => {
    const filename = await exportFullBackup();
    pushNotification('XUẤT SAO LƯU THÀNH CÔNG', `Đã tải xuống tệp ${filename}.`, 'info');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importFullBackup(text);
    if (res.ok) {
      await Promise.all([hydrateSystem(), hydrateHero(), hydrateStudy(), hydrateReality()]);
      pushNotification('KHÔI PHỤC HOÀN TẤT', res.message, 'level_up');
    } else {
      pushNotification('KHÔI PHỤC THẤT BẠI', res.message, 'warning');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    const ok = window.confirm(
      'Bạn chắc chắn muốn xóa toàn bộ dữ liệu học tập cục bộ trên trình duyệt này? Hãy xuất file sao lưu .json trước nếu cần.'
    );
    if (!ok) return;
    await resetAllLocalData();
    await Promise.all([hydrateSystem(), hydrateHero(), hydrateStudy(), hydrateReality()]);
    pushNotification('ĐÃ ĐẶT LẠI HỆ THỐNG', 'Toàn bộ dữ liệu IndexedDB đã trở về trạng thái ban đầu.', 'warning');
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Cài Đặt Hệ Thống</h1>
        <p className="mt-1 text-sm text-slate-400">
          Toàn bộ dữ liệu và Gemini API Key được lưu cục bộ (Local-First) trên máy của bạn bằng IndexedDB.
        </p>
      </div>

      {/* Gemini AI Config */}
      <section className="hud-panel space-y-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Tích Hợp AI — Google Gemini (`@google/genai`)
              </h2>
              <p className="text-xs text-slate-400">
                Không bắt buộc khi mới dùng: Chế độ Demo/Offline Thông minh luôn sẵn sàng.
              </p>
            </div>
          </div>

          <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
            <button
              type="button"
              onClick={() => updateSettings({ aiMode: 'auto' })}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                settings.aiMode === 'auto' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Tự động (API)
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ aiMode: 'demo' })}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                settings.aiMode === 'demo' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Demo Thông minh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="gemini-api-key" className="text-xs font-medium text-slate-300">
              Gemini API Key (lưu an toàn tại local)
            </label>
            <div className="relative">
              <input
                id="gemini-api-key"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="hud-input pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label="Hiện/ẩn API Key"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gemini-model" className="text-xs font-medium text-slate-300">
              Model
            </label>
            <select
              id="gemini-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="hud-input font-mono text-xs"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleSaveAi} className="hud-btn-primary text-xs">
            <Save className="h-4 w-4" />
            Lưu cấu hình AI
          </button>
          <button
            type="button"
            onClick={handleTestAi}
            disabled={testing}
            className="hud-btn-ghost text-xs"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Kiểm tra kết nối
          </button>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Không gửi key qua bất kỳ server trung gian nào.
          </span>
        </div>

        {testResult && (
          <div
            className={`rounded-lg border px-4 py-2.5 text-xs ${
              testResult.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {testResult.message}
          </div>
        )}
      </section>

      {/* Hero, Discipline & Dev Preview 3D */}
      <section className="hud-panel space-y-5 p-6">
        <h2 className="font-display text-base font-bold text-white">
          Hồ Sơ Anh Hùng &amp; Khế Ước Kỷ Luật
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1.5 lg:col-span-2">
            <span className="text-xs font-medium text-slate-300">Tên Anh Hùng</span>
            <input
              type="text"
              value={heroName}
              onChange={(e) => setHeroName(e.target.value)}
              className="hud-input"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Chỉ tiêu (phút/ngày)</span>
            <input
              type="number"
              min={15}
              max={300}
              value={targetMin}
              onChange={(e) => setTargetMin(Number(e.target.value))}
              className="hud-input font-mono"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Chỉ tiêu (bài/node)</span>
            <input
              type="number"
              min={1}
              max={60}
              value={targetQ}
              onChange={(e) => setTargetQ(Number(e.target.value))}
              className="hud-input font-mono"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Hầm Ngục (phút/ngày)</span>
            <input
              type="number"
              min={5}
              max={60}
              value={dungeonLimit}
              onChange={(e) => setDungeonLimit(Number(e.target.value))}
              className="hud-input font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="pr-3">
              <div className="text-xs font-semibold text-white">Chế độ Ôn Thi 1 Môn</div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Gỡ bỏ trần 70% SP/môn khi cần ôn tập trung 1 môn duy nhất sát ngày thi.
              </p>
            </div>
            <input
              id="toggle-single-subject-exam"
              type="checkbox"
              checked={settings.singleSubjectExamMode}
              onChange={(e) => updateSettings({ singleSubjectExamMode: e.target.checked })}
              className="h-4 w-4 accent-amber-400"
            />
          </label>

          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <span className="text-xs font-semibold text-white">Chỉ tiêu SP mỗi ngày (Mở Hầm Ngục)</span>
            <div className="flex gap-2">
              {([80, 100, 150] as const).map((opt) => (
                <button
                  key={opt}
                  id={`btn-target-sp-${opt}`}
                  type="button"
                  onClick={() => void useHeroStore.getState().setDailyTargetSp(opt)}
                  className={`flex-1 rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors ${
                    (settings.dailyTargetSp || 100) === opt
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt} SP
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="pr-3">
              <div className="text-xs font-semibold text-white">Chế độ Thử Nghiệm 3D (Dev Preview)</div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Mở tạm cổng Hầm Ngục 3D để kiểm thử không cần hoàn thành chỉ tiêu 100%.
              </p>
            </div>
            <input
              id="toggle-dev-preview-3d"
              type="checkbox"
              checked={settings.devPreview3D}
              onChange={(e) => updateSettings({ devPreview3D: e.target.checked })}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="pr-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                Âm thanh Hệ Thống (Web Audio)
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Phát hiệu ứng lên cấp, thông báo Limit Break và âm thanh chiến đấu.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>

          <label className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <span className="text-xs font-semibold text-white">Thời lượng Pomodoro mặc định (phút)</span>
            <input
              type="number"
              min={5}
              max={90}
              value={pomoMin}
              onChange={(e) => setPomoMin(Number(e.target.value))}
              className="hud-input py-1.5 font-mono text-xs"
            />
          </label>
        </div>

        <button type="button" onClick={handleSaveDiscipline} className="hud-btn-primary text-xs">
          <CheckCircle2 className="h-4 w-4" />
          Lưu thông tin &amp; Khế Ước
        </button>
      </section>

      {/* JSON Backup / Restore */}
      <section className="hud-panel space-y-4 p-6">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Sao Lưu &amp; Khôi Phục Dữ Liệu (`.json`)
          </h2>
          <p className="text-xs text-slate-400">
            Xuất toàn bộ hồ sơ Anh Hùng, tiến độ môn học, môn tự tạo, ghi chú Hố Thỏ và lịch sử phiên học thành tệp JSON để mang sang máy khác.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button id="btn-export-backup" type="button" onClick={handleExport} className="hud-btn-primary text-xs">
            <Download className="h-4 w-4" />
            Xuất file sao lưu .json
          </button>

          <button
            id="btn-import-backup"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="hud-btn-ghost text-xs"
          >
            <Upload className="h-4 w-4" />
            Nhập file sao lưu .json
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại dữ liệu gốc
          </button>
        </div>
      </section>
    </div>
  );
}
