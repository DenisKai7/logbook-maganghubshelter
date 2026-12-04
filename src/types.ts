export type Role = 'Peserta' | 'Mentor' | 'HR';
export type ItemStatus = 'Menunggu' | 'Disetujui' | 'Revisi' | 'Ditolak';

export const ACTIVITY_STATUS_OPTIONS = [
  'Done',
  'On Progress',
  'Cancelled',
  'Rescheduled'
] as const;
export type ActivityStatus = typeof ACTIVITY_STATUS_OPTIONS[number];

export const TARGET_STATUS_OPTIONS = [
  'Achieved',
  'In Progress',
  'Not Achieved',
  'Exceeded',
  'N/A'
] as const;
export type TargetStatus = typeof TARGET_STATUS_OPTIONS[number];

export const KANBAN_PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type KanbanPriority = typeof KANBAN_PRIORITY_OPTIONS[number];

// ponytail: status yang bisa diinput peserta dibatasi sesuai instruksi (To Do, In Progress, Done, Canceled).
// Jika nanti ingin menambahkan 'Blocked' lagi, expand array ini dan update dropdown validasi spreadsheet.
export const KANBAN_STATUS_OPTIONS = ['To Do', 'In Progress', 'Done', 'Canceled'] as const;
export type KanbanStatus = typeof KANBAN_STATUS_OPTIONS[number];

// Status review kanban: Ditugaskan = baru dibuat mentor, Menunggu = sudah diupdate peserta menunggu review mentor
export const KANBAN_REVIEW_OPTIONS = ['Ditugaskan', 'Menunggu', 'Disetujui', 'Revisi', 'Ditolak'] as const;
export type KanbanReview = typeof KANBAN_REVIEW_OPTIONS[number];

// ponytail: status tugas yang dapat diubah oleh peserta magang.
export const KANBAN_PARTICIPANT_STATUS_OPTIONS = ['To Do', 'In Progress'] as const;
export type KanbanParticipantStatus = typeof KANBAN_PARTICIPANT_STATUS_OPTIONS[number];

// ponytail: status kanban yang mengunci task agar peserta tidak bisa edit lagi.
export const KANBAN_LOCKED_REVIEW_OPTIONS = ['Disetujui', 'Ditolak'] as const;
export type KanbanLockedReview = typeof KANBAN_LOCKED_REVIEW_OPTIONS[number];

export interface KanbanHistoryEntry {
  timestamp: string;
  review: KanbanReview | string;
  statusTask: KanbanStatus | string;
  note: string;
  actor: 'Peserta' | 'Mentor' | string;
}

// Chat messages for task discussion between participant and mentor
export interface KanbanChatMessage {
  timestamp: string;
  sender: 'Peserta' | 'Mentor' | string;
  message: string;
}

export interface KanbanChat {
  messages: KanbanChatMessage[];
}

export const DAILY_REVIEW_OPTIONS = ['Menunggu', 'Disetujui', 'Revisi', 'Ditolak'] as const;
export type DailyReview = typeof DAILY_REVIEW_OPTIONS[number];

export interface User {
  userId: string;
  nama: string;
  email: string;
  role: Role;
  divisi: string;
  mentorId?: string;
}

export interface MenteeSummary {
  userId: string;
  nama: string;
  divisi: string;
}

export interface KanbanItem {
  No?: string | number;
  Task?: string;
  Peserta?: string;
  User?: string;
  Priority?: KanbanPriority | string;
  Status?: KanbanStatus | string;
  'Due Date'?: string;
  Due_Date?: string;
  dueDate?: string;
  Start?: string;
  'Start Date'?: string;
  End?: string;
  'End Date'?: string;
  Evidence?: string;
  Review?: KanbanReview | string;
  Notes?: string;
  User_ID?: string;
  Mentor_ID?: string;
  _rowIndex?: number;

  // ponytail: fitur Ajukan Review per task kanban. Peserta centang saat ingin mentor meninjau.
  Ajukan_Review?: string;
  ajukanReview?: boolean | string;

  // ponytail: riwayat perubahan status kanban (JSON string) untuk dashboard mentor
  History?: string;
  history?: Array<{ timestamp: string; review: string; statusTask: string; note: string; actor: string }>;

  // Chat messages between participant and mentor for task discussion
  Chat?: string;
  chat?: KanbanChatMessage[];

  // Backward compatibility fields with WeeklyPlan
  Plan_ID?: string;
  Tanggal_Input?: string;
  Minggu_Ke?: string;
  Nama_Peserta?: string;
  Target_Mingguan?: string;
  Catatan_Mentor?: string;
}

// Accessor helpers for Kanban
export function getKanbanNo(k: KanbanItem, index?: number): string {
  if (k.No !== undefined && k.No !== '') return String(k.No);
  if (k.Plan_ID) return String(k.Plan_ID).replace('WP-', '');
  return index !== undefined ? String(index + 1) : '1';
}

export function getKanbanTask(k: KanbanItem): string {
  return k.Task || k.Target_Mingguan || '-';
}

export function getKanbanPeserta(k: KanbanItem, users?: Array<User | MenteeSummary>): string {
  if (k.Peserta && k.Peserta.trim() !== '') return k.Peserta.trim();
  if (k.Nama_Peserta && k.Nama_Peserta.trim() !== '') return k.Nama_Peserta.trim();
  if (k.User && k.User.trim() !== '') return k.User.trim();
  if (k.User_ID && users) {
    const found = users.find(u => String(u.userId).trim() === String(k.User_ID).trim());
    if (found) return found.nama;
  }
  return '-';
}

export function getKanbanUser(k: KanbanItem, _users?: Array<User | MenteeSummary>): string {
  return k.User || '-';
}

export function getKanbanPriority(k: KanbanItem): KanbanPriority {
  const p = (k.Priority || 'Medium') as KanbanPriority;
  return KANBAN_PRIORITY_OPTIONS.includes(p) ? p : 'Medium';
}

export function getKanbanStatus(k: KanbanItem): KanbanStatus {
  const s = (k.Status || 'To Do') as KanbanStatus;
  // Status field pada spreadsheet hanya boleh berisi status kerja (To Do, In Progress, Done, Canceled).
  // Status review (Menunggu/Disetujui/Revisi/Ditolak) sudah dipindah ke kolom Review.
  if (KANBAN_STATUS_OPTIONS.includes(s)) return s;
  return 'To Do';
}

export function getKanbanDueDate(k: KanbanItem): string {
  return k['Due Date'] || k.Due_Date || k.dueDate || k.Minggu_Ke || '-';
}

export function getKanbanStartDate(k: KanbanItem): string {
  return k['Start Date'] || k.Start || '-';
}

export function getKanbanEndDate(k: KanbanItem): string {
  return k['End Date'] || k.End || '-';
}

export function getKanbanReview(k: KanbanItem): KanbanReview {
  const r = (k.Review || (KANBAN_REVIEW_OPTIONS.includes(k.Status as any) ? k.Status : '') || 'Menunggu') as KanbanReview;
  if (KANBAN_REVIEW_OPTIONS.includes(r)) return r;
  return 'Menunggu';
}

export function getKanbanAjukanReview(k: KanbanItem): boolean {
  const raw = k.Ajukan_Review ?? k.ajukanReview ?? '';
  const str = String(raw).trim().toLowerCase();
  return str === 'true' || str === 'yes' || str === 'ya' || str === '1' || str === '✓';
}

export function getKanbanHistory(k: KanbanItem): Array<{ timestamp: string; review: string; statusTask: string; note: string; actor: string }> {
  if (k.history && Array.isArray(k.history)) return k.history;
  try {
    const raw = k.History || '';
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore parse errors
  }
  return [];
}

export function getKanbanNotes(k: KanbanItem): string {
  return k.Notes || k.Catatan_Mentor || '';
}

export function getKanbanEvidence(k: KanbanItem): string {
  return k.Evidence || '';
}

export function getKanbanChat(k: KanbanItem): KanbanChatMessage[] {
  if (k.chat && Array.isArray(k.chat)) return k.chat;
  try {
    const raw = k.Chat || '';
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore parse errors
  }
  return [];
}

// ponytail: cek apakah task ini berasal dari mentor (ditugaskan)
export function isKanbanAssignedByMentor(k: KanbanItem): boolean {
  // Task yang ditugaskan mentor memiliki Review 'Ditugaskan' atau status awalnya dari mentor.
  // Jika Review masih 'Ditugaskan' berarti baru ditugaskan oleh mentor.
  // Jika Review berubah (Menunggu/Revisi/Disetujui/Ditolak), kita periksa User field:
  // Jika User (yang menugaskan) bukan peserta itu sendiri, maka asalnya dari mentor.
  const review = getKanbanReview(k);
  if (review === 'Ditugaskan') return true;
  // Jika user/task creator bukan peserta, asumsikan dari mentor
  const user = getKanbanUser(k);
  const peserta = getKanbanPeserta(k);
  if (user && user !== '-' && user !== peserta) return true;
  return false;
}

// ponytail: cek apakah peserta masih boleh mengedit kanban
export function isKanbanEditableByPeserta(k: KanbanItem): boolean {
  // Jika task ditugaskan dari mentor, judul task dikunci dan peserta tidak bisa edit tasknya.
  if (isKanbanAssignedByMentor(k)) return false;
  const review = getKanbanReview(k);
  // Peserta boleh edit jika review belum final (Disetujui/Ditolak).
  // Review Disetujui di task In Progress masih boleh diedit untuk diajukan ulang.
  if (review === 'Ditolak') return false;
  if (review === 'Disetujui') {
    // Hanya boleh edit jika task belum Done/Canceled
    const status = getKanbanStatus(k);
    return status === 'To Do' || status === 'In Progress';
  }
  return true;
}

// ponytail: cek apakah peserta boleh mengubah status task kanban
export function isKanbanStatusEditableByPeserta(k: KanbanItem): boolean {
  // Jika task ditugaskan dari mentor, peserta masih boleh update status To Do / In Progress
  // namun tidak boleh Done / Canceled.
  const review = getKanbanReview(k);
  if (review === 'Ditolak') return false;
  if (review === 'Disetujui') {
    const status = getKanbanStatus(k);
    return status === 'To Do' || status === 'In Progress';
  }
  return true;
}

// Aliased for legacy code
export type WeeklyPlan = KanbanItem;

export interface DailyActivity {
  // Spreadsheet Schema (Personal Daily Activities)
  No?: string | number;
  Date?: string;
  Start?: string;
  End?: string;
  Duration?: string | number;
  Activities?: string;
  'Activities Status'?: string;
  Activities_Status?: string;
  'Target Desc'?: string;
  Target_Desc?: string;
  'Target Status'?: string;
  Target_Status?: string;
  Note?: string;
  'Achieved Target Evidence'?: string;
  Achieved_Target_Evidence?: string;
  User_ID?: string;
  Nama_Peserta?: string;
  Mentor_ID?: string;
  'Status Review'?: string;
  Status_Review?: string;
  _rowIndex?: number;

  // Legacy & Compatibility Fields
  Log_ID?: string;
  Tanggal?: string;
  Kategori?: string;
  Deskripsi_Aktivitas?: string;
  Output_Link?: string;
  Kendala?: string;
  Status?: DailyReview | string;
  Catatan_Mentor?: string;
  rowIndex?: number;
}

export interface HRData {
  today: string;
  users: User[];
  kanbanItems?: KanbanItem[];
  weeklyPlans: WeeklyPlan[];
  dailyActivities: DailyActivity[];
}

export interface HRData {
  today: string;
  users: User[];
  kanbanItems?: KanbanItem[];
  weeklyPlans: WeeklyPlan[];
  dailyActivities: DailyActivity[];
}

// Helper: daily activity boleh di-edit/hapus oleh peserta hanya saat status review Menunggu
export function isDailyEditable(d: DailyActivity): boolean {
  const review = getDailyStatusReview(d);
  return review === 'Menunggu';
}

// Accessor helpers to seamlessly support both new and legacy formats
export function getDailyNo(d: DailyActivity, index?: number): string {
  if (d.No !== undefined && d.No !== '') return String(d.No);
  if (d.Log_ID) return String(d.Log_ID).replace('DA-', '');
  return index !== undefined ? String(index + 1) : '1';
}

export function getDailyDate(d: DailyActivity): string {
  return d.Date || d.Tanggal || '-';
}

export function getDailyStart(d: DailyActivity): string {
  return d.Start || '-';
}

export function getDailyEnd(d: DailyActivity): string {
  return d.End || '-';
}

export function getDailyDuration(d: DailyActivity): string {
  if (d.Duration !== undefined && d.Duration !== '' && d.Duration !== null) {
    return String(d.Duration);
  }
  return '-';
}

export function getDailyActivities(d: DailyActivity): string {
  return d.Activities || d.Deskripsi_Aktivitas || '-';
}

export function getDailyActivitiesStatus(d: DailyActivity): string {
  // Status Review (Menunggu/Disetujui/Revisi/Ditolak) TIDAK boleh override Activities Status
  const statusReview = d['Status Review'] || d.Status_Review || d.Status;
  const actStatus = d['Activities Status'] || d.Activities_Status;
  if (actStatus) return actStatus;
  // Jika Status memang berupa activities status (Done/On Progress/Cancelled/Rescheduled), gunakan
  const validActivityStatuses = ['Done', 'On Progress', 'Cancelled', 'Rescheduled'];
  if (statusReview && validActivityStatuses.includes(statusReview)) return statusReview;
  return 'Done';
}

export function getDailyTargetDesc(d: DailyActivity): string {
  return d['Target Desc'] || d.Target_Desc || '-';
}

export function getDailyTargetStatus(d: DailyActivity): string {
  return d['Target Status'] || d.Target_Status || '-';
}

export function getDailyNote(d: DailyActivity): string {
  return d.Note || d.Catatan_Mentor || d.Kendala || '-';
}

export function getDailyEvidence(d: DailyActivity): string {
  return d['Achieved Target Evidence'] || d.Achieved_Target_Evidence || d.Output_Link || '';
}

export function getDailyStatusReview(d: DailyActivity): string {
  return d['Status Review'] || d.Status_Review || d.Status || 'Menunggu';
}

export function isTotalSummaryRow(d: DailyActivity): boolean {
  const no = String(d.No || '').toUpperCase();
  const acts = String(d.Activities || d.Deskripsi_Aktivitas || '').toLowerCase();
  return no.includes('TOTAL') || acts.includes('0 aktivitas') || acts.includes('total aktivitas');
}

export function getDailyMenteeName(d: DailyActivity, users?: Array<User | MenteeSummary>): string {
  if (d.Nama_Peserta && d.Nama_Peserta.trim() !== '' && d.Nama_Peserta !== '-') {
    return d.Nama_Peserta.trim();
  }
  if (d.User_ID && users) {
    const found = users.find(u => String(u.userId).trim() === String(d.User_ID).trim());
    if (found) return found.nama;
  }
  return '-';
}

export interface PesertaData {
  mentorName: string;
  currentWeek: string;
  today: string;
  kanbanItems?: KanbanItem[];
  weeklyPlans: WeeklyPlan[];
  dailyActivities: DailyActivity[];
}

export interface MentorData {
  mentees: MenteeSummary[];
  mentors?: MenteeSummary[];
  kanbanItems?: KanbanItem[];
  weeklyPlans: WeeklyPlan[];
  dailyActivities: DailyActivity[];
}

export interface HRData {
  today: string;
  users: User[];
  kanbanItems?: KanbanItem[];
  weeklyPlans: WeeklyPlan[];
  dailyActivities: DailyActivity[];
}

export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  message?: string;
  user?: User;
  data?: T;
}
