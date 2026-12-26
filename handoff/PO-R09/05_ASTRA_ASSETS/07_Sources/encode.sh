#!/usr/bin/env bash
# 173 frames. The last presentation interval is 800 ticks instead of 1000.
set -euo pipefail
src=${1:-frames}
dest=${2:-motion-rebuild.mp4}
tmp=$(mktemp -d)
trap 'rm -f "$tmp/full.mp4";rmdir "$tmp"' EXIT
ffmpeg -loglevel error -framerate 24 -i "$src/%03d.png" -map 0:v:0 -frames:v 173 -an -vf 'scale=854:480:flags=lanczos:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p' -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -profile:v high -level:v 3.1 -g 48 -bf 0 -threads 5 -preset slow -crf 19 -maxrate 1950k -bufsize 2700k -video_track_timescale 24000 "$tmp/full.mp4"
ffmpeg -loglevel error -i "$tmp/full.mp4" -c copy -bsf:v 'setts=duration=if(eq(N\,172)\,800\,1000)' -video_track_timescale 24000 -movflags +faststart "$dest"
ffprobe -v error -show_entries stream=width,height,codec_name,r_frame_rate,duration,time_base,nb_frames "$dest"
