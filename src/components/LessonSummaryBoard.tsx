import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  type Classroom,
  type LessonModule,
  LIMITS,
  formatTurkishDate,
  parseKeyTerm,
  serializeKeyTerm,
} from '../types';

interface LessonSummaryBoardProps {
  activeClass: Classroom | null;
  dateStr: string;
  modules: LessonModule[];
  activeModuleId: string | null;
  largeBoardText: boolean;
  onSelectModule: (moduleId: string) => void;
  onSaveModule: (
    payload: Omit<LessonModule, 'id' | 'ownerId'>,
    existingId?: string,
  ) => Promise<LessonModule>;
  onDeleteModule: (moduleId: string) => Promise<void>;
  onGoToQuestions: (moduleId: string) => void;
}

export function LessonSummaryBoard({
  activeClass,
  dateStr,
  modules,
  activeModuleId,
  largeBoardText,
  onSelectModule,
  onSaveModule,
  onDeleteModule,
  onGoToQuestions,
}: LessonSummaryBoardProps) {
  const [mode, setMode] = useState<'present' | 'edit'>('present');
  const [stepByStep, setStepByStep] = useState(false);
  const [revealedCount, setRevealedCount] = useState(1);
  const [openTermIdx, setOpenTermIdx] = useState<number | null>(0);

  // Built-in smartboard timer (seconds)
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // Editor state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [modDate, setModDate] = useState(dateStr);
  const [objective, setObjective] = useState('');
  const [keyFormula, setKeyFormula] = useState('');
  const [homeworkNote, setHomeworkNote] = useState('');
  const [summaryPointsText, setSummaryPointsText] = useState('');
  const [keyTermsText, setKeyTermsText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const classModules = activeClass
    ? modules.filter((m) => m.classId === activeClass.id)
    : modules;

  const activeModule =
    classModules.find((m) => m.id === activeModuleId) ||
    modules.find((m) => m.id === activeModuleId) ||
    classModules[0] ||
    null;

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    setRevealedCount(1);
    setOpenTermIdx(0);
  }, [activeModule?.id]);

  const startNewModule = () => {
    setEditingId(undefined);
    setTitle('');
    setModDate(dateStr);
    setObjective('');
    setKeyFormula('');
    setHomeworkNote('');
    setSummaryPointsText('');
    setKeyTermsText('');
    setMode('edit');
  };

  const startEditModule = (mod: LessonModule) => {
    setEditingId(mod.id);
    setTitle(mod.title);
    setModDate(mod.dateStr);
    setObjective(mod.objective);
    setKeyFormula(mod.keyFormula);
    setHomeworkNote(mod.homeworkNote);
    setSummaryPointsText(mod.summaryPoints.join('\n'));
    setKeyTermsText(mod.keyTerms.join('\n'));
    setMode('edit');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !title.trim()) return;
    setIsSaving(true);
    try {
      const summaryPoints = summaryPointsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, LIMITS.summaryPointsMax);

      const keyTerms = keyTermsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, LIMITS.keyTermsMax)
        .map((raw) => serializeKeyTerm(parseKeyTerm(raw)));

      const saved = await onSaveModule(
        {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeClass.subject,
          dateStr: modDate,
          title: title.trim(),
          objective: objective.trim(),
          keyFormula: keyFormula.trim(),
          homeworkNote: homeworkNote.trim(),
          summaryPoints,
          keyTerms,
        },
        editingId,
      );
      onSelectModule(saved.id);
      setMode('present');
    } finally {
      setIsSaving(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!activeClass) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Ders özeti oluşturmak ve sunmak için önce bir sınıf seçin.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Interactive Presentation Stage (65%) */}
      <div className="lg:col-span-8 space-y-6">
        {mode === 'edit' ? (
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {editingId ? 'Ders Özetini Düzenle' : 'Yeni Ders Özeti Oluştur'}
              </h2>
              <button
                type="button"
                onClick={() => setMode('present')}
                className="min-h-10 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ders Başlığı / Konu *
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.moduleTitle}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ör. Kaldırma Kuvveti ve Arşimet İlkesi"
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Tarih
                </label>
                <input
                  type="date"
                  required
                  value={modDate}
                  onChange={(e) => setModDate(e.target.value)}
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Kazanım / Ders Hedefi
              </label>
              <textarea
                rows={2}
                maxLength={LIMITS.objective}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Öğrencilerin ders sonunda ulaşması hedeflenen kazanım..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Özet Maddeleri (Her satıra bir madde, en fazla 12 madde)
              </label>
              <textarea
                rows={5}
                value={summaryPointsText}
                onChange={(e) => setSummaryPointsText(e.target.value)}
                placeholder={'1. temel ilke...\n2. kritik çıkarım...'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Anahtar Kavramlar (Her satıra "Kavram :: Açıklama" biçiminde, en fazla 12)
              </label>
              <textarea
                rows={4}
                value={keyTermsText}
                onChange={(e) => setKeyTermsText(e.target.value)}
                placeholder={'Arşimet İlkesi :: Taşan sıvının ağırlığı kaldırma kuvvetine eşittir.'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Önemli Formül / Temel Kural
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.keyFormula}
                  value={keyFormula}
                  onChange={(e) => setKeyFormula(e.target.value)}
                  placeholder="ör. F_k = V_batan · d_sıvı · g"
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ödev / Sonraki Ders Notu
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.homeworkNote}
                  value={homeworkNote}
                  onChange={(e) => setHomeworkNote(e.target.value)}
                  placeholder="ör. Sayfa 118-120 alıştırmaları"
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-11 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Kaydediliyor...' : 'Ders Özetini Kaydet'}</span>
              </button>
            </div>
          </form>
        ) : !activeModule ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4">
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {activeClass.name} İçin Ders Özeti Bulunmuyor
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Ders kazanımını, anahtar kavramları ve adım adım özet maddelerini oluşturarak akıllı tahtada sunabilirsiniz.
            </p>
            <button
              type="button"
              onClick={startNewModule}
              className="min-h-11 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Ders Özeti Oluştur</span>
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-8">
            {/* Stage Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeModule.className} · {activeModule.subject} · {formatTurkishDate(activeModule.dateStr)}
                </div>
                <h2
                  className={`font-bold tracking-tight text-slate-900 dark:text-white ${
                    largeBoardText ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {activeModule.title}
                </h2>
                {activeModule.objective && (
                  <p
                    className={`text-slate-600 dark:text-slate-300 leading-relaxed ${
                      largeBoardText ? 'text-lg' : 'text-base'
                    }`}
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">Kazanım: </span>
                    {activeModule.objective}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditModule(activeModule)}
                  className="min-h-10 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Düzenle</span>
                </button>
                <button
                  type="button"
                  onClick={() => onGoToQuestions(activeModule.id)}
                  className="min-h-10 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Ön Değerlendirmeye Geç</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Key Formula / Rule */}
            {activeModule.keyFormula && (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  Temel Bağıntı / Kural
                </div>
                <div
                  className={`font-mono font-semibold text-slate-900 dark:text-white tracking-wide ${
                    largeBoardText ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                  }`}
                >
                  {activeModule.keyFormula}
                </div>
              </div>
            )}

            {/* Summary Points (Progressive Reveal or Full View) */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ders Özeti Maddeleri
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStepByStep(!stepByStep);
                      setRevealedCount(1);
                    }}
                    className={`min-h-10 px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      stepByStep
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{stepByStep ? 'Adım Adım Modu Açık' : 'Adım Adım Göster'}</span>
                  </button>
                  {stepByStep && revealedCount < activeModule.summaryPoints.length && (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedCount((c) => Math.min(activeModule.summaryPoints.length, c + 1))
                      }
                      className="min-h-10 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Sonraki Maddeyi Aç</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {activeModule.summaryPoints.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Özet maddesi eklenmemiş.
                </p>
              ) : (
                <ol className="space-y-3">
                  {activeModule.summaryPoints.map((point, idx) => {
                    const isVisible = !stepByStep || idx < revealedCount;
                    if (!isVisible) return null;
                    return (
                      <li
                        key={`${idx}-${point.slice(0, 12)}`}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-start gap-3.5"
                      >
                        <span className="font-mono text-sm font-bold text-sky-700 dark:text-sky-400 tabular-nums pt-0.5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span
                          className={`text-slate-800 dark:text-slate-100 leading-relaxed ${
                            largeBoardText ? 'text-xl' : 'text-base'
                          }`}
                        >
                          {point}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Interactive Key Terms */}
            {activeModule.keyTerms.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Anahtar Kavramlar (Açıklamayı Görmek İçin Dokunun)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeModule.keyTerms.map((raw, idx) => {
                    const item = parseKeyTerm(raw);
                    const isOpen = openTermIdx === idx;
                    return (
                      <button
                        key={`${idx}-${item.term}`}
                        type="button"
                        onClick={() => setOpenTermIdx(isOpen ? null : idx)}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                          isOpen
                            ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-500'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {item.term}
                          </span>
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              isOpen ? 'text-sky-600 dark:text-sky-400' : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        </div>
                        {isOpen && item.definition && (
                          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                            {item.definition}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeModule.homeworkNote && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">Ödev / Hazırlık: </span>
                {activeModule.homeworkNote}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Control & Module Deck (35%) */}
      <div className="lg:col-span-4 space-y-6">
        {/* Smartboard Classroom Timer */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Tahta Süre Sayacı</span>
            </div>
            <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {formatTimer(timerSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="flex-1 min-h-11 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timerRunning ? 'Duraklat' : 'Başlat'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(300);
              }}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Sıfırla (5 dk)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[180, 300, 600].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(sec);
                }}
                className="min-h-9 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {sec / 60} dk
              </button>
            ))}
          </div>
        </div>

        {/* Saved Lesson Modules List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Kayıtlı Ders Özetleri ({classModules.length})
            </h3>
            <button
              type="button"
              onClick={startNewModule}
              className="min-h-10 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Ekle</span>
            </button>
          </div>

          {classModules.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bu sınıf için henüz kayıtlı ders özeti yok.
            </p>
          ) : (
            <div className="space-y-2">
              {classModules.map((mod) => {
                const isSelected = activeModule?.id === mod.id && mode === 'present';
                return (
                  <div
                    key={mod.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectModule(mod.id);
                        setMode('present');
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatTurkishDate(mod.dateStr)}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {mod.title}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteModule(mod.id)}
                      className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                      title="Özeti Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
