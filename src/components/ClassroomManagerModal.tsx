import { useRef, useState } from 'react';
import { Download, FolderUp, Plus, Trash2, Upload, Users, X } from 'lucide-react';
import { type Classroom, type Student, LIMITS } from '../types';

interface ClassroomManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  classrooms: Classroom[];
  activeClassId: string;
  students: Student[];
  storageMode: 'cloud' | 'local';
  onSelectClass: (classId: string) => void;
  onCreateClass: (input: { name: string; subject: string; academicYear: string }) => Promise<void>;
  onDeleteClass: (classId: string) => Promise<void>;
  onAddStudentsBulk: (
    classId: string,
    list: Array<{ studentNumber: string; fullName: string }>,
  ) => Promise<void>;
  onDeleteStudent: (classId: string, studentId: string) => Promise<void>;
  onExportBackup?: () => void;
  onImportBackup?: (file: File) => Promise<boolean>;
}

export function ClassroomManagerModal({
  isOpen,
  onClose,
  classrooms,
  activeClassId,
  students,
  storageMode,
  onSelectClass,
  onCreateClass,
  onDeleteClass,
  onAddStudentsBulk,
  onDeleteStudent,
  onExportBackup,
  onImportBackup,
}: ClassroomManagerModalProps) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [bulkText, setBulkText] = useState('');
  const [singleNumber, setSingleNumber] = useState('');
  const [singleName, setSingleName] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const activeClass = classrooms.find((c) => c.id === activeClassId) || null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) return;
    setIsBusy(true);
    setFeedback(null);
    try {
      await onCreateClass({
        name: name.trim(),
        subject: subject.trim(),
        academicYear: academicYear.trim() || '2026-2027',
      });
      setName('');
      setSubject('');
      setFeedback('Yeni sınıf oluşturuldu.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !singleName.trim()) return;
    setIsBusy(true);
    setFeedback(null);
    try {
      const nextNum = singleNumber.trim() || String(students.length + 1);
      await onAddStudentsBulk(activeClass.id, [
        { studentNumber: nextNum, fullName: singleName.trim() },
      ]);
      setSingleNumber('');
      setSingleName('');
      setFeedback('Öğrenci eklendi.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleBulkImport = async () => {
    if (!activeClass || !bulkText.trim()) return;
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: Array<{ studentNumber: string; fullName: string }> = [];
    let autoIdx = students.length + 1;

    for (const line of lines) {
      const match = line.match(/^(\d{1,8})[\s,;.\-\t]+(.+)$/);
      if (match) {
        parsed.push({
          studentNumber: match[1].trim(),
          fullName: match[2].trim(),
        });
      } else {
        parsed.push({
          studentNumber: String(autoIdx++),
          fullName: line,
        });
      }
    }

    if (parsed.length === 0) return;
    setIsBusy(true);
    setFeedback(null);
    try {
      await onAddStudentsBulk(activeClass.id, parsed);
      setBulkText('');
      setFeedback(`${parsed.length} öğrenci listeye eklendi.`);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Sınıf ve Öğrenci Yönetimi"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Sınıflar ve Öğrenci Listeleri
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Class List + Create Class */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Kayıtlı Sınıflar ({classrooms.length})
              </h3>
              {classrooms.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Henüz sınıf oluşturulmadı. Aşağıdan ilk sınıfınızı ekleyin.
                </p>
              ) : (
                <div className="space-y-2">
                  {classrooms.map((cls) => {
                    const isSelected = cls.id === activeClassId;
                    return (
                      <div
                        key={cls.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                          isSelected
                            ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-500'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectClass(cls.id)}
                          className="flex-1 text-left cursor-pointer min-w-0"
                        >
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {cls.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {cls.subject} · {cls.studentCount} öğrenci · {cls.academicYear}
                          </div>
                        </button>
                        {confirmDeleteClassId === cls.id ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setIsBusy(true);
                                try {
                                  await onDeleteClass(cls.id);
                                  setConfirmDeleteClassId(null);
                                } finally {
                                  setIsBusy(false);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-md bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Sil
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteClassId(null)}
                              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                            >
                              İptal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteClassId(cls.id)}
                            className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Sınıfı Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreate}
              className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Yeni Sınıf Ekle
              </h3>
              <div className="space-y-2.5">
                <input
                  type="text"
                  required
                  maxLength={LIMITS.className}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sınıf / Şube (ör. 10-B Anadolu)"
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <input
                  type="text"
                  required
                  maxLength={LIMITS.subject}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ders Adı (ör. Matematik, Tarih)"
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <input
                  type="text"
                  maxLength={LIMITS.academicYear}
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="Eğitim Yılı (ör. 2026-2027)"
                  className="w-full min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={isBusy}
                className="w-full min-h-11 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Sınıf Oluştur</span>
              </button>
            </form>

            {storageMode === 'local' && (onExportBackup || onImportBackup) && (
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Yerel Veri Yedeği (Tahta Transferi)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tüm sınıfları, yoklama arşivini ve ders özetlerini JSON olarak yedekleyip başka bir tahtaya aktarabilirsiniz.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {onExportBackup && (
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="min-h-10 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Yedek İndir</span>
                    </button>
                  )}
                  {onImportBackup && (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const ok = await onImportBackup(file);
                          setFeedback(
                            ok
                              ? 'Yedek dosyası başarıyla yüklendi.'
                              : 'Geçersiz yedek dosyası.',
                          );
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-10 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FolderUp className="w-3.5 h-3.5" />
                        <span>Yedek Yükle</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Student Roster & Bulk Import */}
          <div className="lg:col-span-7 space-y-6 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-8">
            {feedback && (
              <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200">
                {feedback}
              </div>
            )}

            {!activeClass ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                Öğrenci listesini düzenlemek için soldan bir sınıf seçin veya yeni sınıf oluşturun.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {activeClass.name} — Öğrenci Listesi
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {activeClass.subject} · Kayıtlı {students.length} öğrenci (maks. 100)
                    </p>
                  </div>
                </div>

                {/* Single student quick add */}
                <form onSubmit={handleSingleStudent} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    maxLength={LIMITS.studentNumber}
                    value={singleNumber}
                    onChange={(e) => setSingleNumber(e.target.value)}
                    placeholder="Okul No"
                    className="sm:w-28 min-h-11 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.fullName}
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder="Öğrenci Adı Soyadı"
                    className="flex-1 min-h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="min-h-11 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Öğrenci Ekle
                  </button>
                </form>

                {/* Bulk paste */}
                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Excel / e-Okul Listesinden Toplu Yapıştır (Her satıra bir öğrenci: örn. "104 Elif Naz Demir")
                  </label>
                  <textarea
                    rows={3}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={'104 Elif Naz Demir\n112 Kerem Yılmaz\n118 Zeynep Kaya'}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    disabled={isBusy || !bulkText.trim()}
                    onClick={() => void handleBulkImport()}
                    className="min-h-10 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Toplu Listeyi İçe Aktar</span>
                  </button>
                </div>

                {/* Student table */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                    {students.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        Bu sınıfta henüz öğrenci yok.
                      </div>
                    ) : (
                      students.map((stu) => (
                        <div
                          key={stu.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums w-14 shrink-0">
                              {stu.studentNumber}
                            </span>
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {stu.fullName}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setIsBusy(true);
                              try {
                                await onDeleteStudent(activeClass.id, stu.id);
                              } finally {
                                setIsBusy(false);
                              }
                            }}
                            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Öğrenciyi Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
