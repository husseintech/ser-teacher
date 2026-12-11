import { MAX_STUDENTS_PER_CLASS, stageForClassName, type ClassStage } from "./setup-helpers";

/** تحليل نقي (بلا قاعدة بيانات) لملف المدرسة: ورقة الطلاب وورقة المعلمين. */

export const MAX_IMPORT_STUDENTS = 3000;
export const MAX_IMPORT_TEACHERS = 100;

/** مفتاح مطابقة موحّد لأسماء الصفوف والمعلمين (أ/ا، ى/ي، ة/ه، المسافات). */
export function nameKey(value: string) {
  return value.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
}

function clean(value: string, max: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export type StudentInput = { name: string; className: string };
export type TeacherInput = { name: string; classes: string[] };

export type SchoolPlan = {
  classes: { name: string; stage: ClassStage; students: string[] }[];
  teachers: { name: string; classes: string[] }[];
  warnings: string[];
  errors: string[];
};

export function buildSchoolPlan(studentRows: StudentInput[], teacherRows: TeacherInput[]): SchoolPlan {
  const warnings: string[] = [];
  const errors: string[] = [];

  const classMap = new Map<string, { name: string; students: string[]; seen: Set<string> }>();
  const ensureClass = (raw: string) => {
    const display = clean(raw, 60);
    const key = nameKey(display);
    let entry = classMap.get(key);
    if (!entry) {
      entry = { name: display, students: [], seen: new Set() };
      classMap.set(key, entry);
    }
    return entry;
  };

  let withoutClass = 0;
  let duplicates = 0;
  for (const row of studentRows) {
    const name = clean(row.name, 120);
    const className = clean(row.className, 60);
    if (!name && !className) continue;
    if (!name) continue;
    if (!className) {
      withoutClass += 1;
      continue;
    }
    const entry = ensureClass(className);
    const key = nameKey(name);
    if (entry.seen.has(key)) {
      duplicates += 1;
      continue;
    }
    entry.seen.add(key);
    entry.students.push(name);
  }
  if (withoutClass) warnings.push(`${withoutClass} اسم طالب بلا صف تم تجاهله.`);
  if (duplicates) warnings.push(`${duplicates} اسم مكرر داخل نفس الصف تم تجاهله.`);

  const teacherMap = new Map<string, { name: string; classes: Map<string, string> }>();
  const unknownClassWarnings = new Set<string>();
  for (const row of teacherRows) {
    const name = clean(row.name, 120);
    if (!name) continue;
    const key = nameKey(name);
    let entry = teacherMap.get(key);
    if (!entry) {
      entry = { name, classes: new Map() };
      teacherMap.set(key, entry);
    }
    for (const rawClass of row.classes) {
      const display = clean(rawClass, 60);
      if (!display) continue;
      const classKey = nameKey(display);
      if (!classMap.has(classKey)) {
        ensureClass(display);
        unknownClassWarnings.add(display);
      }
      entry.classes.set(classKey, classMap.get(classKey)!.name);
    }
  }
  unknownClassWarnings.forEach((name) => warnings.push(`الصف «${name}» مذكور عند معلم لكن لا طلاب له في ورقة الطلاب.`));

  const assigned = new Set<string>();
  teacherMap.forEach((teacher) => teacher.classes.forEach((_, key) => assigned.add(key)));
  const unassigned = [...classMap.entries()].filter(([key, entry]) => entry.students.length && !assigned.has(key)).map(([, entry]) => entry.name);
  if (unassigned.length) warnings.push(`صفوف ليس لها معلم في ورقة المعلمين: ${unassigned.join("، ")}.`);

  const teachersNoClass = [...teacherMap.values()].filter((teacher) => !teacher.classes.size).map((teacher) => teacher.name);
  if (teachersNoClass.length) warnings.push(`معلمون بلا صفوف سيُتجاهلون: ${teachersNoClass.join("، ")}.`);

  const classes = [...classMap.values()].map((entry) => ({ name: entry.name, stage: stageForClassName(entry.name), students: entry.students }));
  const teachers = [...teacherMap.values()].filter((teacher) => teacher.classes.size).map((teacher) => ({ name: teacher.name, classes: [...teacher.classes.values()] }));

  const totalStudents = classes.reduce((sum, item) => sum + item.students.length, 0);
  if (!totalStudents) errors.push("لا توجد أسماء طلاب في ورقة الطلاب.");
  if (!teachers.length) errors.push("لا يوجد أي معلم له صفوف في ورقة المعلمين.");
  if (totalStudents > MAX_IMPORT_STUDENTS) errors.push(`الحد الأعلى ${MAX_IMPORT_STUDENTS} طالب في الملف الواحد.`);
  if (teachers.length > MAX_IMPORT_TEACHERS) errors.push(`الحد الأعلى ${MAX_IMPORT_TEACHERS} معلم في الملف الواحد.`);
  for (const item of classes) {
    if (item.students.length > MAX_STUDENTS_PER_CLASS) errors.push(`الصف «${item.name}» فيه ${item.students.length} طالبًا والحد الأعلى ${MAX_STUDENTS_PER_CLASS}.`);
  }
  return { classes, teachers, warnings, errors };
}
