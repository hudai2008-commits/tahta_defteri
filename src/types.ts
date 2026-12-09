export type TabId = 'yoklama' | 'arsiv' | 'ozet' | 'sorular';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type QuestionType = 'mcq' | 'tf' | 'open';
export type ClassOutcome = 'unanswered' | 'mastered' | 'review_needed';

export const LIMITS = {
  displayName: 100,
  email: 200,
  schoolName: 150,
  className: 80,
  subject: 100,
  academicYear: 30,
  studentNumber: 20,
  fullName: 100,
  lessonTopic: 200,
  generalNote: 500,
  entryNote: 200,
  absentSummaryMax: 60,
  moduleTitle: 160,
  objective: 400,
  keyFormula: 400,
  homeworkNote: 300,
  summaryPoint: 300,
  summaryPointsMax: 12,
  keyTerm: 300,
  keyTermsMax: 12,
  questionPrompt: 500,
  optionMaxLen: 200,
  optionsMax: 5,
  explanation: 500,
} as const;

export interface TeacherProfile {
  uid: string;
  displayName: string;
  email: string;
  schoolName: string;
  defaultSubject: string;
  seededSample: boolean;
}

export interface Classroom {
  id: string;
  ownerId: string;
  name: string;
  subject: string;
  academicYear: string;
  studentCount: number;
}

export interface Student {
  id: string;
  ownerId: string;
  classId: string;
  studentNumber: string;
  fullName: string;
}

export interface AttendanceFile {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject: string;
  dateStr: string;
  lessonPeriod: number;
  lessonTopic: string;
  generalNote: string;
  totalCount: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  absentSummary: string[];
  status: 'archived' | 'draft';
}

export interface AttendanceEntry {
  id: string;
  ownerId: string;
  fileId: string;
  studentId: string;
  studentNumber: string;
  fullName: string;
  status: AttendanceStatus;
  note: string;
}

export interface KeyTermItem {
  term: string;
  definition: string;
}

export interface LessonModule {
  id: string;
  ownerId: string;
  classId: string;
  className: string;
  subject: string;
  dateStr: string;
  title: string;
  objective: string;
  keyFormula: string;
  homeworkNote: string;
  summaryPoints: string[];
  keyTerms: string[];
}

export interface AssessmentQuestion {
  id: string;
  ownerId: string;
  moduleId: string;
  order: number;
  questionType: QuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  classOutcome: ClassOutcome;
}

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function isValidDateStr(value: string): boolean {
  return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value);
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTurkishDate(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'short',
  }).format(date);
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function parseKeyTerm(raw: string): KeyTermItem {
  const sep = raw.indexOf('::');
  if (sep === -1) {
    return { term: raw.trim(), definition: '' };
  }
  return {
    term: raw.slice(0, sep).trim(),
    definition: raw.slice(sep + 2).trim(),
  };
}

export function serializeKeyTerm(item: KeyTermItem): string {
  const t = clampStr(item.term, 100);
  const d = clampStr(item.definition, 190);
  return clampStr(d ? `${t} :: ${d}` : t, LIMITS.keyTerm);
}

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  { label: string; short: string; colorClass: string; activeBg: string }
> = {
  present: {
    label: 'Var',
    short: 'V',
    colorClass: 'text-emerald-700 dark:text-emerald-300',
    activeBg:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500 dark:text-slate-950',
  },
  absent: {
    label: 'Yok',
    short: 'Y',
    colorClass: 'text-rose-700 dark:text-rose-300',
    activeBg:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500 dark:text-white',
  },
  late: {
    label: 'Geç',
    short: 'G',
    colorClass: 'text-amber-700 dark:text-amber-300',
    activeBg:
      'bg-amber-500 text-slate-950 border-amber-500 dark:bg-amber-400 dark:border-amber-400 dark:text-slate-950',
  },
  excused: {
    label: 'İzinli',
    short: 'İ',
    colorClass: 'text-sky-700 dark:text-sky-300',
    activeBg:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500 dark:text-slate-950',
  },
};
