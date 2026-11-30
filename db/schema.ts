import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    fullName: text("full_name").notNull(),
    birthDate: date("birth_date").notNull(),
    passwordHash: text("password_hash").notNull(),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    verificationCodeHash: text("verification_code_hash"),
    verificationExpiresAt: timestamp("verification_expires_at", { withTimezone: true }),
    role: text("role").notNull().default("teacher"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    check("users_role_check", sql`${table.role} in ('teacher', 'admin')`),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    actorEmail: text("actor_email").notNull(),
    eventType: text("event_type").notNull(),
    eventLabel: text("event_label").notNull(),
    metadata: jsonb("metadata").$type<Record<string, string | number | boolean | null>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_user_id_idx").on(table.userId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ],
).enableRLS();

export const anonymousMessages = pgTable(
  "anonymous_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    body: text("body").notNull(),
    status: text("status").notNull().default("unread"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("anonymous_messages_status_idx").on(table.status),
    index("anonymous_messages_created_at_idx").on(table.createdAt),
    check("anonymous_messages_status_check", sql`${table.status} in ('unread', 'read')`),
  ],
).enableRLS();

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const teacherProfiles = pgTable("teacher_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  schoolName: text("school_name").notNull().default(""),
  schoolNationalId: text("school_national_id").notNull().default(""),
  schoolLogo: text("school_logo"),
  stateLogo: text("state_logo"),
  certificateSettings: jsonb("certificate_settings").$type<Record<string, unknown>>().notNull().default({}),
  directorate: text("directorate").notNull().default("يطا"),
  academicYear: text("academic_year").notNull().default("2026/2027"),
  ...timestamps,
});

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("subjects_teacher_name_unique").on(table.teacherProfileId, table.name)],
);

export const classes = pgTable(
  "classes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    stage: text("stage").notNull().default("basic"),
    ...timestamps,
  },
  (table) => [uniqueIndex("classes_teacher_name_unique").on(table.teacherProfileId, table.name)],
);

export const teachingAssignments = pgTable(
  "teaching_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("assignments_class_id_idx").on(table.classId),
    index("assignments_subject_id_idx").on(table.subjectId),
    uniqueIndex("assignments_teacher_class_subject_unique").on(
      table.teacherProfileId,
      table.classId,
      table.subjectId,
    ),
  ],
);

export const students = pgTable(
  "students",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
    status: text("status").notNull().default("منتظم"),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    index("students_user_id_idx").on(table.userId),
    uniqueIndex("students_class_name_unique").on(table.classId, table.name),
  ],
);

export const gradebooks = pgTable(
  "gradebooks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    academicYear: text("academic_year").notNull(),
    stage: text("stage").notNull(),
    shortExam1Weight: integer("short_exam_1_weight").notNull().default(10),
    midtermExamWeight: integer("midterm_exam_weight").notNull().default(20),
    shortExam2Weight: integer("short_exam_2_weight").notNull().default(10),
    qualitativeWeight: integer("qualitative_weight").notNull().default(20),
    finalExamWeight: integer("final_exam_weight").notNull().default(40),
    ...timestamps,
  },
  (table) => [
    index("gradebooks_class_id_idx").on(table.classId),
    index("gradebooks_subject_id_idx").on(table.subjectId),
    uniqueIndex("gradebooks_teacher_class_subject_year_unique").on(
      table.teacherProfileId,
      table.classId,
      table.subjectId,
      table.academicYear,
    ),
  ],
);

export const gradeRecords = pgTable(
  "grade_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gradebookId: uuid("gradebook_id")
      .notNull()
      .references(() => gradebooks.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    participation10: numeric("participation_10", { precision: 5, scale: 2 }),
    firstExam20: numeric("first_exam_20", { precision: 5, scale: 2 }),
    activities10: numeric("activities_10", { precision: 5, scale: 2 }),
    secondExam20: numeric("second_exam_20", { precision: 5, scale: 2 }),
    finalExam40: numeric("final_exam_40", { precision: 5, scale: 2 }),
    notes: text("notes").notNull().default(""),
    ...timestamps,
  },
  (table) => [
    index("grade_records_student_id_idx").on(table.studentId),
    uniqueIndex("grade_records_book_student_unique").on(table.gradebookId, table.studentId),
  ],
);

export const attendanceBooks = pgTable(
  "attendance_books",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    academicYear: text("academic_year").notNull(),
    rowsCount: integer("rows_count").notNull().default(47),
    augustFullyShaded: boolean("august_fully_shaded").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    index("attendance_books_class_id_idx").on(table.classId),
    uniqueIndex("attendance_books_teacher_class_year_unique").on(
      table.teacherProfileId,
      table.classId,
      table.academicYear,
    ),
  ],
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attendanceBookId: uuid("attendance_book_id")
      .notNull()
      .references(() => attendanceBooks.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    attendanceDate: date("attendance_date").notNull(),
    status: text("status").notNull(),
    ...timestamps,
  },
  (table) => [
    index("attendance_records_student_id_idx").on(table.studentId),
    uniqueIndex("attendance_records_book_student_date_unique").on(
      table.attendanceBookId,
      table.studentId,
      table.attendanceDate,
    ),
  ],
);

export type User = typeof users.$inferSelect;
export type TeacherProfile = typeof teacherProfiles.$inferSelect;

export const awardCertificates = pgTable(
  "award_certificates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    teacherProfileId: uuid("teacher_profile_id")
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: "cascade" }),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "set null" }),
    studentName: text("student_name").notNull(),
    className: text("class_name").notNull(),
    teacherName: text("teacher_name").notNull(),
    managerName: text("manager_name").notNull(),
    academicYear: text("academic_year").notNull().default("2026/2027"),
    reason: text("reason").notNull().default(""),
    awardType: text("award_type").notNull().default("excellence"),
    gender: text("gender").notNull().default("male"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("award_certificates_user_id_idx").on(table.userId),
    index("award_certificates_teacher_class_idx").on(table.teacherProfileId, table.className),
    index("award_certificates_created_at_idx").on(table.createdAt),
  ],
);

export type AwardCertificate = typeof awardCertificates.$inferSelect;
