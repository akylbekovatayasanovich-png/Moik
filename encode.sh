#!/bin/bash
set -euo pipefail
# Argument 1: directory with the 180 test PNGs. Argument 2: optional private comparison clip.
cd "$(dirname "$0")"
flags=(-an -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -x264-params colorprim=bt709:transfer=bt709:colormatrix=bt709 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 -movflags +faststart+write_colr)
ffmpeg -loglevel error -y -framerate 30 -pattern_type glob -i "$1/*.png" -vf "format=rgb24,lut3d=file=cellar.cube:interp=tetrahedral,scale=out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p" "${flags[@]}" ../shared/Light.mp4
if [[ $# -gt 1 ]]; then
ffmpeg -loglevel error -y -i "$2" -i ../shared/Light.mp4 -filter_complex "[0:v]trim=end_frame=504,select='between(n,144,263)+between(n,444,503)',settb=1/30,setpts=N,scale=324:576:flags=lanczos,setsar=1[left];[left][1:v]hstack=inputs=2:shortest=1" -r 30 "${flags[@]}" ../shared/Light-compare.mp4
fi
