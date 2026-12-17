# Football Animation

[English](README.md) · **Bahasa Indonesia**

Engine animasi sepak bola untuk AI agent. Jelaskan taktik atau gerakannya, pakai karakter 3D sendiri atau template low-poly bawaan, lalu dapatkan HTML interaktif atau video MP4. Semuanya dibuat di komputer sendiri tanpa API key.

<img src="preview-demo.webp" width="300" alt="Pemain nomor 10 melakukan step-over melewati bek lalu menembak ke pojok kanan atas">

`nomor 10 step over melewati 1 bek lalu menembak melengkung ke pojok kanan atas`

## Pasang

Clone repo ini ke folder skill agent:

~~~sh
git clone https://github.com/haikalaryn/Football-Animation.git .claude/skills/football-animation
~~~

Pakai `.agents/skills/football-animation` untuk agent yang membaca folder itu. Lalu minta dengan kata-katamu sendiri:

> Pakai football-animation. Ini karakterku hero.glb, jadikan nomor 10. Dia melewati satu bek dengan trivela lalu menembak ke pojok atas, tapi ditepis kiper. Simpan jadi MP4.

| Kebutuhan | Untuk |
|---|---|
| Node.js | Membuat HTML |
| `npm install`, Chrome atau Edge, FFmpeg | Render MP4 dan menjalankan tes |

Isi `CHROME_PATH` jika browser berada di lokasi khusus.

## Pakai tanpa agent

Buka [simulation.html](simulation.html) di browser, ketik prompt, lalu tekan **Simulasikan**. Dari terminal:

~~~sh
node scripts/simulate.cjs latihan.html "3 lawan 2, sayap kiri, kamera atas"
node scripts/simulate.cjs
node scripts/render-match.cjs gol.mp4 "nomor 9 dribel lalu menembak tinggi, gol"
~~~

Render MP4 memakai `simulation.html` di folder ini. Perintah kedua membuatnya kembali. Video berukuran 1080 x 1920 pada 60 fps tanpa suara. Tambahkan `landscape` untuk 1920 x 1080.

## Pakai karakter sendiri

Karakter sendiri bersifat opsional. Nomor yang tidak diberi file tetap memakai template low-poly.

- **Di simulator:** pilih nomor pemain, tekan **Impor karakter**, lalu pilih file `.glb` atau `.fbx`. Tekan **Pakai template** untuk kembali.
- **Di terminal:**

~~~sh
node scripts/render-match.cjs gol.mp4 --player 10=karakter.glb "nomor 10 trivela melewati 1 bek lalu menembak"
node scripts/render-match.cjs duel.mp4 --player 9=bintang.glb --player semua=bintang.glb "3 lawan 2, tim biru, lawan merah"
node scripts/simulate.cjs tim.html --player lawan=pemain.glb --player 1=kiper.fbx "3 lawan 2, ditepis kiper"
~~~

**Satu karakter untuk banyak pemain.** Pakai `lawan`, `tim` atau `semua` sebagai ganti nomor, atau pilihan yang sama di simulator. Jersey, celana dan sepatunya mengikuti warna tim, sedangkan kulit, rambut dan tinggi badan dibuat berbeda. Karakter yang dipasang ke satu nomor saja mempertahankan pakaian aslinya. Bentuk wajah dan model rambut tetap sama untuk semua salinan.

| Syarat | Keterangan |
|---|---|
| Rig manusia | Nama tulang Mixamo, Ready Player Me, VRM, Unreal atau Blender. Belum punya rig? Pasang dulu, misalnya lewat Mixamo |
| File | `.glb`, atau `.fbx` versi 7 ke atas dengan tekstur tertanam. GLB tanpa kompresi Draco, Meshopt atau KTX2 |
| FBX 6.1 | Dikonversi otomatis dari terminal jika Blender terpasang |

Ukuran, arah badan, panjang kaki dan bentuk sepatu disesuaikan otomatis. Pewarnaan jersey memerlukan mesh atau material baju yang terpisah dari badan. Wajah dan pakaian karakter belum dianimasikan terpisah. HTML dari `simulate.cjs --player` memuat file karakternya, jadi pastikan kamu boleh membagikan aset itu.

## Bahasa prompt

Lewat agent, pakai bahasa apa saja. Agent memahami maksudnya lalu menerjemahkannya untuk engine. Simulator dan terminal membaca bahasa Indonesia dan Inggris sehari-hari secara langsung, tanpa AI. Contoh:

- `Number 10 beats two defenders and passes to number 9, who shoots into the top right corner`
- `3v2 counter attack, blue team, red opponents, the keeper saves it`
- `nomor 10 melewati 2 bek, umpan ke nomor 9, lalu nomor 9 menembak ke pojok kanan atas`

Kata yang tidak dikenal ditolak dengan pesan, tidak ditebak. Tombol dan keterangan di simulator masih berbahasa Indonesia.

## Contoh prompt

| Jenis | Contoh |
|---|---|
| Skenario | `3 lawan 2`, `overlap`, `high pressing`, `build-up`, `sepak pojok kiri`, `bicycle kick crossing dari kanan`, `penalti` |
| Rangkaian aksi | `nomor 10 satu-dua dengan nomor 7 lalu menembak` |
| Hasil tembakan | `gol`, `meleset`, `melambung`, `kena tiang`, `kena mistar`, `ditepis kiper`, `ditangkap kiper` |
| Kamera | `kamera atas`, `ikuti bola`, `highlight nomor 11`, `orbit` |
| Tampilan | `tim biru, lawan merah, kiper kuning`, `rumput basah`, `tanpa overlay` |

### Istilah teknik

| Untuk | Istilah |
|---|---|
| Melewati bek | trivela, elastico, step over, cut inside, double touch, body feint |
| Mengumpan | trivela, rabona, finesse, chip, cutback, first time |
| Menembak | trivela, finesse atau melengkung, knuckleball, rabona, chip, panenka, volley, first time |

Sebut nomor pemainnya saat memakai istilah. Kiri dan kanan gawang dilihat dari sisi penendang. Istilah yang tidak dikenal ditolak dengan pesan. Sinonimnya ada di [kamus](assets/terms.js).

Untuk adegan lain, tulis naskah JSON dan jalankan dengan `--plan`. Lihat [contoh naskah](assets/examples/short-corner.script.json) dan [petunjuk lengkap](SKILL.md).

## Batas

- Gerakan dibuat secara prosedural, bukan motion capture.
- Hasil adegan mengikuti prompt. Ini bukan simulasi pertandingan bebas.
- Rangkaian aksi memuat paling banyak 8 aksi dan 2 bek yang dilewati.
- Roulette, nutmeg, backheel, sliding tackle, lemparan ke dalam dan karakter 2D belum tersedia.

## Kontribusi

Lihat [panduan kontribusi](CONTRIBUTING.md) (bahasa Inggris). Singkatnya, jalankan `npm install` lalu `npm test`. Untuk istilah baru, tambahkan data di [terms.js](assets/terms.js), gerakannya di [sequence.js](assets/sequence.js) dan [match.js](assets/match.js), serta tes yang mengukur gerakannya.

## Lisensi

[MIT](LICENSE). Kode dibuat dengan bantuan AI. Pustaka pihak ketiga yang disertakan adalah Three.js r160 beserta pemuat GLB dan FBX-nya ([MIT](assets/THREE-LICENSE.txt)), serta fflate ([MIT](assets/FFLATE-LICENSE.txt)).
