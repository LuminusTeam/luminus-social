#!/bin/bash
# bygg2.sh N "Låttitel" bild.png ljud.mp3 ut.mp4  – julram, fallande snö, Ek & Lin
set -e
N=$1; T=$2; IMG=$3; AUD=$4; OUT=$5
D=$(dirname "$0")
SB=/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf
S=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
esc(){ printf '%s' "$1" | sed "s/:/\\\\:/g; s/'/\\\\'/g"; }
ffmpeg -y -loop 1 -i "$D/ram.png" -loop 1 -i "$IMG" -loop 1 -i "$D/sno.png" -i "$AUD" -filter_complex "
[1:v]scale=940:-2,pad=iw+16:ih+16:8:8:color=0xE8B54D,pad=iw+6:ih+6:3:3:color=0x5a0e0e[fg];
[0:v][fg]overlay=(W-w)/2:(H-h)/2+10[b];
[2:v]format=rgba[s];
[b][s]overlay=x=0:y='-1350+mod(t*40\,1350)'[c];
[c]drawtext=fontfile=$SB:text='Lucka $N':fontsize=80:fontcolor=white:x=(w-tw)/2:y=120:shadowcolor=black@0.6:shadowx=2:shadowy=2,
drawtext=fontfile=$SB:text='$(esc "$T")':fontsize=54:fontcolor=#E8B54D:x=(w-tw)/2:y=222:shadowcolor=black@0.6:shadowx=2:shadowy=2,
drawtext=fontfile=$S:text='Ek & Lin – unplugged':fontsize=38:fontcolor=white:x=(w-tw)/2:y=h-250,
drawtext=fontfile=$S:text='Vretas adventskalender 2026':fontsize=34:fontcolor=#E8B54D:x=(w-tw)/2:y=h-190,
drawtext=fontfile=$S:text='Direction, Ideas, text and design by MS, editing and generation by AI':fontsize=26:fontcolor=white@0.85:x=(w-tw)/2:y=h-130,
fade=t=in:st=0:d=1.5,fade=t=out:st=73:d=2,format=yuv420p[v];
[3:a]atrim=0:75,afade=t=in:st=0:d=1,afade=t=out:st=71:d=4[a]" \
 -map "[v]" -map "[a]" -t 75 -r 25 -c:v libx264 -preset veryfast -crf 31 -maxrate 210k -bufsize 420k \
 -c:a aac -b:a 96k -movflags +faststart "$OUT"
