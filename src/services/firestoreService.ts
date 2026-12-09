import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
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

export async function ensureTeacherProfile(user: User): Promise<TeacherProfile> {
  const path = `teachers/${user.uid}`;
  try {
    const ref = doc(db, 'teachers', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid ?? user.uid),
        displayName: String(data.displayName ?? user.displayName ?? 'Öğretmen'),
        email: String(data.email ?? user.email ?? ''),
        schoolName: String(data.schoolName ?? ''),
        defaultSubject: String(data.defaultSubject ?? 'Genel'),
        seededSample: Boolean(data.seededSample),
      };
    }

    const profile: TeacherProfile = {
      uid: user.uid,
      displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Öğretmen', LIMITS.displayName),
      email: clampStr(user.email || '', LIMITS.email),
      schoolName: '',
      defaultSubject: 'Genel',
      seededSample: false,
    };

    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleClassroomData(uid: string): Promise<string> {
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

  const path = `classes/${classId}`;
  try {
    const batch = writeBatch(db);
    const classRef = doc(db, 'classes', classId);
    batch.set(classRef, {
      ownerId: uid,
      name: '10-A Fen Bilimleri',
      subject: 'Fizik',
      academicYear: '2026-2027',
      studentCount: sampleStudents.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const studentIds: string[] = [];
    for (const s of sampleStudents) {
      const sid = generateDocId('stu');
      studentIds.push(sid);
      batch.set(doc(db, 'classes', classId, 'students', sid), {
        ownerId: uid,
        classId,
        studentNumber: s.number,
        fullName: s.name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const fileId = generateDocId('att');
    batch.set(doc(db, 'attendanceFiles', fileId), {
      ownerId: uid,
      classId,
      className: '10-A Fen Bilimleri',
      subject: 'Fizik',
      dateStr: yesterday,
      lessonPeriod: 2,
      lessonTopic: 'Basınç ve Akışkanlar Mekaniğine Giriş',
      generalNote: 'Laboratuvar deneyi öncesi hazırlık tamamlandı.',
      totalCount: sampleStudents.length,
      presentCount: 10,
      absentCount: 1,
      lateCount: 1,
      excusedCount: 0,
      absentSummary: ['125 Emirhan Çelik'],
      status: 'archived',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    sampleStudents.forEach((s, idx) => {
      const sid = studentIds[idx];
      let status: AttendanceStatus = 'present';
      let note = '';
      if (idx === 3) {
        status = 'absent';
        note = 'Veli bilgilendirildi';
      } else if (idx === 7) {
        status = 'late';
        note = '5 dk geç geldi';
      }
      batch.set(doc(db, 'attendanceFiles', fileId, 'entries', sid), {
        ownerId: uid,
        fileId,
        studentId: sid,
        studentNumber: s.number,
        fullName: s.name,
        status,
        note,
        updatedAt: serverTimestamp(),
      });
    });

    const moduleId = generateDocId('mod');
    batch.set(doc(db, 'lessonModules', moduleId), {
      ownerId: uid,
      classId,
      className: '10-A Fen Bilimleri',
      subject: 'Fizik',
      dateStr: today,
      title: 'Kaldırma Kuvveti ve Arşimet İlkesi',
      objective: 'Durgun akışkanlarda cisimlere etki eden kaldırma kuvvetini, batan hacim ve sıvı özkütlesi cinsinden açıklar.',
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const sampleQuestions: Array<{
      order: number;
      questionType: 'mcq' | 'tf';
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }> = [
      {
        order: 0,
        questionType: 'mcq',
        prompt: 'Özkütlesi d_sıvı olan sıvıda tamamen batarak askıda kalan V hacimli bir cisme etki eden kaldırma kuvveti aşağıdakilerden hangisine eşittir?',
        options: ['Cismin kütlesine', 'V · d_sıvı · g değerine', 'Cismin hacminin yarısına', 'Sıvının toplam ağırlığına'],
        correctIndex: 1,
        explanation: 'Askıda kalan cismin tamamı sıvı içinde olduğundan V_batan = V olur ve F_k = V · d_sıvı · g bağıntısıyla hesaplanır.',
      },
      {
        order: 1,
        questionType: 'tf',
        prompt: 'Ağzına kadar su dolu taşırma kabına bırakılan yüzen bir tahta parçası, kendi ağırlığı kadar su taşırır.',
        options: ['Doğru', 'Yanlış'],
        correctIndex: 0,
        explanation: 'Doğru. Yüzen cisimlerde F_k = G olduğundan ve taşan sıvının ağırlığı kaldırma kuvvetine eşit olduğundan, taşan suyun ağırlığı tahtanın ağırlığına eşittir.',
      },
      {
        order: 2,
        questionType: 'mcq',
        prompt: 'Eşit hacimli X ve Y cisimleri aynı sıvıda bırakıldığında X yüzüyor, Y ise kabın dibine batıyor. Hangisine etki eden kaldırma kuvveti daha büyüktür?',
        options: ['X cismine etki eden daha büyüktür', 'Y cismine etki eden daha büyüktür', 'Her ikisine de eşit kuvvet etki eder', 'Cismin rengine göre değişir'],
        correctIndex: 1,
        explanation: 'Y tamamen battığı için batan hacmi X’ten büyüktür. Aynı sıvıda F_k batan hacimle doğru orantılı olduğundan Y’ye etki eden kaldırma kuvveti daha büyüktür.',
      },
      {
        order: 3,
        questionType: 'mcq',
        prompt: 'Bir geminin tatlı su nehrinden tuzlu deniz suyuna geçerken su içinde kalan kısmının hacmi nasıl değişir?',
        options: ['Artar', 'Azalır', 'Değişmez', 'Önce artar sonra sıfırlanır'],
        correctIndex: 1,
        explanation: 'Geminin ağırlığı değişmediğinden F_k = G sabit kalır. Tuzlu suyun özkütlesi daha büyük olduğu için aynı kaldırma kuvvetini sağlamak üzere batan hacim azalır.',
      },
    ];

    for (const q of sampleQuestions) {
      const qid = generateDocId('q');
      batch.set(doc(db, 'lessonModules', moduleId, 'questions', qid), {
        ownerId: uid,
        moduleId,
        order: q.order,
        questionType: q.questionType,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        classOutcome: 'unanswered',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'teachers', uid), {
      seededSample: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return classId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchClassrooms(uid: string): Promise<Classroom[]> {
  const path = 'classes';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          name: String(data.name),
          subject: String(data.subject),
          academicYear: String(data.academicYear),
          studentCount: Number(data.studentCount ?? 0),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClassroom(
  uid: string,
  input: { name: string; subject: string; academicYear: string },
): Promise<Classroom> {
  const classId = generateDocId('cls');
  const path = `classes/${classId}`;
  const payload = {
    ownerId: uid,
    name: clampStr(input.name, LIMITS.className),
    subject: clampStr(input.subject, LIMITS.subject),
    academicYear: clampStr(input.academicYear || '2026-2027', LIMITS.academicYear),
    studentCount: 0,
  };
  try {
    await setDoc(doc(db, 'classes', classId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: classId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClassroom(
  classId: string,
  input: { name: string; subject: string; academicYear: string },
): Promise<void> {
  const path = `classes/${classId}`;
  try {
    await updateDoc(doc(db, 'classes', classId), {
      name: clampStr(input.name, LIMITS.className),
      subject: clampStr(input.subject, LIMITS.subject),
      academicYear: clampStr(input.academicYear || '2026-2027', LIMITS.academicYear),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClassroom(uid: string, classId: string): Promise<void> {
  const path = `classes/${classId}`;
  try {
    const stuSnap = await getDocs(
      query(collection(db, 'classes', classId, 'students'), where('ownerId', '==', uid), limit(100)),
    );
    const batch = writeBatch(db);
    stuSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'classes', classId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStudents(uid: string, classId: string): Promise<Student[]> {
  const path = `classes/${classId}/students`;
  try {
    const q = query(collection(db, 'classes', classId, 'students'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          classId: String(data.classId),
          studentNumber: String(data.studentNumber),
          fullName: String(data.fullName),
        };
      })
      .sort((a, b) => {
        const numA = Number(a.studentNumber);
        const numB = Number(b.studentNumber);
        if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
          return numA - numB;
        }
        return a.fullName.localeCompare(b.fullName, 'tr');
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addStudentsBulk(
  uid: string,
  classId: string,
  studentsToAdd: Array<{ studentNumber: string; fullName: string }>,
  currentCount: number,
): Promise<Student[]> {
  const path = `classes/${classId}/students`;
  const cleanList = studentsToAdd
    .map((s) => ({
      studentNumber: clampStr(s.studentNumber || '1', LIMITS.studentNumber),
      fullName: clampStr(s.fullName, LIMITS.fullName),
    }))
    .filter((s) => s.fullName.length > 0)
    .slice(0, Math.max(0, 100 - currentCount));

  if (cleanList.length === 0) return [];

  try {
    const batch = writeBatch(db);
    const created: Student[] = [];
    for (const item of cleanList) {
      const sid = generateDocId('stu');
      const ref = doc(db, 'classes', classId, 'students', sid);
      batch.set(ref, {
        ownerId: uid,
        classId,
        studentNumber: item.studentNumber,
        fullName: item.fullName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created.push({
        id: sid,
        ownerId: uid,
        classId,
        studentNumber: item.studentNumber,
        fullName: item.fullName,
      });
    }
    batch.update(doc(db, 'classes', classId), {
      studentCount: Math.min(100, currentCount + cleanList.length),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStudent(
  classId: string,
  studentId: string,
  input: { studentNumber: string; fullName: string },
): Promise<void> {
  const path = `classes/${classId}/students/${studentId}`;
  try {
    await updateDoc(doc(db, 'classes', classId, 'students', studentId), {
      studentNumber: clampStr(input.studentNumber, LIMITS.studentNumber),
      fullName: clampStr(input.fullName, LIMITS.fullName),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(classId: string, studentId: string, newCount: number): Promise<void> {
  const path = `classes/${classId}/students/${studentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'classes', classId, 'students', studentId));
    batch.update(doc(db, 'classes', classId), {
      studentCount: Math.max(0, newCount),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAttendanceFiles(uid: string): Promise<AttendanceFile[]> {
  const path = 'attendanceFiles';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          classId: String(data.classId),
          className: String(data.className),
          subject: String(data.subject),
          dateStr: String(data.dateStr),
          lessonPeriod: Number(data.lessonPeriod ?? 1),
          lessonTopic: String(data.lessonTopic ?? ''),
          generalNote: String(data.generalNote ?? ''),
          totalCount: Number(data.totalCount ?? 0),
          presentCount: Number(data.presentCount ?? 0),
          absentCount: Number(data.absentCount ?? 0),
          lateCount: Number(data.lateCount ?? 0),
          excusedCount: Number(data.excusedCount ?? 0),
          absentSummary: Array.isArray(data.absentSummary) ? data.absentSummary.map(String) : [],
          status: data.status === 'draft' ? ('draft' as const) : ('archived' as const),
        };
      })
      .sort((a, b) => {
        if (a.dateStr !== b.dateStr) return b.dateStr.localeCompare(a.dateStr);
        return b.lessonPeriod - a.lessonPeriod;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAttendanceEntries(uid: string, fileId: string): Promise<AttendanceEntry[]> {
  const path = `attendanceFiles/${fileId}/entries`;
  try {
    const q = query(collection(db, 'attendanceFiles', fileId, 'entries'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          fileId: String(data.fileId),
          studentId: String(data.studentId),
          studentNumber: String(data.studentNumber),
          fullName: String(data.fullName),
          status: (data.status as AttendanceStatus) || 'present',
          note: String(data.note ?? ''),
        };
      })
      .sort((a, b) => {
        const numA = Number(a.studentNumber);
        const numB = Number(b.studentNumber);
        if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
          return numA - numB;
        }
        return a.fullName.localeCompare(b.fullName, 'tr');
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAttendanceFileWithEntries(
  uid: string,
  fileInput: Omit<AttendanceFile, 'id' | 'ownerId'>,
  entriesInput: Array<{
    studentId: string;
    studentNumber: string;
    fullName: string;
    status: AttendanceStatus;
    note: string;
  }>,
  existingFileId?: string,
  existingEntryIds?: Set<string>,
): Promise<AttendanceFile> {
  const fileId = existingFileId || generateDocId('att');
  const path = `attendanceFiles/${fileId}`;

  const cleanFile = {
    className: clampStr(fileInput.className, LIMITS.className),
    subject: clampStr(fileInput.subject, LIMITS.subject),
    dateStr: fileInput.dateStr,
    lessonPeriod: Math.min(12, Math.max(1, Math.round(fileInput.lessonPeriod))),
    lessonTopic: clampStr(fileInput.lessonTopic, LIMITS.lessonTopic),
    generalNote: clampStr(fileInput.generalNote, LIMITS.generalNote),
    totalCount: Math.min(100, Math.max(0, fileInput.totalCount)),
    presentCount: Math.min(100, Math.max(0, fileInput.presentCount)),
    absentCount: Math.min(100, Math.max(0, fileInput.absentCount)),
    lateCount: Math.min(100, Math.max(0, fileInput.lateCount)),
    excusedCount: Math.min(100, Math.max(0, fileInput.excusedCount)),
    absentSummary: fileInput.absentSummary
      .slice(0, LIMITS.absentSummaryMax)
      .map((s) => clampStr(s, 100))
      .filter(Boolean),
    status: fileInput.status,
  };

  try {
    const batch = writeBatch(db);
    const fileRef = doc(db, 'attendanceFiles', fileId);

    if (existingFileId) {
      batch.update(fileRef, {
        ...cleanFile,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(fileRef, {
        ownerId: uid,
        classId: fileInput.classId,
        ...cleanFile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const entry of entriesInput) {
      const entryRef = doc(db, 'attendanceFiles', fileId, 'entries', entry.studentId);
      const cleanEntry = {
        studentNumber: clampStr(entry.studentNumber, LIMITS.studentNumber),
        fullName: clampStr(entry.fullName, LIMITS.fullName),
        status: entry.status,
        note: clampStr(entry.note, LIMITS.entryNote),
        updatedAt: serverTimestamp(),
      };

      if (existingFileId && existingEntryIds?.has(entry.studentId)) {
        batch.update(entryRef, cleanEntry);
      } else {
        batch.set(entryRef, {
          ownerId: uid,
          fileId,
          studentId: entry.studentId,
          ...cleanEntry,
        });
      }
    }

    await batch.commit();
    return {
      id: fileId,
      ownerId: uid,
      classId: fileInput.classId,
      ...cleanFile,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAttendanceFile(uid: string, fileId: string): Promise<void> {
  const path = `attendanceFiles/${fileId}`;
  try {
    const entSnap = await getDocs(
      query(collection(db, 'attendanceFiles', fileId, 'entries'), where('ownerId', '==', uid), limit(100)),
    );
    const batch = writeBatch(db);
    entSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'attendanceFiles', fileId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchLessonModules(uid: string): Promise<LessonModule[]> {
  const path = 'lessonModules';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          classId: String(data.classId),
          className: String(data.className),
          subject: String(data.subject),
          dateStr: String(data.dateStr),
          title: String(data.title),
          objective: String(data.objective ?? ''),
          keyFormula: String(data.keyFormula ?? ''),
          homeworkNote: String(data.homeworkNote ?? ''),
          summaryPoints: Array.isArray(data.summaryPoints) ? data.summaryPoints.map(String) : [],
          keyTerms: Array.isArray(data.keyTerms) ? data.keyTerms.map(String) : [],
        };
      })
      .sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLessonModule(
  uid: string,
  input: Omit<LessonModule, 'id' | 'ownerId'>,
  existingModuleId?: string,
): Promise<LessonModule> {
  const moduleId = existingModuleId || generateDocId('mod');
  const path = `lessonModules/${moduleId}`;

  const cleanPayload = {
    className: clampStr(input.className, LIMITS.className),
    subject: clampStr(input.subject, LIMITS.subject),
    dateStr: input.dateStr,
    title: clampStr(input.title, LIMITS.moduleTitle),
    objective: clampStr(input.objective, LIMITS.objective),
    keyFormula: clampStr(input.keyFormula, LIMITS.keyFormula),
    homeworkNote: clampStr(input.homeworkNote, LIMITS.homeworkNote),
    summaryPoints: input.summaryPoints
      .map((p) => clampStr(p, LIMITS.summaryPoint))
      .filter(Boolean)
      .slice(0, LIMITS.summaryPointsMax),
    keyTerms: input.keyTerms
      .map((k) => clampStr(k, LIMITS.keyTerm))
      .filter(Boolean)
      .slice(0, LIMITS.keyTermsMax),
  };

  try {
    const ref = doc(db, 'lessonModules', moduleId);
    if (existingModuleId) {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        classId: input.classId,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: moduleId,
      ownerId: uid,
      classId: input.classId,
      ...cleanPayload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLessonModule(uid: string, moduleId: string): Promise<void> {
  const path = `lessonModules/${moduleId}`;
  try {
    const qSnap = await getDocs(
      query(collection(db, 'lessonModules', moduleId, 'questions'), where('ownerId', '==', uid), limit(100)),
    );
    const batch = writeBatch(db);
    qSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'lessonModules', moduleId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchModuleQuestions(uid: string, moduleId: string): Promise<AssessmentQuestion[]> {
  const path = `lessonModules/${moduleId}/questions`;
  try {
    const q = query(collection(db, 'lessonModules', moduleId, 'questions'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          moduleId: String(data.moduleId),
          order: Number(data.order ?? 0),
          questionType: (data.questionType as AssessmentQuestion['questionType']) || 'mcq',
          prompt: String(data.prompt),
          options: Array.isArray(data.options) ? data.options.map(String) : [],
          correctIndex: Number(data.correctIndex ?? 0),
          explanation: String(data.explanation ?? ''),
          classOutcome: (data.classOutcome as ClassOutcome) || 'unanswered',
        };
      })
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssessmentQuestion(
  uid: string,
  moduleId: string,
  input: Omit<AssessmentQuestion, 'id' | 'ownerId' | 'moduleId'>,
  existingQuestionId?: string,
): Promise<AssessmentQuestion> {
  const questionId = existingQuestionId || generateDocId('q');
  const path = `lessonModules/${moduleId}/questions/${questionId}`;

  const cleanPayload = {
    order: Math.min(100, Math.max(0, input.order)),
    questionType: input.questionType,
    prompt: clampStr(input.prompt, LIMITS.questionPrompt),
    options: input.options
      .map((o) => clampStr(o, LIMITS.optionMaxLen))
      .filter(Boolean)
      .slice(0, LIMITS.optionsMax),
    correctIndex: Math.min(4, Math.max(-1, input.correctIndex)),
    explanation: clampStr(input.explanation, LIMITS.explanation),
    classOutcome: input.classOutcome,
  };

  try {
    const ref = doc(db, 'lessonModules', moduleId, 'questions', questionId);
    if (existingQuestionId) {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        moduleId,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: questionId,
      ownerId: uid,
      moduleId,
      ...cleanPayload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateQuestionOutcome(
  moduleId: string,
  questionId: string,
  classOutcome: ClassOutcome,
): Promise<void> {
  const path = `lessonModules/${moduleId}/questions/${questionId}`;
  try {
    await updateDoc(doc(db, 'lessonModules', moduleId, 'questions', questionId), {
      classOutcome,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAssessmentQuestion(moduleId: string, questionId: string): Promise<void> {
  const path = `lessonModules/${moduleId}/questions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'lessonModules', moduleId, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
