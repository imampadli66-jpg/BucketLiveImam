# Spesifikasi Keamanan & Pengujian Rules (`security_spec.md`)

Dokumen ini mendefinisikan invarian keamanan skema Firestore untuk aplikasi **EduBucket Cloud** pada mode akses publik/pengujian akademik, beserta daftar 12 skenario payload berbahaya ("Dirty Dozen") untuk memastikan validasi skema tidak dapat ditembus.

## 1. Invarian Data & Relasi
1. **Validasi ID Dokumen**: Semua ID dokumen (`bucketId`, `folderId`, `fileId`) harus berupa string 1–128 karakter yang hanya mengandung `a-zA-Z0-9_-`.
2. **Integritas Bucket**: Nama bucket wajib huruf kecil/angka/tanda hubung (`3–63` karakter), memiliki deskripsi valid (`1–200` karakter), dan `itemCount >= 0`, `totalSizeBytes >= 0`.
3. **Integritas Relasional Folder**: Folder baru tidak dapat dibuat tanpa dokumen induk `buckets/{bucketId}` yang benar-benar ada di Firestore (`exists(...)`).
4. **Integritas Relasional File**: Metadata file baru wajib terhubung ke `buckets/{bucketId}` yang valid, dan bila `folderId` tidak kosong wajib terhubung ke `folders/{folderId}` yang ada.
5. **Validasi Format & Ukuran File**: Hanya ekstensi `pdf`, `docx`, `xlsx`, `jpg` dengan tipe MIME resmi yang diizinkan, serta `1 <= sizeBytes <= 26214400` (25 MB).
6. **Immutability & Server Time**: `createdAt`, `uploadedAt`, dan `updatedAt` wajib menggunakan `request.time`. Field identitas bucket (`name`, `isDefault`, `createdAt`) bersifat permanen setelah dibuat.
7. **Konsekuensi Mode Akses Publik**: Karena aplikasi ini ditujukan untuk simulasi akademik akses publik (tanpa login wajib), operasi baca, buat, unggah, dan hapus diperbolehkan selama memenuhi seluruh validasi skema di atas. Untuk produksi nyata, tambahkan syarat `request.auth != null` dan verifikasi peran (Admin/Dosen/Staf) pada `firestore.rules` dan `storage.rules`.

## 2. The "Dirty Dozen" Payloads (12 Payload Uji Penolakan)
1. **Shadow Field Injection (Bucket)**: Menyisipkan field liar `isAdmin: true` saat membuat bucket.
2. **Oversized ID Poisoning**: Menggunakan `bucketId` sepanjang 500 karakter atau mengandung karakter `/` / `.`.
3. **Invalid Bucket Name Format**: Membuat bucket dengan huruf kapital atau spasi (`"Bucket Akademik!"`).
4. **Negative Storage Counter**: Mengirim `totalSizeBytes: -500` atau `itemCount: -1` pada bucket.
5. **Orphaned Folder Creation**: Membuat folder dengan `bucketId: "bucket-tidak-ada"` yang belum terdaftar.
6. **Orphaned File Upload**: Menyimpan metadata file ke `bucketId` atau `folderId` fiktif.
7. **Disallowed Executable MIME/Extension**: Mengunggah metadata file `.exe` / `application/x-msdownload`.
8. **Extension–MIME Mismatch**: Mengirim `extension: "pdf"` dengan `mimeType: "image/jpeg"`.
9. **File Size Exhaustion (> 25 MB)**: Mengirim `sizeBytes: 999999999` (melebihi batas 26.214.400 byte).
10. **Forged Client Timestamp**: Mengirim `createdAt` atau `uploadedAt` palsu yang tidak sama dengan `request.time`.
11. **Immutable Bucket Rename on Update**: Mencoba mengubah `name` atau `createdAt` saat memperbarui statistik bucket.
12. **Ghost Path Access**: Mencoba membaca atau menulis ke koleksi tak dikenal (`/secrets/data`) yang diblokir oleh catch-all deny rule.
