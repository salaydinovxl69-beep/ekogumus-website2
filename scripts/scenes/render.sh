#!/bin/bash
# Снимает все сцены: render.sh [сколько процессов]. Готовые кадры пропускает,
# поэтому прерванный расчёт можно просто запустить ещё раз. На 4 ядрах — около часа.
cd "$(dirname "$0")" || exit 1
P=${1:-$(nproc)}
PY=${PYTHON:-python3}
O=${SCENES_OUT:-$PWD/out}
export SCENES_OUT=$O
each() { for ((k = 0; k < P; k++)); do echo "seq.py $1 $k $P $2 $3 $4 $O/$1"; done; }
{
  echo "still.py plate 1 36"
  echo "still.py nobag 1 24"
  for i in 0 1 2; do echo "seq.py hero$i 0 1 2400 36 1000 $O/hw$i"; done
  each leaves 1280 8 1
  each bag 1280 7 1
  each sieve 1280 6 1
  each worms 1280 7 2
  for i in 0 1 2; do each "hero$i" 1600 10 2; done
  echo "extra.py good 1800 16 1"
  echo "extra.py bad 1800 14 1"
  echo "extra.py turf 2400 16 1"
  echo "extra.py edge 2400 12 1"
  for g in 1 2 4; do echo "extra.py g$g 560 24 1"; done
} | xargs -P "$P" -I{} bash -c "$PY {} && echo 'готово: {}'"
