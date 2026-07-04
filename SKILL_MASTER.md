# SKILL MASTER — Hermes Personal Skills Index

## 1. Tujuan dokumen

Dokumen ini adalah index utama semua skill Hermes yang saya pakai untuk coding, automation, dan game tooling.  
Tujuannya:
- Menyatukan daftar skill yang aktif.
- Menjelaskan kapan tiap skill dipakai.
- Menentukan cara update skill (self-improvement) setelah sesi besar.

Hermes: sebelum mengerjakan task besar, baca SKILL_MASTER.md + SKILL skill yang relevan.

---

## 2. Daftar skill aktif

### 2.1. chess-engine-development (v1.1.0)

- Lokasi Hermes: `skills/game-tooling-turnbased-server/chess-engine-development/SKILL.md`
- Fungsi:
  - Membantu desain dan implementasi engine catur (legal moves, FEN, evaluasi, search, quiescence, transposition table, PGN, opening book).
  - Menjaga standar kualitas: semua perubahan harus lewat test (125 tests, 0 failures).
- Dipakai ketika:
  - Menambah fitur engine (PGN, async eval, opening book, search improvement).
  - Memperbaiki bug engine.
  - Menulis dokumentasi engine (ARCHITECTURE.md, PROJECT_SUMMARY.md).

**cakupan sesi v1.0.0:**
- PGN module (parser/writer/file upload)
- Analysis mode (state sequence, eval display)
- Web Worker async evaluation (evaluatePositionAsync)
- Opening book (30+ positions, FEN lookup)

**Aturan update:**
- Setelah setiap sesi besar, patch SKILL.md dengan pola baru + pitfalls baru + contoh code.

---

### 2.2. game-tooling-turnbased-server

- Lokasi: `skills/game-tooling-turnbased-server/SKILL.md`
- Fungsi:
  - Template server game turn-based (endpoint /health, /game/move, /game/state, dsb.).
  - Menyediakan pola arsitektur backend untuk game strategi (termasuk catur).  
- Dipakai ketika:
  - Membuat backend untuk game baru.
  - Menambah fitur di server game (AI endpoint, logging, dsb.).

**Aturan update:**
- Setiap kali ada perubahan signifikant pada API (route baru, schema baru):
  - Update SKILL dengan:
    - Struktur route terbaru.
    - Contoh request/response.
    - Best practice error handling.

---

### 2.3. frontend-loop (React UI) (v1.1.0)

- Lokasi Hermes: `skills/software-development/frontend-loop/SKILL.md`
- Fungsi:
  - Workflow standar untuk bikin UI (React + Vite) untuk board 8x8, kontrol game, dan integrasi dengan engine.
  - Async analysis panel + PGN file upload + non-blocking eval UI.
- Dipakai ketika:
  - Membuat / mengubah UI board catur.
  - Menambah kontrol (depth, AI thinking indicator, dsb.).
  - Integrasi PGN upload, analysis panel, eval bar.
  - Iterasi UX.

**cakupan sesi v1.0.0:**
- AsyncAnalysisPanel (loading skeleton, eval bar, best move)
- PgnUploadPanel (FileReader, parse pipeline, error handling)
- State management untuk game navigation
- Async useEffect pattern dengan cancellation

**Aturan update:**
- Setelah satu "loop" UI, patch SKILL.md dengan pattern baru + contoh code.

---

### 2.4. chunked-file-writes (v1.1.0)

- Lokasi Hermes: `skills/software-development/chunked-file-writes/SKILL.md`
- Fungsi:
  - Menjamin Hermes menulis file besar secara bertahap (chunked write protocol) supaya aman dan tidak merusak file.
  - MAX 350 lines/operation, split besar jadi beberapa chunks bertahap.
- Dipakai ketika:
  - Menulis ulang file besar (READMEs panjang, PROJECT_SUMMARY.md, ARCHITECTURE.md).
  - Mengedit file markdown multi-bagian.
  - Generasi kode besar (>300 lines).

**cakupan sesi v1.0.0:**
- Append pattern via patch (old_string = last line + new_string = last line + next chunk)
- Semua file v1.0.0 compliant (AnalysisMode.test.ts: 280 lines, AsyncAnalysisPanel.tsx: 130 lines, dll.)

**Aturan update:**
- Jika protocol diperbaiki, update langsung dengan contoh sukses.

---

## 3. Cara kerja "belajar terus"

### 3.1. Sebelum mulai sesi besar

Hermes: lakukan ini sebelum task besar:

1. Baca `PROJECT_SUMMARY.md` terbaru.
2. Baca SKILL_MASTER.md ini.
3. Baca SKILL yang relevan:
   - Engine: `chess-engine-development`.
   - Backend game: `game-tooling-turnbased-server`.
   - UI: `frontend-loop`.
   - Dokumen besar: `chunked-file-writes`.

Setelah itu, baru mulai planning dan implementasi.

### 3.2. Setelah selesai sesi besar

Setiap selesai 1 milestone (contoh: v1.0.0 release):

1. Update:
   - `PROJECT_SUMMARY.md` (bagian "What changed", "Next steps").
   - `DEVELOPMENT_LOG.md` (log kronologis).
2. Lakukan self-improvement untuk skill terkait:
   - Minta Hermes:
     - "Patch SKILL.md di skill X berdasarkan sesi ini."
3. Commit perubahan:
   - `git add SKILL_MASTER.md skills/** PROJECT_SUMMARY.md DEVELOPMENT_LOG.md`
   - `git commit -m "docs: update skills and summary after <milestone>"`

---

## 4. Rules khusus (safety & privasi)

- Jangan tulis password, token API, atau data pribadi di SKILL atau PROJECT_SUMMARY.
- Kalau butuh referensi secret:
  - Tulis: "lihat .env lokal" tanpa isi nilai.
- Pastikan `.gitignore` mengecualikan:
  - `.env`
  - `.hermes/`
  - `.cache/`
  - `logs/`

---

## 5. Roadmap & Referensi

### Referensi Skill Taxonomy
Lihat `references/hermes-skill-master.json` — framework loop-skill taxonomy (8 kategori, 65+ skill meta) untuk mapping workflow Hermes:
- Orchestration & Control (8 skills)
- Verification & Quality (8 skills)
- Memory & Learning (8 skills)
- Research & Synthesis (8 skills)
- Tool & Workflow Management (8 skills)
- Coding & Development (12 skills)
- Continuous Improvement (7 skills)
- Advanced Operations (6 skills)

### Roadmap Skill Baru

Hermes dan saya akan menambah skill baru untuk:

- `ci-cd-pipeline` — setup GitHub Actions (lint + test + build).
- `automation-bot-workflows` — skill khusus automation di luar engine (misalnya scraping, integrasi API).
- `game-balancing-and-metrics` — skill untuk tuning AI & collect stats dari pertandingan.

Setiap skill baru:
- Harus punya `SKILL.md` sendiri.
- Harus didaftarkan di SKILL_MASTER.md (bagian 2).
