import React from 'react';
import {
  KanbanItem,
  User,
  MenteeSummary,
  KANBAN_STATUS_OPTIONS,
  getKanbanNo,
  getKanbanTask,
  getKanbanPeserta,
  getKanbanUser,
  getKanbanPriority,
  getKanbanStatus,
  getKanbanDueDate,
  getKanbanStartDate,
  getKanbanEndDate,
  getKanbanReview,
  getKanbanNotes,
  getKanbanEvidence,
  getKanbanAjukanReview,
  getKanbanHistory,
  getKanbanChat,
  isKanbanEditableByPeserta,
  isKanbanAssignedByMentor,
  KanbanStatus,
  KanbanPriority,
} from '../types';
import { StatusBadge } from './StatusBadge';
import {
  Plus,
  Edit3,
  Trash2,
  ExternalLink,
  ChevronDown,
  MessageSquare,
  Printer,
  Lock,
  Send,
} from 'lucide-react';

import { Modal } from './Modal';

interface Props {
  items: KanbanItem[];
  users?: Array<User | MenteeSummary>;
  currentUser: User;
  editable?: boolean;
  onEdit?: (item: KanbanItem) => void;
  onDelete?: (item: KanbanItem) => void;
  deletingId?: string | null;
  onStatusChange?: (item: KanbanItem, newStatus: KanbanStatus) => void;
  // Mentor Review mode
  mentorMode?: boolean;
  onReview?: (item: KanbanItem) => void;
  onReviewWithNote?: (item: KanbanItem) => void;
  // Chat for assigned tasks
  onSaveChat?: (item: KanbanItem, messages: Array<{ timestamp: string; sender: string; message: string }>) => void;
  onAddNew?: () => void;
  sheetTabs?: string[];
  activeSheetTab?: string;
  onSelectSheetTab?: (tab: string) => void;
  emptyMessage?: string;
}

const PRIORITY_BADGE_STYLE: Record<KanbanPriority, string> = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#252526] dark:text-[#858585] dark:border-[#383838]',
  Medium: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-[#162738] dark:text-[#9cdcfe] dark:border-[#264f78]',
  High: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-[#342c15] dark:text-[#dcdcaa] dark:border-[#5a4d22]',
  Urgent: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-[#341b1d] dark:text-[#f48771] dark:border-[#5c2427]'
};

export const KanbanBoard: React.FC<Props> = ({
  items,
  users,
  currentUser,
  editable = false,
  onEdit,
  onDelete,
  deletingId,
  onStatusChange,
  mentorMode = false,
  onReview,
  onReviewWithNote,
  onSaveChat,
  onAddNew,
  sheetTabs,
  activeSheetTab,
  onSelectSheetTab,
  emptyMessage = 'Belum ada task di lembar Kanban.'
}) => {
  const [chatModalOpen, setChatModalOpen] = React.useState(false);
  const [chatTarget, setChatTarget] = React.useState<KanbanItem | null>(null);
  const [chatMessages, setChatMessages] = React.useState<Array<{ timestamp: string; sender: string; message: string }>>([]);
  const [chatInput, setChatInput] = React.useState('');
  const chatEndRef = React.useRef<HTMLDivElement>(null);

  const openChat = (item: KanbanItem) => {
    setChatTarget(item);
    setChatMessages(getKanbanChat(item));
    setChatInput('');
    setChatModalOpen(true);
  };

  React.useEffect(() => {
    if (chatModalOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatModalOpen, chatMessages]);

  const handleSendChat = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!chatTarget || !chatInput.trim()) return;
    const newMessage = {
      timestamp: new Date().toISOString(),
      sender: currentUser.role === 'Mentor' ? 'Mentor' : 'Peserta',
      message: chatInput.trim(),
    };
    const updated = [...chatMessages, newMessage];
    setChatMessages(updated);
    setChatInput('');
    if (onSaveChat) {
      onSaveChat(chatTarget, updated);
    }
  };

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="bg-white dark:bg-[#252526] p-4 rounded-2xl border border-slate-200/90 dark:border-[#2d2d2d] shadow-xs flex items-center justify-between gap-3 transition-colors duration-200">
        <span className="text-xs text-slate-400 dark:text-[#858585] font-mono">
          {items.length} Task Terdaftar
        </span>
        {onAddNew && (
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0b4e8c] hover:bg-[#083b6b] dark:bg-[#0e639c] dark:hover:bg-[#1177bb] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Task Kanban</span>
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* SPREADSHEET TABLE VIEW */}
      {/* ========================================================= */}
      <div className="w-full bg-white dark:bg-[#1e1e1e] rounded-2xl border border-slate-300 dark:border-[#2d2d2d] shadow-sm overflow-hidden transition-colors duration-200">
        {/* Header Banner */}
        <div className="bg-slate-50 dark:bg-[#252526] px-4 py-2 border-b border-slate-200 dark:border-[#2d2d2d] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            <span className="font-semibold text-xs text-slate-800 dark:text-white">
              Kanban
            </span>
            <span className="text-[11px] text-slate-400 dark:text-[#858585]">
              (Project &amp; Weekly Kanban Sheet)
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-[#858585]">
            {items.length} Baris Task
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#16325B] dark:bg-[#0f243d] text-white font-bold text-[11px] tracking-wide select-none">
                <th className="py-2.5 px-3 text-center border-r border-blue-900/50 w-12 font-bold">
                  No
                </th>
                <th className="py-2.5 px-4 border-r border-blue-900/50 min-w-[240px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>Task</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3.5 border-r border-blue-900/50 min-w-[140px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>Peserta</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3.5 border-r border-blue-900/50 min-w-[120px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>User</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 text-center border-r border-blue-900/50 min-w-[100px] whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>Priority</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 text-center border-r border-blue-900/50 min-w-[110px] whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>Status</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 border-r border-blue-900/50 min-w-[120px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>Due Date</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-2.5 text-center border-r border-blue-900/50 w-20 whitespace-nowrap">
                  <span>Start</span>
                </th>
                <th className="py-2.5 px-2.5 text-center border-r border-blue-900/50 w-20 whitespace-nowrap">
                  <span>End</span>
                </th>
                <th className="py-2.5 px-3.5 border-r border-blue-900/50 min-w-[160px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>Evidence</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 text-center border-r border-blue-900/50 min-w-[120px] whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>Review</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3.5 border-r border-blue-900/50 min-w-[160px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>Notes</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3.5 border-r border-blue-900/50 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>History Log</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                <th className="py-2.5 px-3.5 border-r border-blue-900/50 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>Chat</span>
                    <ChevronDown className="w-3 h-3 text-blue-200/70" />
                  </div>
                </th>
                {(editable || mentorMode) && (
                  <th className="py-2.5 px-3 text-center w-28 whitespace-nowrap">
                    Aksi
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/80 dark:divide-[#2d2d2d] text-slate-800 dark:text-[#cccccc]">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={editable || mentorMode ? 15 : 14}
                    className="py-12 text-center text-slate-400 dark:text-[#858585] bg-slate-50/50 dark:bg-[#252526]"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => {
                  const no = getKanbanNo(item, idx);
                  const task = getKanbanTask(item);
                  const pesertaStr = getKanbanPeserta(item, users);
                  const userStr = getKanbanUser(item);
                  const priority = getKanbanPriority(item);
                  const status = getKanbanStatus(item);
                  const dueDate = getKanbanDueDate(item);
                  const review = getKanbanReview(item);
                  const notes = getKanbanNotes(item);
                  const evidence = getKanbanEvidence(item);
                  const ajukanReview = getKanbanAjukanReview(item);
                  const history = getKanbanHistory(item).filter(
                    h => h.actor === 'Mentor' && ['Ditugaskan', 'Menunggu', 'Revisi', 'Disetujui', 'Ditolak'].includes(h.review)
                  );
                  const chatMessages = getKanbanChat(item);
                  const lastChat = chatMessages[chatMessages.length - 1];
                  const isAssignedByMentor = isKanbanAssignedByMentor(item);
                  const isLocked = !isKanbanEditableByPeserta(item);
                  // ponytail: chat aktif jika task sudah diajukan review (ajukanReview=true) atau review sudah Menunggu/Disetujui/Revisi/Ditolak
                  const chatEnabled = getKanbanAjukanReview(item) || ['Menunggu', 'Disetujui', 'Revisi', 'Ditolak'].includes(getKanbanReview(item));
                  const showChatButton = editable || mentorMode;

                  return (
                    <tr
                      key={item.Plan_ID || `${no}-${idx}`}
                      className="hover:bg-blue-50/70 dark:hover:bg-[#2a2d2e] bg-[#edf7ed] even:bg-[#e4f3e2] dark:bg-[#1e1e1e] dark:even:bg-[#252526] transition-colors border-b border-[#cfe6ce] dark:border-[#2d2d2d]"
                    >
                      <td className="py-2.5 px-2 text-center font-mono font-semibold text-slate-700 dark:text-[#858585] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {no}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        <div className="flex items-start gap-1.5 whitespace-pre-line max-w-sm">
                          {isAssignedByMentor && (
                            <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-[#858585] shrink-0 mt-0.5" />
                          )}
                          <span>{task}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap font-medium text-slate-800 dark:text-[#cccccc] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {pesertaStr}
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700 dark:text-[#cccccc] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {userStr}
                      </td>
                      <td className="py-2.5 px-3 text-center border-r border-[#cfe6ce] dark:border-[#2d2d2d] whitespace-nowrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${PRIORITY_BADGE_STYLE[priority]}`}
                        >
                          {priority}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center border-r border-[#cfe6ce] dark:border-[#2d2d2d] whitespace-nowrap">
                        {onStatusChange ? (
                          <select
                            value={status}
                            disabled={isLocked}
                            onChange={(e) => onStatusChange(item, e.target.value as KanbanStatus)}
                            className="text-[11px] font-semibold rounded px-1.5 py-0.5 border border-slate-200 dark:border-[#383838] bg-white/70 dark:bg-[#1e1e1e] text-slate-700 dark:text-[#cccccc] focus:outline-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {KANBAN_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-800 dark:text-white">
                            {status}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-[#cccccc] border-r border-[#cfe6ce] dark:border-[#2d2d2d] whitespace-nowrap">
                        {dueDate}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono text-slate-700 dark:text-[#cccccc] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {getKanbanStartDate(item) === '-' ? '-' : getKanbanStartDate(item)}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono text-slate-700 dark:text-[#cccccc] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {getKanbanEndDate(item) === '-' ? '-' : getKanbanEndDate(item)}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-[#858585] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {evidence ? (
                          <a
                            href={evidence.startsWith('http') ? evidence : `https://${evidence}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#0b4e8c] dark:text-[#9cdcfe] hover:underline font-mono text-[11px] truncate max-w-[150px]"
                          >
                            <span className="truncate">{evidence}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-slate-400 dark:text-[#666666]">-</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center border-r border-[#cfe6ce] dark:border-[#2d2d2d] whitespace-nowrap">
                        {mentorMode ? (
                          <button
                            onClick={() => {
                              if (ajukanReview) {
                                onReviewWithNote && onReviewWithNote(item);
                              }
                            }}
                            disabled={!ajukanReview}
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold rounded px-2 py-0.5 border border-slate-200 dark:border-[#383838] focus:outline-none ${
                              ajukanReview
                                ? 'bg-white/70 dark:bg-[#1e1e1e] text-slate-700 dark:text-[#cccccc] hover:bg-slate-50 dark:hover:bg-[#252526] cursor-pointer'
                                : 'bg-slate-100 dark:bg-[#2d2d2d] text-slate-400 dark:text-[#858585] cursor-not-allowed'
                            }`}
                            title={ajukanReview ? 'Klik untuk update status review & catatan' : 'Peserta belum mengajukan review. Task terkunci sementara.'}
                          >
                            <StatusBadge status={review} size="sm" />
                            <MessageSquare className={`w-3 h-3 ${ajukanReview ? 'text-slate-400 dark:text-[#858585]' : 'text-slate-300 dark:text-[#666666]'}`} />
                          </button>
                        ) : (
                          <StatusBadge status={review} size="sm" />
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-[#858585] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        <div className="whitespace-pre-line max-w-[200px] text-[11px]">
                          {notes || <span className="text-slate-400 dark:text-[#666666]">-</span>}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-[#858585] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {history.length > 0 ? (
                          <ul className="space-y-1">
                            {history.map((h: { timestamp: string; review: string; statusTask: string; actor: string; note?: string }, hIdx: number) => (
                              <li
                                key={hIdx}
                                className="text-[10px] text-slate-600 dark:text-[#cccccc] bg-slate-50 dark:bg-[#1e1e1e] rounded px-2 py-1 border border-slate-200 dark:border-[#383838]"
                              >
                                <span className="font-mono text-[9px] text-slate-400 dark:text-[#858585]">
                                  {new Date(h.timestamp).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </span>
                                <span className="mx-1">•</span>
                                <span className="font-semibold">{h.statusTask}</span>
                                <span className="mx-1">→</span>
                                <span className={
                                  h.review === 'Disetujui'
                                    ? 'text-emerald-700 dark:text-[#4ec9b0]'
                                    : h.review === 'Ditolak'
                                    ? 'text-rose-700 dark:text-[#f48771]'
                                    : 'text-amber-700 dark:text-[#dcdcaa]'
                                }>
                                  {h.review}
                                </span>
                                <span className="ml-1 text-slate-400 dark:text-[#858585]">({h.actor})</span>
                                {h.note && (
                                  <div className="mt-0.5 text-slate-500 dark:text-[#858585] italic truncate max-w-[180px]" title={h.note}>
                                    “{h.note}”
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-slate-400 dark:text-[#666666] text-[11px] italic">-</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-[#858585] border-r border-[#cfe6ce] dark:border-[#2d2d2d]">
                        {chatEnabled ? (
                          chatMessages.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => openChat(item)}
                              className="w-full text-left"
                            >
                              <div className="text-[10px] text-slate-500 dark:text-[#858585]">
                                {chatMessages.length} pesan
                              </div>
                              <div className="text-[11px] text-slate-700 dark:text-[#cccccc] truncate max-w-[180px]">
                                <span className="font-semibold">{lastChat?.sender}:</span> {lastChat?.message}
                              </div>
                              <div className="text-[9px] text-slate-400 dark:text-[#858585] mt-0.5">
                                {lastChat && new Date(lastChat.timestamp).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openChat(item)}
                              className="text-[11px] text-[#0b4e8c] dark:text-[#9cdcfe] hover:underline"
                            >
                              Mulai chat
                            </button>
                          )
                        ) : (
                          <span className="text-slate-400 dark:text-[#666666] text-[10px] italic">Aktif setelah ajukan review</span>
                        )}
                      </td>
                      {(editable || mentorMode) && (
                        <td className="py-2.5 px-2 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            {editable && !isLocked && onEdit && (
                              <button
                                type="button"
                                onClick={() => onEdit(item)}
                                className="p-1.5 text-slate-500 hover:text-[#0b4e8c] dark:hover:text-white rounded-lg hover:bg-white dark:hover:bg-[#383838] transition-colors cursor-pointer border border-slate-300 dark:border-[#383838]"
                                title="Edit Task"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {editable && !isLocked && onDelete && (
                              <button
                                type="button"
                                onClick={() => onDelete(item)}
                                disabled={deletingId === (item.Plan_ID || String(no))}
                                className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-[#341b1d] transition-colors cursor-pointer disabled:opacity-50 border border-slate-300 dark:border-[#383838]"
                                title="Hapus Task"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {editable && isLocked && (
                              <span className="text-[10px] text-slate-400 dark:text-[#858585] italic">
                                {review === 'Ditolak' ? 'task ditolak' : 'task selesai'}
                              </span>
                            )}

                            {mentorMode && onReview && (
                              <button
                                type="button"
                                onClick={() => onReview(item)}
                                className="p-1.5 text-slate-600 dark:text-[#cccccc] hover:text-[#0b4e8c] dark:hover:text-white rounded hover:bg-white dark:hover:bg-[#252526] border border-slate-300 dark:border-[#383838] transition-colors cursor-pointer"
                                title="Lihat / Print Laporan"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {showChatButton && (
                              <button
                                type="button"
                                onClick={() => chatEnabled ? openChat(item) : null}
                                disabled={!chatEnabled}
                                className={`p-1.5 rounded-lg border border-slate-300 dark:border-[#383838] transition-colors ${
                                  chatEnabled
                                    ? 'text-slate-500 hover:text-[#0b4e8c] dark:hover:text-white hover:bg-white dark:hover:bg-[#383838] cursor-pointer'
                                    : 'text-slate-300 dark:text-[#666666] cursor-not-allowed'
                                }`}
                                title={chatEnabled
                                  ? (mentorMode ? "Diskusi dengan Peserta" : "Diskusi dengan Mentor")
                                  : 'Chat tersedia setelah mengajukan review'}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          {mentorMode && !ajukanReview && (
                            <div className="mt-1 text-[10px] text-slate-400 dark:text-[#858585] italic">
                              belum diajukan review
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* WhatsApp-style Chat Modal */}
      {chatTarget && (
        <div
          className={`fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4 transition-opacity duration-200 ${chatModalOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        >
          <div
            className="absolute inset-0 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs"
            onClick={() => setChatModalOpen(false)}
          />
          <div
            className="relative w-full sm:max-w-2xl h-[100dvh] sm:h-[min(100dvh,44rem)] sm:rounded-2xl bg-[#f0f2f5] dark:bg-[#111b21] flex flex-col overflow-hidden shadow-2xl animate-fade-in-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Header WA */}
            <div className="flex items-center gap-3 px-3 py-2.5 sm:px-4 sm:py-3 bg-[#0b4e8c] dark:bg-[#202c33] text-white shrink-0 sm:rounded-t-2xl">
              <button
                type="button"
                onClick={() => setChatModalOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-full transition-colors"
                aria-label="Kembali"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m7 7l-7-7 7-7" /></svg>
              </button>
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold truncate">{getKanbanPeserta(chatTarget, users)}</h3>
                <p className="text-[11px] text-white/80 truncate">{getKanbanTask(chatTarget)}</p>
              </div>
              <button
                type="button"
                onClick={() => setChatModalOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-full transition-colors"
                aria-label="Tutup"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            {/* Chat background pattern */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-1 bg-[#e5ddd5] dark:bg-[#0b141a] bg-opacity-90">
              {chatMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 dark:text-[#858585]">
                  <div className="bg-[#d1f7c4] dark:bg-[#2a3942] text-[11px] px-4 py-2 rounded-lg shadow-sm text-center max-w-xs">
                    Pesan di sini terenkripsi dan tersimpan di spreadsheet task ini.
                  </div>
                </div>
              ) : (
                chatMessages.map((m, idx) => {
                  const isMe = m.sender === currentUser.role || (currentUser.role === 'Mentor' ? m.sender === 'Mentor' : m.sender === 'Peserta');
                  const dateStr = new Date(m.timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
                  const timeStr = new Date(m.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`relative max-w-[85%] sm:max-w-[75%] px-3 py-1.5 rounded-lg text-xs shadow-sm ${
                        isMe
                          ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-slate-900 dark:text-white rounded-tr-none'
                          : 'bg-white dark:bg-[#202c33] text-slate-900 dark:text-white rounded-tl-none'
                      }`}>
                        <div className="text-[10px] font-semibold mb-1 text-slate-500 dark:text-[#a3b2c2]">{m.sender}</div>
                        <p className="whitespace-pre-wrap leading-relaxed pr-16">{m.message}</p>
                        <div className="absolute bottom-0 right-2 text-[9px] text-slate-400 dark:text-[#8696a0] flex items-center gap-1">
                          <span>{dateStr}, {timeStr}</span>
                          {isMe && (
                            <svg className="w-3 h-3 text-[#53bdeb]" fill="currentColor" viewBox="0 0 16 15"><path d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-.358-.325a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512zm-4.1 0l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.879a.32.32 0 0 1-.484.033L1.891 7.769a.366.366 0 0 0-.515.006l-.423.433a.364.364 0 0 0 .006.514l3.258 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z" /></svg>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input bar WA */}
            <div className="px-2 py-2 sm:px-3 sm:py-3 bg-[#f0f2f5] dark:bg-[#202c33] shrink-0 flex items-end gap-2 sm:rounded-b-2xl">
              <textarea
                rows={1}
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (chatInput.trim()) {
                      handleSendChat(e as unknown as React.FormEvent<HTMLFormElement>);
                    }
                  }
                }}
                placeholder="Ketik pesan..."
                className="flex-1 min-h-[2.25rem] max-h-24 px-3 py-2 text-xs rounded-full border border-slate-200 dark:border-[#2a3942] focus:outline-none focus:ring-2 focus:ring-[#0b4e8c] dark:focus:ring-[#005c4b] bg-white dark:bg-[#2a3942] text-slate-900 dark:text-white resize-none overflow-y-auto"
              />
              <button
                type="button"
                onClick={() => {
                  if (chatInput.trim()) {
                    handleSendChat({ preventDefault: () => {} } as React.FormEvent<HTMLFormElement>);
                  }
                }}
                disabled={!chatInput.trim()}
                className="mb-0.5 p-2.5 rounded-full bg-[#0b4e8c] hover:bg-[#083b6b] dark:bg-[#005c4b] dark:hover:bg-[#004c3f] disabled:opacity-50 disabled:bg-slate-300 dark:disabled:bg-[#2a3942] text-white transition-colors cursor-pointer inline-flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sheet Tabs (for Mentor & HR filter) */}
      {sheetTabs && sheetTabs.length > 0 && (
        <div className="bg-slate-100 dark:bg-[#181818] border border-slate-300 dark:border-[#2d2d2d] rounded-xl px-3 py-1.5 flex items-center justify-between gap-3 text-xs overflow-x-auto select-none">
          <div className="flex items-center gap-1 overflow-x-auto">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-[#858585] mr-1">
              Tab Sheet:
            </span>
            {sheetTabs.map((tab) => {
              const isActive = activeSheetTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onSelectSheetTab && onSelectSheetTab(tab)}
                  className={`px-3 py-1 rounded-md font-medium transition-all text-xs border cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white dark:bg-[#252526] text-[#0b4e8c] dark:text-[#3794ff] border-slate-300 dark:border-[#383838] font-bold shadow-xs'
                      : 'bg-transparent text-slate-600 dark:text-[#858585] border-transparent hover:bg-slate-200/70 dark:hover:bg-[#252526]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
