import {
  type AssessmentQuestion,
  type AttendanceEntry,
  type AttendanceFile,
  type AttendanceStatus,
  type ClassOutcome,
  type Classroom,
  type LessonModule,
  type Student,
  type TeacherProfile,
  LIMITS,
  clampStr,
  generateDocId,
  getTodayDateStr,
} from '../types';

const STORAGE_KEY = 'tahtadefteri_local_db_v1';

export interface LocalDbSchema {
  profile: TeacherProfile;
  classrooms: Classroom[];
  studentsByClass: Record<string, Student[]>;
  attendanceFiles: AttendanceFile[];
  entriesByFile: Record<string, AttendanceEntry[]>;
  lessonModules: LessonModule[];
  questionsByModule: Record<string, AssessmentQuestion[]>;
}

const DEFAULT_LOCAL_DB: LocalDbSchema = {
  profile: {
    uid: 'local_teacher',
    displayName: 'Yerel Öğretmen',
    email: '',
    schoolName: '',
    defaultSubject: 'Genel',
    seededSample: false,
  },
  classrooms: [],
  studentsByClass: {},
  attendanceFiles: [],
  entriesByFile: {},
  lessonModules: [],
  questionsByModule: {},
};

function readDb(): LocalDbSchema {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_LOCAL_DB);
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
    return {
      profile: parsed.profile ?? structuredClone(DEFAULT_LOCAL_DB.profile),
      classrooms: Array.isArray(parsed.classrooms) ? parsed.classrooms : [],
      studentsByClass: parsed.studentsByClass ?? {},
      attendanceFiles: Array.isArray(parsed.attendanceFiles) ? parsed.attendanceFiles : [],
      entriesByFile: parsed.entriesByFile ?? {},
      lessonModules: Array.isArray(parsed.lessonModules) ? parsed.lessonModules : [],
      questionsByModule: parsed.questionsByModule ?? {},
    };
  } catch {
    return structuredClone(DEFAULT_LOCAL_DB);
  }
}

function writeDb(db: LocalDbSchema): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function exportLocalBackupJson(): string {
  const db = readDb();
  return JSON.stringify(db, null, 2);
}

export function importLocalBackupJson(jsonText: string): boolean {
  try {
    const parsed = JSON.parse(jsonText) as Partial<LocalDbSchema>;
    if (!parsed || !Array.isArray(parsed.classrooms)) {
      return false;
    }
    const next: LocalDbSchema = {
      profile: parsed.profile ?? structuredClone(DEFAULT_LOCAL_DB.profile),
      classrooms: parsed.classrooms,
      studentsByClass: parsed.studentsByClass ?? {},
      attendanceFiles: Array.isArray(parsed.attendanceFiles) ? parsed.attendanceFiles : [],
      entriesByFile: parsed.entriesByFile ?? {},
      lessonModules: Array.isArray(parsed.lessonModules) ? parsed.lessonModules : [],
      questionsByModule: parsed.questionsByModule ?? {},
    };
    writeDb(next);
    return true;
  } catch {
    return false;
  }
}

export function getLocalProfile(): TeacherProfile {
  return readDb().profile;
}

export function localFetchClassrooms(): Classroom[] {
  return [...readDb().classrooms].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

export function localCreateClassroom(input: {
  name: string;
  subject: string;
  academicYear: string;
}): Classroom {
  const db = readDb();
  const created: Classroom = {
    id: generateDocId('cls'),
    ownerId: 'local_teacher',
    name: clampStr(input.name, LIMITS.className),
    subject: clampStr(input.subject, LIMITS.subject),
    academicYear: clampStr(input.academicYear || '2026-2027', LIMITS.academicYear),
    studentCount: 0,
  };
  db.classrooms.push(created);
  db.studentsByClass[created.id] = [];
  writeDb(db);
  return created;
}

export function localDeleteClassroom(classId: string): void {
  const db = readDb();
  db.classrooms = db.classrooms.filter((c) => c.id !== classId);
  delete db.studentsByClass[classId];
  writeDb(db);
}

export function localFetchStudents(classId: string): Student[] {
  const list = readDb().studentsByClass[classId] ?? [];
  return [...list].sort((a, b) => {
    const numA = Number(a.studentNumber);
    const numB = Number(b.studentNumber);
    if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
      return numA - numB;
    }
    return a.fullName.localeCompare(b.fullName, 'tr');
  });
}

export function localAddStudentsBulk(
  classId: string,
  studentsToAdd: Array<{ studentNumber: string; fullName: string }>,
): Student[] {
  const db = readDb();
  const existing = db.studentsByClass[classId] ?? [];
  const clean = studentsToAdd
    .map((s) => ({
      studentNumber: clampStr(s.studentNumber || '1', LIMITS.studentNumber),
      fullName: clampStr(s.fullName, LIMITS.fullName),
    }))
    .filter((s) => s.fullName.length > 0)
    .slice(0, Math.max(0, 100 - existing.length));

  const created: Student[] = clean.map((item) => ({
    id: generateDocId('stu'),
    ownerId: 'local_teacher',
    classId,
    studentNumber: item.studentNumber,
    fullName: item.fullName,
  }));

  const updatedList = [...existing, ...created];
  db.studentsByClass[classId] = updatedList;
  db.classrooms = db.classrooms.map((c) =>
    c.id === classId ? { ...c, studentCount: updatedList.length } : c,
  );
  writeDb(db);
  return created;
}

export function localDeleteStudent(classId: string, studentId: string): void {
  const db = readDb();
  const updatedList = (db.studentsByClass[classId] ?? []).filter((s) => s.id !== studentId);
  db.studentsByClass[classId] = updatedList;
  db.classrooms = db.classrooms.map((c) =>
    c.id === classId ? { ...c, studentCount: updatedList.length } : c,
  );
  writeDb(db);
}

export function localFetchAttendanceFiles(): AttendanceFile[] {
  return [...readDb().attendanceFiles].sort((a, b) => {
    if (a.dateStr !== b.dateStr) return b.dateStr.localeCompare(a.dateStr);
    return b.lessonPeriod - a.lessonPeriod;
  });
}

export function localFetchAttendanceEntries(fileId: string): AttendanceEntry[] {
  const list = readDb().entriesByFile[fileId] ?? [];
  return [...list].sort((a, b) => {
    const numA = Number(a.studentNumber);
    const numB = Number(b.studentNumber);
    if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
      return numA - numB;
    }
    return a.fullName.localeCompare(b.fullName, 'tr');
  });
}

export function localSaveAttendanceFileWithEntries(
  fileInput: Omit<AttendanceFile, 'id' | 'ownerId'>,
  entriesInput: Array<{
    studentId: string;
    studentNumber: string;
    fullName: string;
    status: AttendanceStatus;
    note: string;
  }>,
  existingFileId?: string,
): AttendanceFile {
  const db = readDb();
  const fileId = existingFileId || generateDocId('att');
  const savedFile: AttendanceFile = {
    id: fileId,
    ownerId: 'local_teacher',
    ...fileInput,
  };
  db.attendanceFiles = [
    savedFile,
    ...db.attendanceFiles.filter((f) => f.id !== fileId),
  ];
  db.entriesByFile[fileId] = entriesInput.map((e) => ({
    id: e.studentId,
    ownerId: 'local_teacher',
    fileId,
    studentId: e.studentId,
    studentNumber: e.studentNumber,
    fullName: e.fullName,
    status: e.status,
    note: e.note,
  }));
  writeDb(db);
  return savedFile;
}

export function localDeleteAttendanceFile(fileId: string): void {
  const db = readDb();
  db.attendanceFiles = db.attendanceFiles.filter((f) => f.id !== fileId);
  delete db.entriesByFile[fileId];
  writeDb(db);
}

export function localFetchLessonModules(): LessonModule[] {
  return [...readDb().lessonModules].sort((a, b) => b.dateStr.localeCompare(a.dateStr));
}

export function localSaveLessonModule(
  input: Omit<LessonModule, 'id' | 'ownerId'>,
  existingModuleId?: string,
): LessonModule {
  const db = readDb();
  const moduleId = existingModuleId || generateDocId('mod');
  const saved: LessonModule = {
    id: moduleId,
    ownerId: 'local_teacher',
    ...input,
  };
  db.lessonModules = [saved, ...db.lessonModules.filter((m) => m.id !== moduleId)];
  writeDb(db);
  return saved;
}

export function localDeleteLessonModule(moduleId: string): void {
  const db = readDb();
  db.lessonModules = db.lessonModules.filter((m) => m.id !== moduleId);
  delete db.questionsByModule[moduleId];
  writeDb(db);
}

export function localFetchModuleQuestions(moduleId: string): AssessmentQuestion[] {
  const list = readDb().questionsByModule[moduleId] ?? [];
  return [...list].sort((a, b) => a.order - b.order);
}

export function localSaveAssessmentQuestion(
  moduleId: string,
  input: Omit<AssessmentQuestion, 'id' | 'ownerId' | 'moduleId'>,
  existingQuestionId?: string,
): AssessmentQuestion {
  const db = readDb();
  const questionId = existingQuestionId || generateDocId('q');
  const saved: AssessmentQuestion = {
    id: questionId,
    ownerId: 'local_teacher',
    moduleId,
    ...input,
  };
  const current = db.questionsByModule[moduleId] ?? [];
  db.questionsByModule[moduleId] = [...current.filter((q) => q.id !== questionId), saved];
  writeDb(db);
  return saved;
}

export function localUpdateQuestionOutcome(
  moduleId: string,
  questionId: string,
  classOutcome: ClassOutcome,
): void {
  const db = readDb();
  const current = db.questionsByModule[moduleId] ?? [];
  db.questionsByModule[moduleId] = current.map((q) =>
    q.id === questionId ? { ...q, classOutcome } : q,
  );
  writeDb(db);
}

export function localDeleteAssessmentQuestion(moduleId: string, questionId: string): void {
  const db = readDb();
  const current = db.questionsByModule[moduleId] ?? [];
  db.questionsByModule[moduleId] = current.filter((q) => q.id !== questionId);
  writeDb(db);
}

export function localSeedSampleData(): string {
  const db = readDb();
  const classId = generateDocId('cls');
  const today = getTodayDateStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(
    yesterdayDate.getDate(),
  ).padStart(2, '0')}`;

  const sampleStudents: Array<{ number: string; name: string }> = [
    { number: '104', name: 'Elif Naz Demir' },
    { number: '112', name: 'Kerem Yılmaz' },
    { number: '118', name: 'Zeynep Kaya' },
    { number: '125', name: 'Emirhan Çelik' },
    { number: '131', name: 'Defne Arslan' },
    { number: '139', name: 'Yiğit Aksoy' },
    { number: '144', name: 'Eylül Şahin' },
    { number: '152', name: 'Mertcan Koç' },
    { number: '160', name: 'Asya Aydın' },
    { number: '167', name: 'Burak Öztürk' },
    { number: '173', name: 'Nehir Erdoğan' },
    { number: '185', name: 'Kaan Yıldız' },
  ];

  const classroom: Classroom = {
    id: classId,
    ownerId: 'local_teacher',
    name: '10-A Fen Bilimleri',
    subject: 'Fizik',
    academicYear: '2026-2027',
    studentCount: sampleStudents.length,
  };
  db.classrooms.push(classroom);

  const students: Student[] = sampleStudents.map((s) => ({
    id: generateDocId('stu'),
    ownerId: 'local_teacher',
    classId,
    studentNumber: s.number,
    fullName: s.name,
  }));
  db.studentsByClass[classId] = students;

  const fileId = generateDocId('att');
  db.attendanceFiles.push({
    id: fileId,
    ownerId: 'local_teacher',
    classId,
    className: '10-A Fen Bilimleri',
    subject: 'Fizik',
    dateStr: yesterday,
    lessonPeriod: 2,
    lessonTopic: 'Basınç ve Akışkanlar Mekaniğine Giriş',
    generalNote: 'Laboratuvar deneyi öncesi hazırlık tamamlandı.',
    totalCount: students.length,
    presentCount: 10,
    absentCount: 1,
    lateCount: 1,
    excusedCount: 0,
    absentSummary: ['125 Emirhan Çelik'],
    status: 'archived',
  });

  db.entriesByFile[fileId] = students.map((s, idx) => ({
    id: s.id,
    ownerId: 'local_teacher',
    fileId,
    studentId: s.id,
    studentNumber: s.studentNumber,
    fullName: s.fullName,
    status: idx === 3 ? 'absent' : idx === 7 ? 'late' : 'present',
    note: idx === 3 ? 'Veli bilgilendirildi' : idx === 7 ? '5 dk geç geldi' : '',
  }));

  const moduleId = generateDocId('mod');
  db.lessonModules.push({
    id: moduleId,
    ownerId: 'local_teacher',
    classId,
    className: '10-A Fen Bilimleri',
    subject: 'Fizik',
    dateStr: today,
    title: 'Kaldırma Kuvveti ve Arşimet İlkesi',
    objective:
      'Durgun akışkanlarda cisimlere etki eden kaldırma kuvvetini, batan hacim ve sıvı özkütlesi cinsinden açıklar.',
    keyFormula: 'F_k = V_batan · d_sıvı · g   |   Yüzen ve askıda kalan cisimlerde: F_k = G',
    homeworkNote: 'Ders kitabı sayfa 118-120 arası 6 örnek problemi deftere çözünüz.',
    summaryPoints: [
      'Sıvı içine bırakılan bir cisme, yerini değiştirdiği sıvının ağırlığı kadar yukarı yönlü kaldırma kuvveti etki eder.',
      'Kaldırma kuvvetinin büyüklüğü cismin batan hacmine, sıvının özkütlesine ve yerçekimi ivmesine bağlıdır.',
      'Cismin özkütlesi sıvıdan küçükse cisim yüzer; eşitse askıda kalır; büyükse tabana batar.',
      'Yüzen ve askıda kalan cisimlerde kaldırma kuvveti, cismin ağırlığına eşittir (F_k = G).',
      'Tabana batan cisimlerde ise ağırlık kaldırma kuvvetinden büyüktür (G > F_k); farkı kap tabanının tepki kuvveti dengeler.',
    ],
    keyTerms: [
      'Arşimet İlkesi :: Akışkan içindeki cisme, taşırdığı akışkanın ağırlığına eşit büyüklükte yukarı yönlü kuvvet uygulanır.',
      'Batan Hacim (V_batan) :: Cismin sıvı yüzeyi altında kalan kısmının hacmidir.',
      'Denge Koşulu :: Yüzen ve askıda kalan cisimlerde net kuvvet sıfır olduğundan kaldırma kuvveti ağırlığa eşittir.',
      'Taşırma Kabı :: Ağzına kadar sıvı dolu kapta cismin taşırdığı sıvının ağırlığı doğrudan kaldırma kuvvetini verir.',
    ],
  });

  db.questionsByModule[moduleId] = [
    {
      id: generateDocId('q'),
      ownerId: 'local_teacher',
      moduleId,
      order: 0,
      questionType: 'mcq',
      prompt:
        'Özkütlesi d_sıvı olan sıvıda tamamen batarak askıda kalan V hacimli bir cisme etki eden kaldırma kuvveti aşağıdakilerden hangisine eşittir?',
      options: [
        'Cismin kütlesine',
        'V · d_sıvı · g değerine',
        'Cismin hacminin yarısına',
        'Sıvının toplam ağırlığına',
      ],
      correctIndex: 1,
      explanation:
        'Askıda kalan cismin tamamı sıvı içinde olduğundan V_batan = V olur ve F_k = V · d_sıvı · g bağıntısıyla hesaplanır.',
      classOutcome: 'unanswered',
    },
    {
      id: generateDocId('q'),
      ownerId: 'local_teacher',
      moduleId,
      order: 1,
      questionType: 'tf',
      prompt:
        'Ağzına kadar su dolu taşırma kabına bırakılan yüzen bir tahta parçası, kendi ağırlığı kadar su taşırır.',
      options: ['Doğru', 'Yanlış'],
      correctIndex: 0,
      explanation:
        'Doğru. Yüzen cisimlerde F_k = G olduğundan ve taşan sıvının ağırlığı kaldırma kuvvetine eşit olduğundan, taşan suyun ağırlığı tahtanın ağırlığına eşittir.',
      classOutcome: 'unanswered',
    },
    {
      id: generateDocId('q'),
      ownerId: 'local_teacher',
      moduleId,
      order: 2,
      questionType: 'mcq',
      prompt:
        'Eşit hacimli X ve Y cisimleri aynı sıvıda bırakıldığında X yüzüyor, Y ise kabın dibine batıyor. Hangisine etki eden kaldırma kuvveti daha büyüktür?',
      options: [
        'X cismine etki eden daha büyüktür',
        'Y cismine etki eden daha büyüktür',
        'Her ikisine de eşit kuvvet etki eder',
        'Cismin rengine göre değişir',
      ],
      correctIndex: 1,
      explanation:
        'Y tamamen battığı için batan hacmi X’ten büyüktür. Aynı sıvıda F_k batan hacimle doğru orantılı olduğundan Y’ye etki eden kaldırma kuvveti daha büyüktür.',
      classOutcome: 'unanswered',
    },
    {
      id: generateDocId('q'),
      ownerId: 'local_teacher',
      moduleId,
      order: 3,
      questionType: 'mcq',
      prompt:
        'Bir geminin tatlı su nehrinden tuzlu deniz suyuna geçerken su içinde kalan kısmının hacmi nasıl değişir?',
      options: ['Artar', 'Azalır', 'Değişmez', 'Önce artar sonra sıfırlanır'],
      correctIndex: 1,
      explanation:
        'Geminin ağırlığı değişmediğinden F_k = G sabit kalır. Tuzlu suyun özkütlesi daha büyük olduğu için aynı kaldırma kuvvetini sağlamak üzere batan hacim azalır.',
      classOutcome: 'unanswered',
    },
  ];

  db.profile.seededSample = true;
  writeDb(db);
  return classId;
}
