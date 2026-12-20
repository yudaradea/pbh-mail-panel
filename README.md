# Purna Baja Harsco — Mail Console

Dashboard web minimalis dan elegan untuk mengelola email perusahaan **`purnabajaharsco.co.id`** (terinspirasi dari tampilan Email di hPanel Hostinger), terhubung langsung ke **HestiaCP REST API** di VPS Biznet GIO.

## Fitur Utama

- **Ringkasan Kapasitas Penyimpanan VPS:** Bar pemakaian disk total, sisa kapasitas tersedia, total pemakaian email, kuota teralokasi, dan tombol **Segarkan** instan (`v-update-mail-domains-disk` + `v-update-user-disk`).
- **Manajemen Akun Email Lengkap:** Buat akun baru, ubah kuota (`1 GB`, `2 GB`, `5 GB`, `10 GB`, `20 GB`, `Unlimited`, atau custom MB), ganti password (+ generator otomatis & indikator kekuatan), kelola **Alias** & **Forwarding**, tangguhkan/aktifkan akun, dan hapus akun dengan konfirmasi aman.
- **Tombol Webmail di Setiap Akun:** Klik **Webmail** pada baris akun mana pun untuk menyalin alamat email otomatis dan membuka **Roundcube Webmail** di tab baru.
- **Halaman Pengaturan IMAP / SMTP / POP3:** Panduan konfigurasi HP/laptop dengan tombol salin satu klik.
- **Mode Demo Otomatis:** Bisa langsung dicoba secara lokal tanpa terhubung ke VPS terlebih dahulu (`DEMO_MODE=true`).

---

## Menjalankan Secara Lokal (Mode Demo)

Pastikan **Node.js** sudah terinstal, lalu jalankan:

```bash
npm run install:all
npm run dev
```

Buka browser di **`http://localhost:5173`**  
Login default (Mode Demo):
- **Username:** `admin`
- **Password:** `pbh2026!`

Untuk build produksi lokal dan menjalankannya dalam satu server (`http://localhost:4000`):

```bash
npm run build
npm start
```

---

## Menghubungkan ke HestiaCP Asli (VPS Biznet GIO)

### 1. Aktifkan Akses API & Whitelist IP di HestiaCP

Login ke SSH VPS sebagai `root`, lalu izinkan IP lokal server (`127.0.0.1`) mengakses HestiaCP API:

1. Buka HestiaCP → ikon **Gear (Server Settings)** → **Configure** → **Security** → **System**.
2. Pada bagian **Enable API access**, pilih **Yes** (atau **Only for administrators**).
3. Pada **Allowed IP addresses for API**, tambahkan **`127.0.0.1`** → **Save**.

### 2. Buat Access Key & Secret Key HestiaCP

Di SSH VPS (`root`), jalankan perintah berikut untuk membuat Access Key khusus email:

```bash
/usr/local/hestia/bin/v-add-access-key adminPBH mail-accounts "PBH-Mail-Console" json
```

> Catatan: Jika permission profil `mail-accounts` tidak mencakup semua perintah (misal `v-list-user` atau `v-update-mail-domains-disk`), buat key dengan daftar izin yang dibutuhkan:
> ```bash
> /usr/local/hestia/bin/v-add-access-key adminPBH \
>   "v-list-user,v-list-mail-accounts,v-add-mail-account,v-change-mail-account-password,v-change-mail-account-quota,v-add-mail-account-alias,v-delete-mail-account-alias,v-add-mail-account-forward,v-delete-mail-account-forward,v-suspend-mail-account,v-unsuspend-mail-account,v-delete-mail-account,v-update-mail-domains-disk,v-update-user-disk" \
>   "PBH-Mail-Console" json
> ```
> Simpan **`ACCESS_KEY_ID`** dan **`SECRET_ACCESS_KEY`** yang muncul (secret hanya tampil sekali!).

### 3. Deploy di VPS dengan PM2

Upload folder `pbh-mail-panel` ke VPS (misalnya ke `/opt/pbh-mail-panel`):

```bash
cd /opt/pbh-mail-panel
npm run install:all
npm run build
```

Ubah isi `server/.env`:

```env
PORT=4000
DEMO_MODE=false
SESSION_SECRET=ganti_dengan_string_acak_panjang_64_karakter
ADMIN_USERNAME=admin
ADMIN_PASSWORD=PasswordAdminSangatKuat!
HESTIA_HOST=https://panel.purnabajaharsco.co.id:8083
HESTIA_ACCESS_KEY=ISI_ACCESS_KEY_DARI_LANGKAH_2
HESTIA_SECRET_KEY=ISI_SECRET_KEY_DARI_LANGKAH_2
HESTIA_USER=adminPBH
HESTIA_DOMAIN=purnabajaharsco.co.id
WEBMAIL_URL=https://webmail.purnabajaharsco.co.id
MAIL_HOST=mail.purnabajaharsco.co.id
```

Jalankan dengan **PM2** agar selalu aktif walau VPS reboot:

```bash
npm install -g pm2
pm2 start server/index.js --name pbh-mail-console
pm2 save
pm2 startup
```

### 4. Sambungkan ke Subdomain (Contoh: `mailadmin.purnabajaharsco.co.id`)

1. Tambahkan **DNS `A` Record**: `mailadmin` → `139.190.111.25` *(DNS Only)*.
2. Di **HestiaCP → WEB → Add Web Domain**, tambahkan `mailadmin.purnabajaharsco.co.id` lalu aktifkan **SSL Let's Encrypt**.
3. Buat file reverse proxy Nginx di `/home/adminPBH/conf/web/mailadmin.purnabajaharsco.co.id/nginx.ssl.conf_proxy` (atau edit template Nginx domain tersebut) untuk meneruskan trafik ke `http://127.0.0.1:4000`:

```nginx
location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

4. Reload Nginx: `nginx -t && systemctl reload nginx`.
5. Akses dashboard di **`https://mailadmin.purnabajaharsco.co.id`**!

---

## Catatan Keamanan

- Jangan pernah meng-upload atau membagikan file `server/.env` karena berisi `HESTIA_SECRET_KEY` dan `ADMIN_PASSWORD`.
- Semua panggilan ke HestiaCP REST API dilakukan lewat **backend Express**, bukan dari browser — sehingga kunci API tidak pernah terekspos ke publik.
- Cookie sesi menggunakan `HttpOnly`, `SameSite=Lax`, dan tanda tangan HMAC-SHA256.
