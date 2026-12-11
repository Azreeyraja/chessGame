# Catur 2D

Untuk lawan bot atau bermain berdua pada peranti yang sama. Buka index.html dalam browser.
Boleh juga hos fail projek di mana-mana static hosting.

Pilih buah pihak yang sedang bermain, kemudian pilih petak bertanda.
Papan menyokong klik, sentuhan, dan kekunci anak panah diikuti Enter/Space
selepas memfokuskan petak. Putih bermula dahulu.

Termasuk check, checkmate, stalemate, castling, en passant, empat pilihan
promotion, undur satu gerakan, pusing papan dan rekod gerakan.
Butang Tuntut seri muncul selepas kedudukan berulang tiga kali atau
100 separuh gerakan tanpa gerakan pawn atau tangkapan. Lima ulangan atau
150 separuh gerakan menyebabkan seri automatik. Tuntutan dalam UI dibuat
berdasarkan kedudukan semasa.

## Fail

- index.html — struktur halaman
- style.css — paparan papan dan susun atur responsif
- engine.js — logik catur
- game.js — interaksi papan, rekod dan status

Tiada npm, pustaka luar atau server diperlukan.

## Mod bot dan animasi

Mod lalai ialah **Lawan bot**. Kau main Putih dan bot main Hitam.
Pilih tahap **Mudah**, **Sederhana** atau **Sukar**. Bot memilih gerakan
sah menggunakan carian minimax dengan pemangkasan alpha-beta.
Tahap lebih tinggi mencari balasan lebih jauh. Pilih **Dua pemain**
untuk bermain secara bergilir pada peranti yang sama.

Dalam mod bot, **Undur** kembali ke giliran kau. Buah meluncur ke petak
destinasi, termasuk raja dan rook ketika castling. Animasi gerakan
dimatikan apabila tetapan peranti meminta gerakan dikurangkan.

- bot.js — penilaian kedudukan dan pilihan gerakan bot

Bila buah ditangkap, buah itu pudar dan petaknya berkelip. Dalam en passant,
kesan muncul pada petak pawn yang ditangkap. Gunakan butang Undur atau
Ctrl+Z (Cmd+Z pada Mac). Mod dua pemain undur satu gerakan. Mod bot kembali
ke giliran pemain, termasuk ketika bot masih menunggu untuk bergerak.
