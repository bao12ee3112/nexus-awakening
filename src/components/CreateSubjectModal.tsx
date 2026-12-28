import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileJson, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { validateSubjectDefinition } from '../data/subjects';
import { generateSubjectFromSyllabus } from '../services/geminiService';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';

const ACCENT_PRESETS = ['#00F0FF', '#8B5CF6', '#10B981', '#F59E0B', '#38BDF8', '#EC4899'];

export function CreateSubjectModal() {
  const open = useSystemStore((s) => s.createSubjectModalOpen);
  const setOpen = useSystemStore((s) => s.setCreateSubjectModalOpen);
  const openSubject = useSystemStore((s) => s.openSubject);
  const settings = useSystemStore((s) => s.settings);
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const addCustomSubject = useStudyStore((s) => s.addCustomSubject);

  const [tab, setTab] = useState<'ai' | 'json'>('ai');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Chuyên ngành Kỹ thuật');
  const [syllabusText, setSyllabusText] = useState('');
  const [accentColor, setAccentColor] = useState(ACCENT_PRESETS[0]);
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const usingLiveGemini = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên môn học.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await generateSubjectFromSyllabus(
        { name, category, syllabusText, accentColor },
        settings
      );
      await addCustomSubject(result.subject);
      if (result.note) {
        pushNotification(
          result.modeUsed === 'gemini' ? 'GEMINI ĐÃ TẠO MÔN HỌC' : 'CHẾ ĐỘ DEMO THÔNG MINH',
          result.note,
          'info',
          5500
        );
      }
      setName('');
      setSyllabusText('');
      setOpen(false);
      openSubject(result.subject.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi khởi tạo môn học.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportJson = async () => {
    setError('');
    try {
      const parsed = JSON.parse(jsonInput);
      const result = validateSubjectDefinition(parsed);
      if (!result.valid || !result.subject) {
        setError(result.error || 'JSON không hợp lệ.');
        return;
      }
      await addCustomSubject(result.subject);
      setJsonInput('');
      setOpen(false);
      openSubject(result.subject.id);
    } catch {
      setError('Nội dung không phải định dạng JSON hợp lệ.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setJsonInput(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="hud-panel-glow hud-bracket w-full max-w-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Gọi AI / Tạo Môn Học Mới
                  </h2>
                  <p className="text-xs text-slate-400">
                    Thêm module môn học độc lập vào Subject Registry (tự động có Skill Tree, Boss &amp; 4 kỹ năng).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-slate-800/70 px-6 pt-3">
              <button
                type="button"
                onClick={() => {
                  setTab('ai');
                  setError('');
                }}
                className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                  tab === 'ai'
                    ? 'border-cyan-400 text-cyan-200'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
                Khởi tạo từ Đề cương ({usingLiveGemini ? 'Gemini Live' : 'Demo Thông minh'})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('json');
                  setError('');
                }}
                className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                  tab === 'json'
                    ? 'border-cyan-400 text-cyan-200'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileJson className="mr-1.5 inline h-3.5 w-3.5" />
                Import Plugin JSON
              </button>
            </div>

            <div className="p-6">
              {tab === 'ai' ? (
                <form onSubmit={handleGenerate} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <label className="space-y-1.5">
                      <span className="text-xs font-medium text-slate-300">Tên môn học *</span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="VD: Vật lý Đại cương 1"
                        className="hud-input"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-xs font-medium text-slate-300">Nhóm lĩnh vực</span>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder="Khoa học Tự nhiên / Lập trình"
                        className="hud-input"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">
                      Dán đề cương / danh sách chương (mỗi dòng 1 chủ đề)
                    </span>
                    <textarea
                      rows={5}
                      value={syllabusText}
                      onChange={(e) => setSyllabusText(e.target.value)}
                      placeholder={'- Vector và hệ quy chiếu\n- Định luật Newton\n- Công và bảo toàn cơ năng\n- Dao động điều hòa'}
                      className="hud-input resize-none font-mono text-xs leading-relaxed"
                    />
                  </label>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Màu nhấn HUD:</span>
                      {ACCENT_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAccentColor(c)}
                          className={`h-6 w-6 rounded-full transition-transform ${
                            accentColor === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Chọn màu ${c}`}
                        />
                      ))}
                    </div>
                    <button type="submit" disabled={loading} className="hud-btn-primary">
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Đang kiến tạo...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Tạo môn học ngay
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3">
                    <span className="text-xs text-slate-300">
                      Hỗ trợ file <code className="font-mono text-cyan-300">.json</code> tuân thủ schema{' '}
                      <code className="font-mono text-cyan-300">SubjectDefinition</code> (xem ARCHITECTURE_AND_EXPANSION.md).
                    </span>
                    <label className="hud-btn-ghost cursor-pointer py-1.5 text-xs">
                      <Upload className="h-3.5 w-3.5" />
                      Chọn tệp JSON
                      <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                  <textarea
                    rows={8}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    placeholder='{"id": "linear-algebra", "code": "LA-101", "name": "Đại số Tuyến tính", ...}'
                    className="hud-input resize-none font-mono text-xs"
                  />
                  <div className="flex justify-end">
                    <button type="button" onClick={handleImportJson} className="hud-btn-primary">
                      <FileJson className="h-4 w-4" />
                      Kiểm tra &amp; Cài đặt Plugin
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
