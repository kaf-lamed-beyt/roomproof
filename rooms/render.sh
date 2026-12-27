#!/bin/sh
# makes the start page pictures: ./rooms/render.sh [america|europe|lagos] [width] [folder]
# with no room named it makes all three. see README, "Start page photos"
set -e
here=$(cd "$(dirname "$0")" && pwd)
python=${PYTHON:-python3}
width=${2:-2400}
out=${3:-$here/../src/photos}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for room in ${1:-america europe lagos}; do
  for when in before after; do
    case $room in
      america) script=america_europe.py; style=us ;;
      europe) script=america_europe.py; style=eu ;;
      lagos) script=lagos.py; style= ;;
      *) echo "no room called $room"; exit 1 ;;
    esac
    "$python" "$here/$script" "$when" "$width" 64 "$tmp/room.png" $style > "$tmp/log" 2>&1 || { cat "$tmp/log"; exit 1; }
    seed=1; [ "$when" = after ] && seed=2
    "$python" "$here/finish.py" "$tmp/room.png" "$out/$room-$when.jpg" "$seed"
    echo "$room-$when.jpg"
  done
done
