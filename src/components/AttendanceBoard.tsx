import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  FileCheck2,
  FolderPlus,
  MessageSquare,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  type AttendanceEntry,
  type AttendanceFile,
  type AttendanceStatus,
  type Classroom,
  type Student,
  ATTENDANCE_STATUS_META,
  LIMITS,
  formatTurkishDate,
} from '../types';

interface AttendanceBoardProps {
  activeClass: Classroom | null;
  students: Student[];
  dateStr: string;
  lessonPeriod: number;
  existingFile: AttendanceFile | null;
  existingEntries: AttendanceEntry[];
  largeBoardText: boolean;
  isSaving: boolean;
  onSaveAttendance: (
    payload: {
      lessonTopic: string;
      generalNote: string;
      statusMap: Record<string, AttendanceStatus>;
      noteMap: Record<string, string>;
    },
    existingFileId?: string,
  ) => Promise<void>;
  onOpenClassManager: () => void;
  onGoToArchive: () => void;
}

const STATUS_ORDER: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

export function AttendanceBoard({
  activeClass,
  students,
  dateStr,
  lessonPeriod,
  existingFile,
  existingEntries,
  largeBoardText,
  isSaving,
  onSaveAttendance,
  onOpenClassManager,
  onGoToArchive,
}: AttendanceBoardProps) {
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [lessonTopic, setLessonTopic] = useState('');
  const [generalNote, setGeneralNote] = useState('');
  const [editingNoteStudentId, setEditingNoteStudentId] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    const nextStatus: Record<string, AttendanceStatus> = {};
    const nextNotes: Record<string, string> = {};

    const entryByStudentId = new Map(existingEntries.map((e) => [e.studentId, e]));
    for (const s of students) {
      const found = entryByStudentId.get(s.id);
      nextStatus[s.id] = found ? found.status : 'present';
      nextNotes[s.id] = found ? found.note : '';
    }

    setStatusMap(nextStatus);
    setNoteMap(nextNotes);
    setLessonTopic(existingFile?.lessonTopic ?? '');
    setGeneralNote(existingFile?.generalNote ?? '');
    setSavedBanner(null);
  }, [activeClass?.id, dateStr, lessonPeriod, students, existingFile, existingEntries]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const s of students) {
      const st = statusMap[s.id] ?? 'present';
      if (st === 'present') present++;
      else if (st === 'absent') absent++;
      else if (st === 'late') late++;
      else if (st === 'excused') excused++;
    }
    return {
      total: students.length,
      present,
      absent,
      late,
      excused,
    };
  }, [students, statusMap]);

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const s of students) {
      next[s.id] = 'present';
    }
    setStatusMap(next);
  };

  const handleSave = async () => {
    if (!activeClass || students.length === 0) return;
    await onSaveAttendance(
      {
        lessonTopic,
        generalNote,
        statusMap,
        noteMap,
      },
      existingFile?.id,
    );
    setSavedBanner(
      `${activeClass.name} · ${formatTurkishDate(dateStr)} · ${lessonPeriod}. Ders yoklaması başarıyla dosyalandı.`,
    );
  };

  const renderStatusIcon = (st: AttendanceStatus) => {
    if (st === 'present') return <Check className="w-4 h-4 shrink-0" />;
    if (st === 'absent') return <X className="w-4 h-4 shrink-0" />;
    if (st === 'late') return <Clock className="w-4 h-4 shrink-0" />;
    return <ShieldCheck className="w-4 h-4 shrink-0" />;
  };

  if (!activeClass) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
        <Users className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Henüz Bir Sınıf Seçilmedi
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Yoklama almak için önce bir sınıf oluşturun ve öğrenci listesini ekleyin.
        </p>
        <button
          type="button"
          onClick={onOpenClassManager}
          className="min-h-11 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Sınıf ve Öğrenci Ekle</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Toplam Öğrenci
            </div>
            <div className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {counts.total}
            </div>
          </div>
          <Users className="w-6 h-6 text-slate-400" />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Var (Mevcut)
            </div>
            <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
              {counts.present}
            </div>
          </div>
          <Check className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-rose-700 dark:text-rose-400">
              Yok (Devamsız)
            </div>
            <div className="text-3xl font-bold text-rose-700 dark:text-rose-300 tabular-nums mt-1">
              {counts.absent}
            </div>
          </div>
          <X className="w-6 h-6 text-rose-600 dark:text-rose-400" />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Geç / İzinli
            </div>
            <div className="text-3xl font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-1">
              {counts.late + counts.excused}
            </div>
          </div>
          <Clock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
        </div>
      </div>

      {/* Lesson Metadata & Quick Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{activeClass.name}</span>
              <span aria-hidden="true">·</span>
              <span>{activeClass.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTurkishDate(dateStr)}</span>
              <span aria-hidden="true">·</span>
              <span>{lessonPeriod}. Ders</span>
              {existingFile && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    Bu saat için kayıt dosyalanmış (Düzenleme Modu)
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Günlük Tahta Yoklaması
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewLayout('grid')}
                className={`px-3 py-1.5 min-h-9 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewLayout === 'grid'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Tahta Kartları
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('list')}
                className={`px-3 py-1.5 min-h-9 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewLayout === 'list'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Liste Görünümü
              </button>
            </div>

            <button
              type="button"
              onClick={markAllPresent}
              className="min-h-11 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Tümünü Var İşaretle</span>
            </button>

            <button
              type="button"
              onClick={onOpenClassManager}
              className="min-h-11 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Listeyi Düzenle</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              İşlenen Ders Konusu (Dosya Etiketi)
            </label>
            <input
              type="text"
              maxLength={LIMITS.lessonTopic}
              value={lessonTopic}
              onChange={(e) => setLessonTopic(e.target.value)}
              placeholder="ör. Kaldırma Kuvveti ve Arşimet İlkesi"
              className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Ders / Yoklama Notu (İsteğe Bağlı)
            </label>
            <input
              type="text"
              maxLength={LIMITS.generalNote}
              value={generalNote}
              onChange={(e) => setGeneralNote(e.target.value)}
              placeholder="ör. Ödev kontrolü yapıldı, veli bilgilendirildi."
              className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
      </div>

      {savedBanner && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-900 dark:text-emerald-200">
            <FileCheck2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{savedBanner}</span>
          </div>
          <button
            type="button"
            onClick={onGoToArchive}
            className="min-h-10 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            Dosya Arşivinde Gör
          </button>
        </div>
      )}

      {/* Student Attendance Roster */}
      {students.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            {activeClass.name} sınıfında henüz öğrenci kayıtlı değil.
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tek tek veya e-Okul/Excel listenizi topluca yapıştırarak öğrencileri ekleyin.
          </p>
          <button
            type="button"
            onClick={onOpenClassManager}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
          >
            Öğrenci Listesi Ekle
          </button>
        </div>
      ) : (
        <div
          className={
            viewLayout === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden'
          }
        >
          {students.map((student) => {
            const currentStatus = statusMap[student.id] ?? 'present';
            const studentNote = noteMap[student.id] ?? '';
            const isNoteOpen = editingNoteStudentId === student.id;

            return (
              <div
                key={student.id}
                className={
                  viewLayout === 'grid'
                    ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 transition-colors'
                    : 'p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3'
                }
              >
                <div className="flex items-center justify-between gap-3 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums w-12 shrink-0">
                      {student.studentNumber}
                    </span>
                    <span
                      className={`font-semibold text-slate-900 dark:text-white truncate ${
                        largeBoardText ? 'text-xl' : 'text-base'
                      }`}
                    >
                      {student.fullName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setEditingNoteStudentId(isNoteOpen ? null : student.id)
                    }
                    className={`min-h-10 min-w-10 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                      studentNote
                        ? 'border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title="Öğrenciye Not Ekle"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{studentNote ? 'Not Var' : 'Not'}</span>
                  </button>
                </div>

                {/* 4 Big Smartboard Touch Status Buttons */}
                <div className="grid grid-cols-4 gap-2 shrink-0">
                  {STATUS_ORDER.map((st) => {
                    const meta = ATTENDANCE_STATUS_META[st];
                    const isActive = currentStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          setStatusMap((prev) => ({ ...prev, [student.id]: st }))
                        }
                        className={`min-h-11 px-3 py-2 rounded-lg border text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all duration-100 whitespace-nowrap cursor-pointer ${
                          isActive
                            ? meta.activeBg
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {renderStatusIcon(st)}
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>

                {(isNoteOpen || studentNote) && (
                  <div className={viewLayout === 'list' ? 'lg:w-64' : ''}>
                    <input
                      type="text"
                      maxLength={LIMITS.entryNote}
                      value={studentNote}
                      onChange={(e) =>
                        setNoteMap((prev) => ({
                          ...prev,
                          [student.id]: e.target.value,
                        }))
                      }
                      placeholder="Açıklama (ör. Raporlu, 10 dk geç)"
                      className="w-full min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Primary Archive Action Footer */}
      {students.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-white">
              Özet:
            </span>{' '}
            {counts.present} Var · {counts.absent} Yok · {counts.late} Geç · {counts.excused} İzinli
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave()}
            className="min-h-12 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-base font-semibold inline-flex items-center gap-2.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileCheck2 className="w-5 h-5" />
            <span>
              {isSaving
                ? 'Dosyalanıyor...'
                : existingFile
                  ? 'Yoklama Dosyasını Güncelle'
                  : 'Yoklamayı Dosyala ve Kaydet'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
