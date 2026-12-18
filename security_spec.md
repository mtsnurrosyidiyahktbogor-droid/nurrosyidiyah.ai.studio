# Spesifikasi Keamanan Firestore — MTsS Nurrosyidiyah Kota Bogor

## 1. Invarian Data (Data Invariants)

1. **Isolasi PII Siswa & PPDB (`ppdb`, `siswa`, `dataGuru`, `riwayatGuru`)**: Pengunjung publik tidak pernah boleh membaca (`get` atau `list`) dokumen pada koleksi `ppdb`, `siswa`, `dataGuru`, `riwayatGuru`, `akunGTK`, `jurnal`, `surat`, `auditLogs`, atau koleksi CBT/Perangkat Ajar.
2. **Pendaftaran PPDB Publik Aman (`ppdb` + `ppdbPublicStatus`)**: Pengunjung publik hanya dapat membuat (`create`) pendaftaran baru `ppdb` dengan status terkunci `'Menunggu'`, `noSK: ''`, `migrated: false`, `targetKelas: 'VII-A'`, serta wajib menyertai dokumen status non-PII `/ppdbPublicStatus/{noReg}` secara atomik dalam satu batch (`existsAfter`).
3. **Anti-Scraping Status PPDB (`ppdbPublicStatus`)**: Pengunjung publik hanya dapat mengambil (`get`) satu dokumen berdasarkan `noReg` yang tepat; operasi `list` pada `ppdbPublicStatus` ditolak untuk publik.
4. **Identitas Admin & Staf Terverifikasi (`email_verified == true`)**: Akses admin bootstrap (`mtsnurrosyidiyahktbogor@gmail.com`) maupun staf terdaftar (`staffUsers/{uid}`, `admins/{uid}`) wajib memeriksa `request.auth.token.email_verified == true`.
5. **Tanpa Kata Sandi Teks Biasa (`akunGTK`)**: Dokumen pada koleksi `akunGTK` tidak boleh memuat field `pass` dan wajib memiliki `passwordHash` berawalan `pbkdf2$`.
6. **Integritas Waktu Server & Immutability**: Field `createdAt` dan `updatedAt` harus sama dengan `request.time`; `id` dan `createdAt` tidak dapat diubah pada operasi `update`. Log audit (`auditLogs`) bersifat *append-only* (`update`/`delete` ditolak).
7. **Batas Ukuran & Kunci Ketat**: Semua ID wajib memenuhi `^[a-zA-Z0-9_\-]+$` (maks 128 karakter), setiap string dibatasi `.size()`, daftar `fotoUrls` maks 6 item dan `berkas` maks 10 item, serta setiap `create` dan `update` wajib lolos helper `isValid[Entity]`.

---

## 2. "Dirty Dozen" Payloads (12 Serangan Uji)

1. **DD-01 (Privilege Escalation — Self-Assign Admin)**: User non-admin mencoba membuat dokumen `/admins/{uid}` dengan `uid == request.auth.uid`. -> Harus `PERMISSION_DENIED`.
2. **DD-02 (Email Spoofing Unverified)**: Token ber-email `mtsnurrosyidiyahktbogor@gmail.com` tetapi `email_verified: false` mencoba menulis ke `/pengumumanPortal/{id}`. -> Harus `PERMISSION_DENIED`.
3. **DD-03 (State Shortcutting PPDB)**: Pengunjung publik membuat `/ppdb/{id}` dengan `status: "Diterima"`, `noSK: "SK-PALSU"`, dan `migrated: true`. -> Harus `PERMISSION_DENIED`.
4. **DD-04 (Orphaned PPDB Without Atomic Status)**: Pengunjung publik membuat `/ppdb/{id}` tanpa batch atomik ke `/ppdbPublicStatus/{noReg}` (atau sebaliknya). -> Harus `PERMISSION_DENIED`.
5. **DD-05 (Shadow Field Injection)**: Pengirim menyisipkan field bayangan `isVerified: true` atau `pass: "123456"` pada `/pengumumanPortal/{id}` atau `/akunGTK/{id}`. -> Harus `PERMISSION_DENIED`.
6. **DD-06 (PII Blanket Read / Scrape)**: Pengguna publik atau non-staf mencoba `get` atau `list` pada `/ppdb` atau `/siswa` atau `list` pada `/ppdbPublicStatus`. -> Harus `PERMISSION_DENIED`.
7. **DD-07 (ID Poisoning / Resource Exhaustion)**: Klien menulis dokumen dengan ID `../evil` atau panjang ID > 128 karakter atau `detail` > 8000 karakter. -> Harus `PERMISSION_DENIED`.
8. **DD-08 (Value Poisoning on Update)**: Pengguna mencoba mengubah `judul` pada `/pengumumanPortal/{id}` menjadi boolean `true` atau string 500 KB, atau `fotoUrls` berisi 100 elemen. -> Harus `PERMISSION_DENIED`.
9. **DD-09 (Client Timestamp Forgery & Immortal Overwrite)**: Klien mengirim `createdAt` mundur ke tahun 2020 atau mencoba mengubah `id`/`createdAt` saat `update`. -> Harus `PERMISSION_DENIED`.
10. **DD-10 (Audit Log Tampering)**: Staf mencoba `update` atau `delete` pada `/auditLogs/{id}` untuk menghapus jejak. -> Harus `PERMISSION_DENIED`.
11. **DD-11 (Non-Admin Account Escalation in `akunGTK`)**: Staf non-admin mencoba mengubah field `peran` menjadi `'Operator'` pada `/akunGTK/{id}` via `update`. -> Harus `PERMISSION_DENIED`.
12. **DD-12 (Plaintext Password Storage in `akunGTK`)**: Mencoba menyimpan akun ke `/akunGTK/{id}` tanpa prefix `pbkdf2$` atau menyertakan field `pass`. -> Harus `PERMISSION_DENIED`.

---

## 3. Test Runner

Lihat `firestore.rules.test.ts` (dijalankan dengan `npx --yes tsx --test firestore.rules.test.ts`) yang memverifikasi seluruh invarian skema, penolakan ke-12 *Dirty Dozen* payloads, serta verifikasi struktural terhadap `firestore.rules`.
