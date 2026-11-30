# Modul 0: fondasi teknis

**Status: selesai untuk cakupan fondasi teknis dan validasi dedicated Neon test.** PR #1 digabung ke main pada 30 November 2026, pukul 00.48 UTC+7. Quality gate pada commit merge `78ffb7fa6322e7b7409686928f2a064ed343462b` selesai sukses pada pukul 00.50 UTC+7.

## Bukti penerimaan

| Pemeriksaan | Bukti | Hasil |
|---|---|---|
| Migrasi PostgreSQL nyata | [database-integration, run 46291609877](https://github.com/stackplustudio/hris/actions/runs/46291609877/job/141436248729), langkah pnpm db:migrate:test | Lulus |
| Status migrasi dan schema reconciliation | Job yang sama, langkah pnpm db:check:test | Lulus |
| Integration test dedicated Neon | Job yang sama, langkah pnpm test:e2e | Lulus |
| Typecheck, lint, coverage unit/HTTP, regression pengaman, security HTTP, build, browser test | [quality-gate, run 46291609877](https://github.com/stackplustudio/hris/actions/runs/46291609877/job/141436247968) | Seluruh langkah lulus |
| Gitleaks, dependency scan, dependency audit | [Security scans pada head PR 526c610](https://github.com/stackplustudio/hris/actions/runs/46275751140) | Ketiga job lulus sebelum merge |
| Deployment frontend | Status Vercel pada commit merge | Sukses |

Pemeriksaan CI di atas memakai database testing khusus. Hasil ini tidak menyatakan migrasi database aplikasi existing sudah dilakukan atau menyetujui operasi pada production. Baseline, review data lama, backup, dan rollout database existing tetap pekerjaan deployment tersendiri.

## Cakupan dan batas

Fondasi mencakup schema dan migrasi, sesi aman, enam peran, isolasi tenant, DTO, pemeriksaan kepemilikan/IDOR, health check, serta quality gate. Implementasi lengkap modul bisnis berikutnya tetap mengikuti PRD.

Lihat [catatan implementasi](./IMPLEMENTATION.md), [riwayat verifikasi awal](./VERIFICATION-HISTORY.md), dan [panduan Neon tanpa Docker](../../NEON-TESTING.md). Seluruh perintah pada dokumen tersebut dijalankan dari root workspace.

## Mengapa check setelah merge berjumlah tiga

Workflow [Quality gate](../../.github/workflows/ci.yml) berjalan pada push dan PR, dengan dua job: quality-gate serta database-integration. Setelah merge, dua check job tersebut muncul bersama status deployment Vercel.

Workflow [Security scans](../../.github/workflows/security.yml) berjalan pada PR ke main, jadwal mingguan, dan workflow_dispatch. Tidak ada trigger push pada workflow tersebut. Karena itu, check security pada PR tidak dibuat ulang untuk commit merge. Jumlah check yang berbeda tidak berarti langkah pengujian dihapus.

## Penataan berkas

Root mempertahankan README, PRD, DESIGN, panduan Neon, konfigurasi workspace, serta template environment. Panduan Neon tetap di root karena dirujuk oleh dokumen arsitektur yang tidak diubah.

Log, JSON audit mentah, arsip source, canary secret sintetis, dan binary alat lokal dipindah ke `artifacts/milestones/00-foundation/`. Folder itu diabaikan oleh Git dan dikecualikan dari konteks Docker. `index.json` lokal menyimpan pemetaan nama asal serta checksum; salinan diagnostik yang identik memakai satu file arsip. Draft PR historis disimpan lokal dalam folder milestone dan diabaikan Git.

Penerimaan di atas mengacu pada commit merge yang disebutkan, bukan klaim bahwa perubahan penataan yang belum di-commit sudah menjalani CI remote.

## Verifikasi penataan repository

Penataan lokal pada 30 November 2026 memakai branch `chore/hris-m0-repository-cleanup`:

- Root berkurang dari 96 menjadi 16 file. Delapan puluh entri diagnostik dipindahkan; delapan salinan file yang identik disatukan dengan pemetaan nama asal dan checksum pada indeks lokal.
- Seluruh 100 tautan Markdown lokal pada enam dokumen yang terdampak dapat ditemukan.
- Seluruh 61 kasus ignore lulus. Template root, source, migrasi, aset runtime, root lockfile, dan dokumentasi milestone tetap dapat disertakan Git; environment nyata, artefak mentah, dan draft PR lokal dikecualikan.
- Pemeriksaan 217 kandidat file Git tidak menemukan nilai secret lokal yang diketahui. Pemeriksaan ini tidak menggantikan pemindaian seluruh riwayat oleh Gitleaks pada CI.
- Typecheck, lint, build, dan sembilan regression test runner database lulus. Turborepo memakai cache yang masih berlaku untuk sebagian package.
- Source aplikasi, workflow, pengaman database, schema/migrasi, PRD, dan DESIGN tidak berubah. Environment lokal serta dokumen arsitektur juga dipertahankan.

Tidak ada migrasi, penulisan fixture, perubahan izin database, commit, atau push yang dijalankan dalam penataan ini.
