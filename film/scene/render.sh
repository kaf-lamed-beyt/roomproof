#!/bin/sh
# renders the tenant's photos and the rewind, one process at a time and at low priority: ./film/scene/render.sh <folder>
# safe to stop and start again, frames already made are kept
set -e
here=$(cd "$(dirname "$0")" && pwd)
python=${PYTHON:-$HOME/.venvs/rooms/bin/python}
PHOTOS=1 nice -n 15 "$python" "$here/year.py" "$1/photos" 1600 40
nice -n 15 "$python" "$here/year.py" "$1/year" 1600 16
