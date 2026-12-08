# ⚽ Stadion Senja — Game Sepak Bola 5 lawan 5

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ardanfthllh/soccer-game-08-dec/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ardanfthllh/soccer-game-08-dec/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Game sepak bola 2D orisinal yang jalan offline di browser desktop, dibuat untuk
bounty **Make the best soccer game** ($100) di [make.fun](https://make.fun/c/best-soccer-game-20261207-1600).

## Cara main

Satu babak **90 detik** (jam menunjukkan 90 menit): **Merah Senja** (kamu)
melawan **Biru Pantai**. Cetak gol sebanyak-banyaknya sebelum peluit panjang.

1. **Rebut bola** — kamu mengendalikan pemain berlingkar kuning, yang paling
   dekat dengan bola; kontrol berpindah otomatis saat bola berganti kaki
2. **Oper** dengan **X** ke rekan setim ke arah kursor, atau **tembak** dengan
   **Spasi** ke arah gawang lawan — atau klik langsung ke titik yang dituju
3. **Sprint** dengan **Shift**, tapi stamina terkuras: kalau habis, larimu
   melambat sampai stamina pulih
4. Tembakan yang melambung, kiper yang menepis, dan penonton yang melonjak
   setiap kali bola melewati garis gawang

Lawanmu bukan boneka: pemain Biru Pantai mengejar bola, menekan pembawa bola
sampai merebutnya, dan menembak begitu masuk jarak tembak. Kiper menjaga garis
gawang dan menangkap bola yang datang pelan.

## Kontrol

- **WASD / Panah**: gerak · **Shift**: sprint
- **Spasi**: tembak ke gawang · **Klik mouse**: tembak ke titik klik
- **X**: oper ke rekan setim · **P**: jeda · **Enter**: mulai / main lagi

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Lisensi

MIT — lihat [LICENSE](LICENSE).
