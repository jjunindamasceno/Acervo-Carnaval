cd /tmp/claude-0/s/434453404736/scratchpad/vid/v3
for m in v h; do for k in 0 1 2 3; do PARTE=$k/4 node rend.js $m p-$m$k.mp4 & done; wait
for k in 0 1 2 3; do echo "file 'p-$m$k.mp4'"; done > l-$m.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i l-$m.txt -i trilha3.wav -c:v copy -c:a aac -b:a 192k -af "loudnorm=I=-14:TP=-1.2:LRA=11" -ar 48000 -movflags +faststart -shortest v3-$m.mp4 && echo pronto $m; done
