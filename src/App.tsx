import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Sparkles,
  Sun,
  Type,
  Users,
} from 'lucide-react';
import { ArchiveCabinet } from './components/ArchiveCabinet';
import { AttendanceBoard } from './components/AttendanceBoard';
import { ClassroomManagerModal } from './components/ClassroomManagerModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LessonSummaryBoard } from './components/LessonSummaryBoard';
import { PreAssessmentBoard } from './components/PreAssessmentBoard';
import { SignInScreen } from './components/SignInScreen';
import { auth, googleProvider } from './firebase';
import {
  addStudentsBulk,
  createClassroom,
  deleteAssessmentQuestion,
  deleteAttendanceFile,
  deleteClassroom,
  deleteLessonModule,
  deleteStudent,
  ensureTeacherProfile,
  fetchAttendanceEntries,
  fetchAttendanceFiles,
  fetchClassrooms,
  fetchLessonModules,
  fetchModuleQuestions,
  fetchStudents,
  saveAssessmentQuestion,
  saveAttendanceFileWithEntries,
  saveLessonModule,
  seedSampleClassroomData,
  updateQuestionOutcome,
} from './services/firestoreService';
import {
  type AssessmentQuestion,
  type AttendanceEntry,
  type AttendanceFile,
  type AttendanceStatus,
  type ClassOutcome,
  type Classroom,
  type LessonModule,
  type Student,
  type TabId,
  type TeacherProfile,
  getTodayDateStr,
} from './types';

function WorkspaceApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeClassId, setActiveClassId] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceFiles, setAttendanceFiles] = useState<AttendanceFile[]>([]);
  const [lessonModules, setLessonModules] = useState<LessonModule[]>([]);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [moduleQuestions, setModuleQuestions] = useState<AssessmentQuestion[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>('yoklama');
  const [dateStr, setDateStr] = useState<string>(getTodayDateStr());
  const [lessonPeriod, setLessonPeriod] = useState<number>(1);
  const [archiveClassFilter, setArchiveClassFilter] = useState<string>('all');

  const [existingEntriesForSlot, setExistingEntriesForSlot] = useState<AttendanceEntry[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);

  // Smartboard display controls
  const [darkBoard, setDarkBoard] = useState(false);
  const [largeBoardText, setLargeBoardText] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkBoard) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkBoard]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadWorkspaceData = useCallback(async (uid: string, currentUser: User) => {
    setIsInitialLoading(true);
    try {
      const [prof, clsList, files, mods] = await Promise.all([
        ensureTeacherProfile(currentUser),
        fetchClassrooms(uid),
        fetchAttendanceFiles(uid),
        fetchLessonModules(uid),
      ]);
      setProfile(prof);
      setClassrooms(clsList);
      setAttendanceFiles(files);
      setLessonModules(mods);

      setActiveClassId((prev) => {
        if (prev && clsList.some((c) => c.id === prev)) return prev;
        return clsList[0]?.id ?? '';
      });
      setActiveModuleId((prev) => {
        if (prev && mods.some((m) => m.id === prev)) return prev;
        return mods[0]?.id ?? null;
      });
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setProfile(null);
      setClassrooms([]);
      setStudents([]);
      setAttendanceFiles([]);
      setLessonModules([]);
      return;
    }
    void loadWorkspaceData(user.uid, user);
  }, [authReady, user, loadWorkspaceData]);

  // Load students when activeClassId changes
  useEffect(() => {
    if (!user || !activeClassId) {
      setStudents([]);
      return;
    }
    let cancelled = false;
    void fetchStudents(user.uid, activeClassId).then((list) => {
      if (!cancelled) setStudents(list);
    });
    return () => {
      cancelled = true;
    };
  }, [user, activeClassId]);

  const activeClass = useMemo(
    () => classrooms.find((c) => c.id === activeClassId) || null,
    [classrooms, activeClassId],
  );

  // Match existing attendance file for (activeClassId, dateStr, lessonPeriod)
  const existingFileForSlot = useMemo(() => {
    if (!activeClassId) return null;
    return (
      attendanceFiles.find(
        (f) =>
          f.classId === activeClassId &&
          f.dateStr === dateStr &&
          f.lessonPeriod === lessonPeriod,
      ) || null
    );
  }, [attendanceFiles, activeClassId, dateStr, lessonPeriod]);

  useEffect(() => {
    if (!user || !existingFileForSlot) {
      setExistingEntriesForSlot([]);
      return;
    }
    let cancelled = false;
    void fetchAttendanceEntries(user.uid, existingFileForSlot.id).then((list) => {
      if (!cancelled) setExistingEntriesForSlot(list);
    });
    return () => {
      cancelled = true;
    };
  }, [user, existingFileForSlot?.id]);

  // Load questions for activeModuleId
  useEffect(() => {
    if (!user || !activeModuleId) {
      setModuleQuestions([]);
      return;
    }
    let cancelled = false;
    setIsLoadingQuestions(true);
    void fetchModuleQuestions(user.uid, activeModuleId)
      .then((list) => {
        if (!cancelled) setModuleQuestions(list);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingQuestions(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, activeModuleId]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Giriş yapılamadı.';
      setAuthError(
        msg.includes('popup-closed')
          ? 'Giriş penceresi kapatıldı. Devam etmek için tekrar deneyin.'
          : msg,
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSeedSample = async () => {
    if (!user || isSeeding) return;
    setIsSeeding(true);
    try {
      const newClassId = await seedSampleClassroomData(user.uid);
      await loadWorkspaceData(user.uid, user);
      setActiveClassId(newClassId);
    } finally {
      setIsSeeding(false);
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if iframe restricts fullscreen
    }
  };

  const handleSaveAttendance = async (
    payload: {
      lessonTopic: string;
      generalNote: string;
      statusMap: Record<string, AttendanceStatus>;
      noteMap: Record<string, string>;
    },
    existingFileId?: string,
  ) => {
    if (!user || !activeClass) return;
    setIsSavingAttendance(true);
    try {
      let presentCount = 0;
      let absentCount = 0;
      let lateCount = 0;
      let excusedCount = 0;
      const absentSummary: string[] = [];

      const entriesInput = students.map((s) => {
        const st = payload.statusMap[s.id] ?? 'present';
        if (st === 'present') presentCount++;
        else if (st === 'absent') {
          absentCount++;
          absentSummary.push(`${s.studentNumber} ${s.fullName}`);
        } else if (st === 'late') lateCount++;
        else if (st === 'excused') excusedCount++;

        return {
          studentId: s.id,
          studentNumber: s.studentNumber,
          fullName: s.fullName,
          status: st,
          note: payload.noteMap[s.id] ?? '',
        };
      });

      const existingEntryIds = new Set(existingEntriesForSlot.map((e) => e.studentId));
      const savedFile = await saveAttendanceFileWithEntries(
        user.uid,
        {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeClass.subject,
          dateStr,
          lessonPeriod,
          lessonTopic: payload.lessonTopic,
          generalNote: payload.generalNote,
          totalCount: students.length,
          presentCount,
          absentCount,
          lateCount,
          excusedCount,
          absentSummary,
          status: 'archived',
        },
        entriesInput,
        existingFileId,
        existingEntryIds,
      );

      setAttendanceFiles((prev) => {
        const filtered = prev.filter((f) => f.id !== savedFile.id);
        return [savedFile, ...filtered].sort((a, b) => {
          if (a.dateStr !== b.dateStr) return b.dateStr.localeCompare(a.dateStr);
          return b.lessonPeriod - a.lessonPeriod;
        });
      });

      const refreshedEntries = await fetchAttendanceEntries(user.uid, savedFile.id);
      setExistingEntriesForSlot(refreshedEntries);
    } finally {
      setIsSavingAttendance(false);
    }
  };

  const handleLoadEntries = useCallback(
    async (fileId: string) => {
      if (!user) return [];
      return fetchAttendanceEntries(user.uid, fileId);
    },
    [user],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
          TahtaDefteri hazırlanıyor...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInScreen
        onSignIn={handleSignIn}
        isSigningIn={isSigningIn}
        errorMessage={authError}
      />
    );
  }

  const navTabs: Array<{ id: TabId; label: string }> = [
    { id: 'yoklama', label: 'Yoklama' },
    { id: 'arsiv', label: 'Dosya Arşivi' },
    { id: 'ozet', label: 'Ders Özeti' },
    { id: 'sorular', label: 'Ön Değerlendirme' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('yoklama')}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            TahtaDefteri
          </button>

          {/* Zone 2: 4 single-line nav links */}
          <nav
            aria-label="Ana Bölümler"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
          >
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-400'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={() => setIsClassModalOpen(true)}
            className="min-h-11 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Sınıflarım</span>
          </button>
        </div>
      </header>

      {/* Workspace Toolbar */}
      <div className="no-print w-full bg-white/80 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Aktif Sınıf"
              value={activeClassId}
              onChange={(e) => setActiveClassId(e.target.value)}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {classrooms.length === 0 ? (
                <option value="">Sınıf Yok</option>
              ) : (
                classrooms.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} · {cls.subject}
                  </option>
                ))
              )}
            </select>

            <input
              aria-label="Tarih"
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <select
              aria-label="Ders Saati"
              value={lessonPeriod}
              onChange={(e) => setLessonPeriod(Number(e.target.value))}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                <option key={p} value={p}>
                  {p}. Ders
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLargeBoardText((v) => !v)}
              className={`min-h-10 px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                largeBoardText
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Akıllı tahta için yazı boyutunu büyüt"
            >
              <Type className="w-3.5 h-3.5" />
              <span>Büyük Yazı</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkBoard((d) => !d)}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              title="Karanlık / Aydınlık Tahta Teması"
            >
              {darkBoard ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkBoard ? 'Aydınlık Tahta' : 'Karanlık Tahta'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              title="Tam Ekran Modu"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? 'Küçült' : 'Tam Ekran'}</span>
            </button>

            <span className="hidden md:inline text-xs text-slate-400 px-1">|</span>
            <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 truncate max-w-36">
              {profile?.displayName || user.displayName}
            </span>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="min-h-10 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 inline-flex items-center gap-1 transition-colors cursor-pointer"
              title="Oturumu Kapat"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Çıkış</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {isInitialLoading ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Sınıf verileriniz ve arşiviniz yükleniyor...
          </div>
        ) : classrooms.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 sm:p-12 text-center space-y-5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              TahtaDefteri Çalışma Alanınıza Hoş Geldiniz
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
              Hemen başlamak için kendi sınıf ve öğrenci listenizi oluşturabilir ya da tek tıkla örnek bir sınıf, yoklama dosyası, ders özeti ve ön değerlendirme paketi yükleyebilirsiniz.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {!profile?.seededSample && (
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={() => void handleSeedSample()}
                  className="min-h-12 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isSeeding ? 'Yükleniyor...' : 'Örnek Sınıf ve Ders Paketi Yükle'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsClassModalOpen(true)}
                className="min-h-12 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>Kendi Sınıfımı Oluştur</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'yoklama' && (
              <AttendanceBoard
                activeClass={activeClass}
                students={students}
                dateStr={dateStr}
                lessonPeriod={lessonPeriod}
                existingFile={existingFileForSlot}
                existingEntries={existingEntriesForSlot}
                largeBoardText={largeBoardText}
                isSaving={isSavingAttendance}
                onSaveAttendance={handleSaveAttendance}
                onOpenClassManager={() => setIsClassModalOpen(true)}
                onGoToArchive={() => setActiveTab('arsiv')}
              />
            )}

            {activeTab === 'arsiv' && (
              <ArchiveCabinet
                classrooms={classrooms}
                attendanceFiles={attendanceFiles}
                selectedClassFilter={archiveClassFilter}
                onChangeClassFilter={setArchiveClassFilter}
                onLoadEntries={handleLoadEntries}
                onEditFile={(file) => {
                  setActiveClassId(file.classId);
                  setDateStr(file.dateStr);
                  setLessonPeriod(file.lessonPeriod);
                  setActiveTab('yoklama');
                }}
                onDeleteFile={async (fileId) => {
                  await deleteAttendanceFile(user.uid, fileId);
                  setAttendanceFiles((prev) => prev.filter((f) => f.id !== fileId));
                }}
              />
            )}

            {activeTab === 'ozet' && (
              <LessonSummaryBoard
                activeClass={activeClass}
                dateStr={dateStr}
                modules={lessonModules}
                activeModuleId={activeModuleId}
                largeBoardText={largeBoardText}
                onSelectModule={(id) => setActiveModuleId(id)}
                onSaveModule={async (payload, existingId) => {
                  const saved = await saveLessonModule(user.uid, payload, existingId);
                  setLessonModules((prev) => {
                    const filtered = prev.filter((m) => m.id !== saved.id);
                    return [saved, ...filtered].sort((a, b) =>
                      b.dateStr.localeCompare(a.dateStr),
                    );
                  });
                  return saved;
                }}
                onDeleteModule={async (moduleId) => {
                  await deleteLessonModule(user.uid, moduleId);
                  setLessonModules((prev) => prev.filter((m) => m.id !== moduleId));
                  if (activeModuleId === moduleId) {
                    setActiveModuleId(null);
                  }
                }}
                onGoToQuestions={(moduleId) => {
                  setActiveModuleId(moduleId);
                  setActiveTab('sorular');
                }}
              />
            )}

            {activeTab === 'sorular' && (
              <PreAssessmentBoard
                activeClass={activeClass}
                modules={lessonModules}
                activeModuleId={activeModuleId}
                questions={moduleQuestions}
                isLoadingQuestions={isLoadingQuestions}
                largeBoardText={largeBoardText}
                onSelectModule={(id) => setActiveModuleId(id)}
                onSaveQuestion={async (moduleId, payload, existingQuestionId) => {
                  const saved = await saveAssessmentQuestion(
                    user.uid,
                    moduleId,
                    payload,
                    existingQuestionId,
                  );
                  setModuleQuestions((prev) => {
                    const filtered = prev.filter((q) => q.id !== saved.id);
                    return [...filtered, saved].sort((a, b) => a.order - b.order);
                  });
                }}
                onUpdateOutcome={async (moduleId, questionId, outcome: ClassOutcome) => {
                  await updateQuestionOutcome(moduleId, questionId, outcome);
                  setModuleQuestions((prev) =>
                    prev.map((q) =>
                      q.id === questionId ? { ...q, classOutcome: outcome } : q,
                    ),
                  );
                }}
                onDeleteQuestion={async (moduleId, questionId) => {
                  await deleteAssessmentQuestion(moduleId, questionId);
                  setModuleQuestions((prev) => prev.filter((q) => q.id !== questionId));
                }}
              />
            )}
          </>
        )}
      </main>

      <ClassroomManagerModal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        classrooms={classrooms}
        activeClassId={activeClassId}
        students={students}
        onSelectClass={(id) => setActiveClassId(id)}
        onCreateClass={async (input) => {
          const created = await createClassroom(user.uid, input);
          setClassrooms((prev) =>
            [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'tr')),
          );
          setActiveClassId(created.id);
        }}
        onDeleteClass={async (classId) => {
          await deleteClassroom(user.uid, classId);
          setClassrooms((prev) => {
            const next = prev.filter((c) => c.id !== classId);
            if (activeClassId === classId) {
              setActiveClassId(next[0]?.id ?? '');
            }
            return next;
          });
        }}
        onAddStudentsBulk={async (classId, list) => {
          const added = await addStudentsBulk(user.uid, classId, list, students.length);
          if (added.length > 0) {
            const refreshed = await fetchStudents(user.uid, classId);
            setStudents(refreshed);
            setClassrooms((prev) =>
              prev.map((c) =>
                c.id === classId ? { ...c, studentCount: refreshed.length } : c,
              ),
            );
          }
        }}
        onDeleteStudent={async (classId, studentId) => {
          const nextCount = Math.max(0, students.length - 1);
          await deleteStudent(classId, studentId, nextCount);
          setStudents((prev) => prev.filter((s) => s.id !== studentId));
          setClassrooms((prev) =>
            prev.map((c) => (c.id === classId ? { ...c, studentCount: nextCount } : c)),
          );
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
