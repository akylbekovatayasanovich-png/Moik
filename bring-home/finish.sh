#!/usr/bin/env bash
# Only run in private storage. The second argument supplies the original AAC.
set -euo pipefail
parts=$(realpath "${1:?Give the directory of downloaded Actions artifacts}")
source_audio=${2:?Provide the reference file locally}
out=${3:-ascent.mp4}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
test "$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate -of csv=p=0 "$source_audio")" = 'aac,44100'
for i in {0..270..30}; do
    printf -v file 'part%03d.mp4' "$i"
    mapfile -t match < <(find "$parts" -type f -name "$file")
    test "${#match[@]}" -eq 1
    test "$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "${match[0]}")" = '1080,1920,60/1,30'
    ln -s "${match[0]}" "$tmp/$file"
    printf 'file %s\nduration 0.5\n' "$file" >> "$tmp/list.txt"
done
ffmpeg -v error -nostdin -n -f concat -safe 1 -i "$tmp/list.txt" -i "$source_audio" \
    -map 0:v:0 -map 1:a:0 -t 5 -c copy -bsf:a "setts=duration='min(DURATION,220500-PTS)'" \
    -movflags +faststart "$out"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out")" = 300
ffmpeg -v error -xerror -i "$out" -f null -
