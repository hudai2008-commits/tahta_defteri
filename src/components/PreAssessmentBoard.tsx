import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  type AssessmentQuestion,
  type ClassOutcome,
  type Classroom,
  type LessonModule,
  type QuestionType,
  LIMITS,
} from '../types';

interface PreAssessmentBoardProps {
  activeClass: Classroom | null;
  modules: LessonModule[];
  activeModuleId: string | null;
  questions: AssessmentQuestion[];
  isLoadingQuestions: boolean;
  largeBoardText: boolean;
  onSelectModule: (moduleId: string) => void;
  onSaveQuestion: (
    moduleId: string,
    payload: Omit<AssessmentQuestion, 'id' | 'ownerId' | 'moduleId'>,
    existingQuestionId?: string,
  ) => Promise<void>;
  onUpdateOutcome: (moduleId: string, questionId: string, outcome: ClassOutcome) => Promise<void>;
  onDeleteQuestion: (moduleId: string, questionId: string) => Promise<void>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function PreAssessmentBoard({
  activeClass,
  modules,
  activeModuleId,
  questions,
  isLoadingQuestions,
  largeBoardText,
  onSelectModule,
  onSaveQuestion,
  onUpdateOutcome,
  onDeleteQuestion,
}: PreAssessmentBoardProps) {
  const [viewMode, setViewMode] = useState<'board' | 'manage'>('board');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);

  // Editor state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [prompt, setPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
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
    setCurrentIdx(0);
    setSelectedOptionIdx(null);
    setShowAnswer(false);
  }, [activeModule?.id]);

  useEffect(() => {
    setSelectedOptionIdx(null);
    setShowAnswer(false);
  }, [currentIdx]);

  const currentQuestion = questions[currentIdx] || null;

  const masteredCount = questions.filter((q) => q.classOutcome === 'mastered').length;
  const reviewCount = questions.filter((q) => q.classOutcome === 'review_needed').length;

  const resetForm = () => {
    setEditingId(undefined);
    setQType('mcq');
    setPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectIndex(0);
    setExplanation('');
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule || !prompt.trim()) return;

    let options: string[] = [];
    let finalCorrect = correctIndex;
    if (qType === 'tf') {
      options = ['Doğru', 'Yanlış'];
      finalCorrect = correctIndex === 1 ? 1 : 0;
    } else if (qType === 'mcq') {
      options = [optA, optB, optC, optD].map((s) => s.trim()).filter(Boolean);
      if (options.length < 2) return;
      finalCorrect = Math.min(options.length - 1, Math.max(0, correctIndex));
    } else {
      options = [];
      finalCorrect = -1;
    }

    setIsSaving(true);
    try {
      await onSaveQuestion(
        activeModule.id,
        {
          order: editingId
            ? questions.find((q) => q.id === editingId)?.order ?? questions.length
            : questions.length,
          questionType: qType,
          prompt: prompt.trim(),
          options,
          correctIndex: finalCorrect,
          explanation: explanation.trim(),
          classOutcome: 'unanswered',
        },
        editingId,
      );
      resetForm();
      setViewMode('board');
    } finally {
      setIsSaving(false);
    }
  };

  if (!activeModule) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
        <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Ön Değerlendirme İçin Ders Modülü Gerekli
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Önce “Ders Özeti” sekmesinden bir ders modülü oluşturun; ardından o derse ait ön değerlendirme sorularını burada sunabilirsiniz.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Module Switcher & Mode Switch */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Ders Konusu:
          </label>
          <select
            value={activeModule.id}
            onChange={(e) => onSelectModule(e.target.value)}
            className="min-h-11 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {(classModules.length > 0 ? classModules : modules).map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.className} — {mod.title}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {questions.length} Soru · {masteredCount} Anlaşıldı · {reviewCount} Tekrar Gerekli
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`px-4 py-2 min-h-10 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'board'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Tahta Sunumu
          </button>
          <button
            type="button"
            onClick={() => setViewMode('manage')}
            className={`px-4 py-2 min-h-10 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'manage'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Soru Ekle / Düzenle
          </button>
        </div>
      </div>

      {viewMode === 'manage' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add/Edit Question Form */}
          <form
            onSubmit={handleSaveQuestion}
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingId ? 'Soruyu Güncelle' : 'Yeni Ön Değerlendirme Sorusu Ekle'}
            </h3>

            <div className="flex items-center gap-2">
              {(
                [
                  { id: 'mcq', label: 'Çoktan Seçmeli' },
                  { id: 'tf', label: 'Doğru / Yanlış' },
                  { id: 'open', label: 'Açık Uçlu' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setQType(t.id);
                    setCorrectIndex(0);
                  }}
                  className={`min-h-10 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    qType === t.id
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Soru Metni *
              </label>
              <textarea
                rows={3}
                required
                maxLength={LIMITS.questionPrompt}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Sınıf tahtasında sorulacak ön değerlendirme sorusu..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {qType === 'mcq' && (
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Seçenekler ve Doğru Cevap
                </label>
                {[
                  { val: optA, set: setOptA, idx: 0 },
                  { val: optB, set: setOptB, idx: 1 },
                  { val: optC, set: setOptC, idx: 2 },
                  { val: optD, set: setOptD, idx: 3 },
                ].map((item) => (
                  <div key={item.idx} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCorrectIndex(item.idx)}
                      className={`min-h-11 px-3 rounded-lg border text-xs font-bold shrink-0 cursor-pointer ${
                        correctIndex === item.idx
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                      title="Doğru seçenek olarak işaretle"
                    >
                      {OPTION_LETTERS[item.idx]} {correctIndex === item.idx ? '✓' : ''}
                    </button>
                    <input
                      type="text"
                      required={item.idx < 2}
                      maxLength={LIMITS.optionMaxLen}
                      value={item.val}
                      onChange={(e) => item.set(e.target.value)}
                      placeholder={`${OPTION_LETTERS[item.idx]} seçeneği${item.idx >= 2 ? ' (isteğe bağlı)' : ''}`}
                      className="flex-1 min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                ))}
              </div>
            )}

            {qType === 'tf' && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Doğru Cevap:
                </span>
                {['Doğru', 'Yanlış'].map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setCorrectIndex(idx)}
                    className={`min-h-10 px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      correctIndex === idx
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Çözüm / Öğretmen Açıklaması (Cevap açıldığında tahtada görünür)
              </label>
              <textarea
                rows={2}
                maxLength={LIMITS.explanation}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Kısa çözüm açıklaması..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-11 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
                >
                  İptal
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-11 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Kaydediliyor...' : editingId ? 'Güncelle' : 'Soruyu Kaydet'}</span>
              </button>
            </div>
          </form>

          {/* Existing Questions List */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Bu Dersteki Sorular ({questions.length})
            </h3>
            {questions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Henüz soru eklenmemiş.
              </p>
            ) : (
              <div className="space-y-2.5">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(q.id);
                        setQType(q.questionType);
                        setPrompt(q.prompt);
                        setOptA(q.options[0] ?? '');
                        setOptB(q.options[1] ?? '');
                        setOptC(q.options[2] ?? '');
                        setOptD(q.options[3] ?? '');
                        setCorrectIndex(q.correctIndex);
                        setExplanation(q.explanation);
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        Soru {idx + 1} · {q.questionType === 'mcq' ? 'Çoktan Seçmeli' : q.questionType === 'tf' ? 'Doğru/Yanlış' : 'Açık Uçlu'}
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white line-clamp-2">
                        {q.prompt}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteQuestion(activeModule.id, q.id)}
                      className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                      title="Soruyu Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : isLoadingQuestions ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Ön değerlendirme soruları yükleniyor...
        </div>
      ) : !currentQuestion ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4">
          <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Bu Ders İçin Henüz Soru Eklenmemiş
          </h3>
          <button
            type="button"
            onClick={() => setViewMode('manage')}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>İlk Soruyu Ekle</span>
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8">
          {/* Question Progress & Stepper */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {questions.map((q, idx) => {
                const isActive = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`min-h-11 min-w-11 px-3 rounded-xl font-mono text-sm font-bold tabular-nums border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : q.classOutcome === 'mastered'
                          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                          : q.classOutcome === 'review_needed'
                            ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="text-sm font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              Soru {currentIdx + 1} / {questions.length}
            </div>
          </div>

          {/* Question Prompt */}
          <div className="space-y-2">
            <h2
              className={`font-bold text-slate-900 dark:text-white leading-snug ${
                largeBoardText ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {currentQuestion.prompt}
            </h2>
          </div>

          {/* Options Grid */}
          {currentQuestion.options.length > 0 && (
            <div
              className={`grid gap-4 ${
                currentQuestion.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOptionIdx === idx;
                const isCorrect = idx === currentQuestion.correctIndex;

                let cardStyle =
                  'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-900 dark:text-white';
                if (showAnswer) {
                  if (isCorrect) {
                    cardStyle =
                      'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100';
                  } else if (isSelected && !isCorrect) {
                    cardStyle =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100';
                  }
                } else if (isSelected) {
                  cardStyle =
                    'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100';
                }

                return (
                  <button
                    key={`${idx}-${opt}`}
                    type="button"
                    onClick={() => setSelectedOptionIdx(idx)}
                    className={`min-h-16 p-5 rounded-2xl border-2 text-left flex items-center justify-between gap-4 transition-all cursor-pointer ${cardStyle}`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-base font-bold w-9 h-9 rounded-lg border border-current/25 flex items-center justify-center shrink-0">
                        {currentQuestion.questionType === 'tf'
                          ? idx === 0
                            ? 'D'
                            : 'Y'
                          : OPTION_LETTERS[idx]}
                      </span>
                      <span
                        className={`font-semibold leading-snug ${
                          largeBoardText ? 'text-xl' : 'text-base sm:text-lg'
                        }`}
                      >
                        {opt}
                      </span>
                    </div>

                    {showAnswer && isCorrect && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Doğru Cevap</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Answer Reveal & Explanation */}
          {showAnswer && (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Çözüm ve Değerlendirme Açıklaması
              </div>
              <p
                className={`text-slate-800 dark:text-slate-200 leading-relaxed ${
                  largeBoardText ? 'text-lg' : 'text-base'
                }`}
              >
                {currentQuestion.explanation || 'Açıklama eklenmemiş.'}
              </p>
            </div>
          )}

          {/* Bottom Controls: Reveal Answer + Class Outcome + Next/Prev */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowAnswer((s) => !s)}
                className="min-h-12 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {showAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{showAnswer ? 'Cevabı Gizle' : 'Cevabı ve Açıklamayı Göster'}</span>
              </button>

              <div className="flex items-center gap-1.5 pl-2">
                <button
                  type="button"
                  onClick={() =>
                    void onUpdateOutcome(activeModule.id, currentQuestion.id, 'mastered')
                  }
                  className={`min-h-11 px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    currentQuestion.classOutcome === 'mastered'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Sınıf Anladı</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void onUpdateOutcome(activeModule.id, currentQuestion.id, 'review_needed')
                  }
                  className={`min-h-11 px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    currentQuestion.classOutcome === 'review_needed'
                      ? 'bg-amber-500 border-amber-500 text-slate-950'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <AlertCircle className="w-4 h-4" />
                  <span>Tekrar Gerekli</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-12 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Önceki</span>
              </button>
              <button
                type="button"
                disabled={currentIdx >= questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="min-h-12 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 disabled:opacity-40 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Sonraki</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
