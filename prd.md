# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## SI-UNRI Virtual Assistant (Telegram Bot)

---

## 1. Overview
**"SI-UNRI Virtual Assistant"** adalah bot Telegram berbasis AI yang dirancang khusus untuk membantu mahasiswa Sistem Informasi (SI) Universitas Riau (UNRI). 

Bot ini bertindak sebagai asisten akademik digital yang menyediakan informasi seputar kurikulum, profil dosen, administrasi kampus, dan kehidupan perkuliahan di lingkungan Jurusan Ilmu Komputer UNRI secara instan dan interaktif.

---

## 2. Objective
- **Sentralisasi Informasi:** Mengurangi kebingungan mahasiswa dalam mencari info akademik yang tersebar di web atau PDF pedoman.
- **Efisiensi Waktu:** Memberikan jawaban instan (< 5 detik) untuk pertanyaan umum seputar prodi.
- **User Experience:** Memberikan pengalaman bertanya yang natural (seperti chat dengan kating) menggunakan teknologi AI.

---

## 3. Target User
- **Mahasiswa Baru (Maba):** Mencari info KRS, lokasi lab, dan pengenalan dosen.
- **Mahasiswa Aktif:** Mencari info syarat Kerja Praktek (KP), Skripsi, dan kurikulum terbaru.
- **Calon Mahasiswa:** Ingin tahu profil lulusan dan mata kuliah di SI UNRI.

---

## 4. Core Features

### 4.1 AI Academic Brain (Powered by Siputzx)
**Input:**
- Pertanyaan natural dari user (Contoh: "Siapa Kaprodi SI sekarang?", "Semester 4 belajar apa aja?", "Gimana cara urus surat izin penelitian?")

**Process:**
- Bot melakukan pencarian pada file `knowledge-si.json` (Local Database).
- Data relevan dikirim ke **API Siputzx (Gemini/DeepSeek)** sebagai context.
- AI merumuskan jawaban berdasarkan data spesifik UNRI tersebut.

**Output:**
- Jawaban akurat yang sopan dan informatif.
- Link dokumen atau portal terkait jika diperlukan.

---

### 4.2 Automated Menu System
**Komponen:**
- **/start:** Pesan sambutan interaktif dengan pilihan tombol menu.
- **/matkul:** Menampilkan daftar mata kuliah per semester (SI UNRI).
- **/dosen:** Menampilkan daftar dosen tetap prodi SI beserta bidang keahliannya.
- **/links:** Kumpulan link cepat (Portal Akademik, Web FMIPA, Repository, Library).

---

### 4.3 Knowledge Base Management
- **File Source:** `knowledge-si.json`
- **Isi Data:** - Struktur Organisasi (Ketua Jurusan, Kaprodi, Sekretaris).
  - Daftar Mata Kuliah (Kurikulum 2020/Terbaru).
  - Alur Administrasi (Pendaftaran Sempro, Sidang, Wisuda).
  - Lokasi Fasilitas (Lab Komputer, Ruang Prodi, Perpustakaan).

---

## 5. Technical Stack & Deployment (Full Free)
- **Language:** Node.js (JavaScript).
- **Framework:** `telegraf` atau `node-telegram-bot-api`.
- **AI API:** Siputzx API (Endpoint Gemini/DeepSeek).
- **Hosting:** **Vercel** (via Webhook) atau **Railway** (Free Tier).
- **Data Store:** Local JSON file (Kekuatan utama informasi).

---

## 6. Interaction Flow
1. **User** mengirim pesan ke Bot Telegram.
2. **Bot** mengekstrak kata kunci dan mengambil data dari `knowledge-si.json`.
3. **Bot** mengirim pertanyaan user + data lokal ke **API Siputzx**.
4. **AI** menghasilkan jawaban yang sudah ter-filter data kampus.
5. **Bot** mengirimkan jawaban akhir ke **User**