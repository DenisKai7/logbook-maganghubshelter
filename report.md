# Report Sistem — MagangHub Logbook

Dokumen ini merangkum alur kerja, kegunaan fitur, dan aturan bisnis utama pada aplikasi **MagangHub Logbook** setelah serangkaian perbaikan terakhir.

---

## 1. Gambaran Umum Sistem

MagangHub Logbook adalah aplikasi berbasis React + Vite yang terhubung ke Google Sheets melalui Google Apps Script. Aplikasi ini digunakan oleh tiga peran utama:

- **Peserta Magang**
- **Mentor Pembimbing**
- **HR / Admin**

Setiap peran memiliki hak akses dan tampilan berbeda sesuai fungsinya.

---

## 2. Alur Login & Autentikasi

1. Pengguna memasukkan **Email** dan **PIN** di halaman login.
2. Frontend mengirimkan kredensial ke endpoint Google Apps Script (`action: login`).
3. Backend memvalidasi email dan PIN di sheet `Users`.
4. Jika valid, sistem mengembalikan data pengguna: `userId`, `nama`, `email`, `role`, `divisi`, dan `mentorId`.
5. Berdasarkan `role`, aplikasi menampilkan halaman masing-masing:
   - `Peserta` → `PesertaView.tsx`
   - `Mentor` → `MentorView.tsx`
   - `HR` → `HRView.tsx`

---

## 3. Struktur Data Spreadsheet

Sistem menggunakan tiga sheet utama:

| Sheet | Fungsi |
|-------|--------|
| `Users` | Menyimpan data pengguna: ID, nama, email, PIN, role, divisi, mentor |
| `Daily_Activity` | Menyimpan log aktivitas harian peserta |
| `Kanban` | Menyimpan task/proyek Kanban peserta |

### Kolom Sheet `Kanban`

| Kolom | Nama | Keterangan |
|-------|------|------------|
| A | No | Nomor urut task |
| B | Task | Judul/detail task |
| C | Peserta | Nama peserta yang ditugaskan |
| D | User | Nama pihak yang menugaskan (mentor/peserta) |
| E | Priority | Low, Medium, High, Urgent |
| F | Status | To Do, In Progress, Done, Canceled |
| G | Due Date | Tanggal deadline |
| H | Start Date | Tanggal mulai |
| I | End Date | Tanggal selesai |
| J | Evidence | Link bukti pengerjaan |
| K | Review | Ditugaskan, Menunggu, Disetujui, Revisi, Ditolak |
| L | Notes | Catatan mentor |
| M | User_ID | ID peserta |
| N | Mentor_ID | ID mentor |
| O | Ajukan_Review | Flag `true`/`false` |
| P | History | Riwayat perubahan status (JSON) |
| Q | Chat | Riwayat diskusi task (JSON) |

---

## 4. Alur Kanban & Review

### 4.1 Pembuatan Task

#### Oleh Mentor

1. Mentor memilih menu **Kanban** dan klik **Tambah Task Kanban**.
2. Mentor mengisi:
   - Task
   - Priority
   - Status awal (biasanya `To Do`)
   - Due Date, Start Date, End Date (opsional)
   - Evidence (opsional)
   - Peserta yang ditugaskan (bisa lebih dari satu)
   - User yang menugaskan
3. Saat disimpan:
   - Review otomatis = `Ditugaskan`
   - `Ajukan_Review` = `false`
   - Setiap peserta mendapatkan baris task sendiri.

#### Oleh Peserta

1. Peserta membuat task sendiri melalui menu **Kanban**.
2. Review otomatis = `Menunggu`
3. Peserta bisa langsung mengajukan review dengan mencentang **Ajukan Review**.

### 4.2 Update Progress oleh Peserta

Peserta dapat mengedit task miliknya dengan kondisi:

| Status Review | Bisa Edit? | Keterangan |
|---------------|-----------|------------|
| `Ditugaskan` | Ya | Task dari mentor; judul terkunci, tapi status, evidence, tanggal bisa diubah |
| `Menunggu` | Ya | Peserta masih bisa perbarui sebelum direview |
| `Revisi` | Ya | Hanya task, evidence, dan ajukan ulang review |
| `Disetujui` | Ya, jika status `To Do` / `In Progress` | Untuk mengajukan ulang review |
| `Ditolak` | Tidak | Task sudah final |

#### Otomatisasi Status Review

- Jika task dari mentor (`Ditugaskan`) diubah peserta ke **In Progress** dan dicentang **Ajukan Review**, maka status review otomatis berubah menjadi `Menunggu`.
- Ini memungkinkan mentor langsung melakukan review.

### 4.3 Review oleh Mentor

Mentor dapat meninjau task dengan klik tombol review di kolom **Review** tabel Kanban. Pilihan review:

| Hasil Review | Efek Status Task | Efek Review | Keterangan |
|--------------|------------------|-------------|------------|
| `Disetujui` | `To Do` → `In Progress` atau selain `To Do` → `Done` | `Disetujui` | Task dilanjutkan/diselesaikan |
| `Revisi` | Tetap | `Revisi` | Peserta perlu memperbaiki |
| `Ditolak` | `Canceled` | `Ditolak` | Task dibatalkan |
| `Menunggu` | Tetap | `Menunggu` | Belum ada keputusan |

Catatan mentor disimpan di kolom **Notes**. Riwayat perubahan disimpan di kolom **History**.

---

## 5. Fitur Chat pada Kanban

Setiap task Kanban yang berasal dari mentor memiliki fitur diskusi/chat antara mentor dan peserta.

### Cara Kerja

1. Klik ikon **chat** di kolom **Aksi** (mentor) atau di kolom **Chat** tabel.
2. Pop-up chat bergaya WhatsApp muncul:
   - Header atas: nama peserta & judul task.
   - Area pesan dengan bubble chat (hijau untuk pesan sendiri, putih untuk lawan bicara).
   - Input pesan di bawah.
3. Setiap pesan tersimpan di kolom **Chat** sheet `Kanban` dalam format JSON.
4. Chat tidak terhapus saat mentor mereview atau peserta mengupdate task.

### Struktur JSON Chat

```json
[
  {
    "timestamp": "2026-12-04T07:05:44.374Z",
    "sender": "Peserta",
    "message": "Baik mentor, saya kerjakan."
  },
  {
    "timestamp": "2026-12-04T07:10:12.000Z",
    "sender": "Mentor",
    "message": "Silakan lampirkan evidence setelah selesai."
  }
]
```

---

## 6. Daily Activity (Log Aktivitas Harian)

### Peserta

1. Peserta mengisi aktivitas harian melalui menu **Daily Activities**.
2. Kolom yang diisi:
   - Date
   - Start / End Time
   - Duration (otomatis)
   - Activities
   - Activities Status (Done, On Progress, Cancelled, Rescheduled)
   - Target Desc & Target Status (opsional)
   - Note / Kendala
   - Evidence
3. Status Review otomatis = `Menunggu`.

### Mentor

1. Mentor dapat melihat seluruh log aktivitas peserta bimbingannya.
2. Terdapat tombol **aksi (print)** untuk membuka laporan detail.
3. Mentor dapat mencetak laporan dalam format PDF melalui fitur print browser.

---

## 7. Halaman Mentor

### Tab yang Tersedia

| Tab | Fungsi |
|-----|--------|
| **Grafik & Analitik** | Menampilkan tren entri logbook dan Kanban, distribusi divisi, matriks peserta, dan radar kendala |
| **Log Aktivitas** | Tabel Daily Activities peserta dengan filter per peserta |
| **Kanban** | Tabel task Kanban peserta dengan filter review |

### Filter & Pencarian

- Filter peserta (all / per peserta)
- Filter review Kanban: Semua, Ditugaskan, Menunggu, Revisi, Ditolak, Disetujui

### Grafik & Analitik

- **Tren Entri**: perbandingan jumlah logbook harian dan Kanban per tanggal.
- **Distribusi Divisi**: donut chart proporsi keaktifan peserta per divisi.
- **Matriks Peserta**: progress dan status review per peserta.
- **Radar Kendala**: daftar aktivitas/task dengan status cancelled/rescheduled/canceled.

---

## 8. Peran HR

HR memiliki akses penuh untuk:

- Melihat semua pengguna.
- Melihat dan mengelola seluruh data Daily Activity dan Kanban.
- Mereset PIN pengguna.

---

## 9. Aturan Keamanan & Batasan

- PIN terdiri dari 4–8 digit angka.
- Peserta hanya bisa mengubah status Kanban ke `To Do` atau `In Progress`.
- Hanya mentor yang bisa menentukan status `Done` atau `Canceled` melalui review.
- Task yang sudah `Disetujui`/`Ditolak` dan `Done`/`Canceled` tidak bisa diedit/hapus oleh peserta.
- Mentor hanya bisa mengakses data peserta yang menjadi bimbingannya.

---

## 10. Deployment & Catatan Penting

### Frontend (Vite + React)

1. Jalankan `npm install` untuk menginstall dependensi.
2. Atur URL Apps Script di `.env` jika diperlukan:
   ```env
   VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec
   ```
3. Build production dengan:
   ```bash
   npm run build
   ```

### Backend (Google Apps Script)

1. Buka project Google Apps Script.
2. Paste file `Code.gs`.
3. Jalankan fungsi `setupDatabase()` sekali untuk memastikan header sheet lengkap (termasuk kolom `Chat`).
4. Deploy Web App dengan **New version** dan akses `Anyone`.

---

## 11. Ringkasan Perbaikan Terakhir

| No | Perbaikan | File Terkait |
|----|-----------|--------------|
| 1 | Tombol aksi print pada Daily Activity mentor | `SpreadsheetDailyTable.tsx`, `MentorView.tsx` |
| 2 | Filter log history menampilkan semua status review mentor | `KanbanBoard.tsx` |
| 3 | Pop-up chat dapat di-scroll dan tampil utuh | `Modal.tsx`, `KanbanBoard.tsx` |
| 4 | Kolom Chat di tabel Kanban dan penyimpanan ke spreadsheet | `KanbanBoard.tsx`, `Code.gs` |
| 5 | Desain pop-up chat bergaya WhatsApp | `KanbanBoard.tsx` |
| 6 | Task dari mentor (`Ditugaskan`) bisa diupdate peserta ke `In Progress` + ajukan review | `types.ts`, `PesertaView.tsx` |
| 7 | Otomatis ubah review `Ditugaskan` → `Menunggu` saat peserta ajukan review | `PesertaView.tsx` |

---

*Dokumen ini dibuat untuk keperluan dokumentasi internal MagangHub Logbook.*
