#!/bin/zsh
# Converte os renders (render/out) nas imagens do site.
cd "${0:A:h}/.."; O=render/out; I=site/img; mkdir -p $I
cwebp -quiet -q 84 -m 6 $O/base_desktop.png -o $I/estante-d.webp
cwebp -quiet -q 84 -m 6 $O/base_mobile.png -o $I/estante-m.webp
[[ -f $O/casa.png ]] && cwebp -quiet -q 84 -m 6 $O/casa.png -o $I/casa.webp
T=$(mktemp -d)
for par in desktop:d mobile:m; do l=${par%%:*}; k=${par##*:}
 for id in corte barba ritual corte-barba miudos livros; do
  [[ -f $O/px_${l}_${id}_14.png ]] || continue
  ( ffmpeg -v error -y -i $O/px_${l}_${id}_%02d.png -vf "scale=iw*0.8:-2:flags=lanczos,tile=7x2" -frames:v 1 $T/$k-$id.png && cwebp -quiet -q 80 -m 6 $T/$k-$id.png -o $I/livro-$k-$id.webp ) &
 done; wait
done
[[ -f $O/poste_23.png ]] && ffmpeg -v error -y -start_number 0 -i $O/poste_%02d.png -vf "tile=12x2" -frames:v 1 $T/p.png && cwebp -quiet -q 82 $T/p.png -o $I/poste.webp
du -ch $I/*.webp | tail -1
