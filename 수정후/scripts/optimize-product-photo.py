import json
import sys
from PIL import Image, ImageOps

image = ImageOps.exif_transpose(Image.open(sys.argv[1]))
image.load()
if min(image.size) < 120:
    raise ValueError('Product photo resolution too low')
image.thumbnail((720, 720), Image.Resampling.LANCZOS)
if image.mode not in ['RGB', 'RGBA']:
    image = image.convert('RGBA' if 'transparency' in image.info else 'RGB')
image.save(sys.argv[2], 'WEBP', quality=86, method=6)
print(json.dumps({'width': image.width, 'height': image.height}))
