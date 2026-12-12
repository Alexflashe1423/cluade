import sys
from PIL import Image
out = sys.argv[1]; ims = [Image.open(p).resize((270, 480)) for p in sys.argv[2:]]
W = Image.new("RGB", (270 * len(ims), 480))
for i, im in enumerate(ims): W.paste(im, (i * 270, 0))
W.save(out)
