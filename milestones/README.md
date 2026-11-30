# Milestone HRIS

| Milestone | Status |
|---|---|
| [00: fondasi teknis](./00-foundation/README.md) | Lulus CI pada commit merge 78ffb7f, 30 November 2026 |
| [01: fondasi UI dan autentikasi](./01-ui-authentication/README.md) | Implementasi dan quality gate lokal lulus, 30 November 2026; CI branch menunggu push |

Setiap milestone memakai folder nomor dan nama, dengan README sebagai sumber status penerimaan. Catatan implementasi dan riwayat verifikasi berada dalam folder yang sama. Laporan lama diberi konteks waktu agar hasil gagal terdahulu tidak dibaca sebagai status terkini.

Artefak mentah berada di `artifacts/milestones/` dengan folder milestone yang sama dan diabaikan Git. Jangan menyimpan environment, connection string, password, dump, atau snapshot dependency dalam dokumentasi milestone.

Aturan arsitektur tetap berada pada [docs](../docs/), kebutuhan pada [PRD](../PRD.md), dan karakter desain pada [DESIGN](../DESIGN.md). Penataan ini tidak mengubah aturan tersebut.
