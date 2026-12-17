"""Build offline, labelled comparisons from the CI captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path("theme-options")
fonts = {"A": "IBM Plex Sans Arabic", "B": "Readex Pro", "C": "Alexandria"}
surfaces = {"1": "White", "2": "Neutral", "3": "Burgundy"}
label = ImageFont.truetype("src/fonts/ReadexPro-Medium.ttf", 18)
tiles = [("ar", "Current")] + [("ar", f+s) for f in fonts for s in surfaces]
tiles.extend([("en", "A3"), ("en", "C2")])

for page in ("home", "item"):
    sheet = Image.new("RGB", (4*880, 3*800), "#240709")
    draw = ImageDraw.Draw(sheet)
    for i, (lang, key) in enumerate(tiles):
        x, y = (i % 4)*880+16, (i // 4)*800+14
        title = "Readex Pro + El Messiri" if key == "Current" else fonts[key[0]]+" / "+surfaces[key[1]]
        draw.text((x,y), f"{page.upper()}   {lang.upper()}   {key}   •   {title}    |    375 + 1440", font=label)
        for width, size, offset in [(375, 246, 0), (1440, 590, 258)]:
            with Image.open(out/f"{page}-{lang}-{width}-{key}.png") as im:
                # Include the first light band below the dark home hero.
                height = min(im.height, round(728*width/size))
                crop = im.crop((0, 0, width, height))
                sheet.paste(crop.resize((size, round(height*size/width)), Image.Resampling.LANCZOS), (x+offset,y+36))
    sheet.save(out/f"{page}-comparison.png")

(out/"index.html").write_text("""<!doctype html>
<html lang="en"><meta charset="utf-8"><title>JAZLA • Theme comparison</title>
<style>
body{margin:0;background:#240709;color:white;font:16px system-ui}
header{position:sticky;top:0;background:inherit;padding:1rem;display:flex;gap:1rem;flex-wrap:wrap}
select,a{font:inherit;color:inherit;background:#4A1014;padding:.4rem}
main{display:grid;grid-template-columns:1fr 1fr;gap:1rem}img{display:block;width:100%;margin:auto}
</style>
<header><strong>JAZLA</strong>
<select aria-label="Page"><option value="home">Home</option><option value="item">Product item</option></select>
<select aria-label="Width"><option>375</option><option>1440</option></select>
<select aria-label="First theme"></select><select aria-label="Second theme"></select>
<a href="home-comparison.png">Home sheet</a><a href="item-comparison.png">Item sheet</a></header>
<main><a><img alt="First capture"></a><a><img alt="Second capture"></a></main>
<script>
const [page,width,...choices]=document.querySelectorAll('select');
const tiles="""+str(tiles).replace("(", "[").replace(")", "]")+""";
for(const choice of choices) for(const [lang,key] of tiles){
 const name=key==='Current'?key:key+' '+"""+str(fonts)+"""[key[0]]+' / '+"""+str(surfaces)+"""[key[1]];
 choice.add(new Option(lang.toUpperCase()+' '+name,lang+'-'+key));
}
choices[1].value='ar-A3';
function render(){choices.forEach(({value},i)=>{
 const img=document.images[i], [lang,key]=value.split('-');
 img.style.maxWidth=width.value+'px';
 img.parentNode.href=img.src=[page.value,lang,width.value,key].join('-')+'.png';
})}
document.onchange=render;render();
</script></html>""", encoding="utf-8")
