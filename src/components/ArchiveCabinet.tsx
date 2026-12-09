import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Clock,
  Download,
  Edit3,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  type AttendanceEntry,
  type AttendanceFile,
  type AttendanceStatus,
  type Classroom,
  ATTENDANCE_STATUS_META,
  formatTurkishDate,
} from '../types';

interface ArchiveCabinetProps {
  classrooms: Classroom[];
  attendanceFiles: AttendanceFile[];
  selectedClassFilter: string;
  onChangeClassFilter: (classId: string) => void;
  onLoadEntries: (fileId: string) => Promise<AttendanceEntry[]>;
  onEditFile: (file: AttendanceFile) => void;
  onDeleteFile: (fileId: string) => Promise<void>;
}

export function ArchiveCabinet({
  classrooms,
  attendanceFiles,
  selectedClassFilter,
  onChangeClassFilter,
  onLoadEntries,
  onEditFile,
  onDeleteFile,
}: ArchiveCabinetProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [isLoadingEntries, setIsLoadingEntries] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase('tr');
    return attendanceFiles.filter((file) => {
      if (selectedClassFilter !== 'all' && file.classId !== selectedClassFilter) {
        return false;
      }
      if (!q) return true;
      return (
        file.className.toLocaleLowerCase('tr').includes(q) ||
        file.subject.toLocaleLowerCase('tr').includes(q) ||
        file.lessonTopic.toLocaleLowerCase('tr').includes(q) ||
        file.dateStr.includes(q) ||
        file.absentSummary.some((n) => n.toLocaleLowerCase('tr').includes(q))
      );
    });
  }, [attendanceFiles, selectedClassFilter, searchTerm]);

  const selectedFile = useMemo(() => {
    if (!selectedFileId) return filteredFiles[0] || null;
    return filteredFiles.find((f) => f.id === selectedFileId) || filteredFiles[0] || null;
  }, [filteredFiles, selectedFileId]);

  useEffect(() => {
    if (!selectedFile) {
      setEntries([]);
      return;
    }
    let cancelled = false;
    setIsLoadingEntries(true);
    void onLoadEntries(selectedFile.id)
      .then((res) => {
        if (!cancelled) setEntries(res);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingEntries(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFile?.id, onLoadEntries]);

  const handleExportCsv = () => {
    if (!selectedFile) return;
    const headers = ['Okul No', 'Ad Soyad', 'Durum', 'Not', 'Sınıf', 'Tarih', 'Ders Saati', 'Konu'];
    const rows = entries.map((e) => [
      e.studentNumber,
      e.fullName,
      ATTENDANCE_STATUS_META[e.status].label,
      e.note,
      selectedFile.className,
      selectedFile.dateStr,
      `${selectedFile.lessonPeriod}. Ders`,
      selectedFile.lessonTopic,
    ]);

    const escapeCell = (cell: string) => `"${cell.replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map((v) => escapeCell(String(v))).join(';')).join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yoklama_${selectedFile.className.replace(/\s+/g, '_')}_${selectedFile.dateStr}_ders${selectedFile.lessonPeriod}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderStatusBadge = (st: AttendanceStatus) => {
    const meta = ATTENDANCE_STATUS_META[st];
    const icon =
      st === 'present' ? (
        <Check className="w-4 h-4 shrink-0" />
      ) : st === 'absent' ? (
        <X className="w-4 h-4 shrink-0" />
      ) : st === 'late' ? (
        <Clock className="w-4 h-4 shrink-0" />
      ) : (
        <ShieldCheck className="w-4 h-4 shrink-0" />
      );
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${meta.colorClass}`}>
        {icon}
        <span>{meta.label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeClassFilter('all')}
            className={`px-3.5 py-2 min-h-10 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              selectedClassFilter === 'all'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Tüm Sınıflar ({attendanceFiles.length})
          </button>
          {classrooms.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => onChangeClassFilter(cls.id)}
              className={`px-3.5 py-2 min-h-10 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedClassFilter === cls.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>

        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tarih, konu veya devamsız ara..."
            className="w-full min-h-11 pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {filteredFiles.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Archive className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Arşivde Eşleşen Yoklama Dosyası Yok
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Yoklama sekmesinden günlük yoklamanızı alıp “Yoklamayı Dosyala ve Kaydet” butonuna bastığınızda kayıtlar burada tarih sırasıyla arşivlenir.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Filed Attendance List */}
          <div className="no-print lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Dosyalanmış Yoklamalar ({filteredFiles.length})
              </span>
            </div>
            <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
              {filteredFiles.map((file) => {
                const isSelected = selectedFile?.id === file.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedFileId(file.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-sky-50/80 dark:bg-sky-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {formatTurkishDate(file.dateStr)} · {file.lessonPeriod}. Ders
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {file.presentCount}/{file.totalCount} Var
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {file.className} — {file.subject}
                    </div>
                    {file.lessonTopic && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        Konu: {file.lessonTopic}
                      </div>
                    )}
                    {file.absentSummary.length > 0 && (
                      <div className="text-xs text-rose-700 dark:text-rose-300 truncate">
                        Yok: {file.absentSummary.join(', ')}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Selected Attendance Dossier */}
          {selectedFile && (
            <div className="lg:col-span-7 print-only-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatTurkishDate(selectedFile.dateStr)} · {selectedFile.lessonPeriod}. Ders · {selectedFile.subject}
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {selectedFile.className} Yoklama Fişi
                  </h3>
                  {selectedFile.lessonTopic && (
                    <p className="text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">İşlenen Konu:</span> {selectedFile.lessonTopic}
                    </p>
                  )}
                  {selectedFile.generalNote && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Not: {selectedFile.generalNote}
                    </p>
                  )}
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditFile(selectedFile)}
                    className="min-h-10 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Düzenle</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={entries.length === 0}
                    className="min-h-10 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV İndir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-10 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Yazdır</span>
                  </button>

                  {confirmDeleteId === selectedFile.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={async () => {
                          setIsDeleting(true);
                          try {
                            await onDeleteFile(selectedFile.id);
                            setConfirmDeleteId(null);
                            setSelectedFileId(null);
                          } finally {
                            setIsDeleting(false);
                          }
                        }}
                        className="min-h-10 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Silmeyi Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedFile.id)}
                      className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                      title="Dosyayı Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Summary Strip inside dossier */}
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Toplam</div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {selectedFile.totalCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-emerald-700 dark:text-emerald-400">Var</div>
                  <div className="text-xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {selectedFile.presentCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-rose-700 dark:text-rose-400">Yok</div>
                  <div className="text-xl font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                    {selectedFile.absentCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-amber-700 dark:text-amber-400">Geç / İzinli</div>
                  <div className="text-xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    {selectedFile.lateCount + selectedFile.excusedCount}
                  </div>
                </div>
              </div>

              {/* Entries Table */}
              {isLoadingEntries ? (
                <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Öğrenci yoklama kayıtları yükleniyor...
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4 w-20">No</th>
                        <th className="py-3 px-4">Öğrenci</th>
                        <th className="py-3 px-4 w-28">Durum</th>
                        <th className="py-3 px-4">Not</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                      {entries.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {entry.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                            {entry.fullName}
                          </td>
                          <td className="py-2.5 px-4">{renderStatusBadge(entry.status)}</td>
                          <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                            {entry.note || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
