import sys; from PIL import Image, ImageFilter, ImageChops; import random
# what a phone does to a picture: slight softening, vignette, sensor grain
src, dst, seed = sys.argv[1], sys.argv[2], int(sys.argv[3]); im = Image.open(src).convert("RGB"); w, h = im.size
im = im.filter(ImageFilter.GaussianBlur(w/4800))
v = Image.radial_gradient("L").resize((int(w*1.5), int(h*1.5))).crop((w//4, h//4, w//4+w, h//4+h)).point(lambda x: 255-int(max(0, x-60)*.32)); im = ImageChops.multiply(im, Image.merge("RGB", (v,v,v)))
random.seed(seed); g = Image.effect_noise((w, h), 11).filter(ImageFilter.GaussianBlur(.6)); im = Image.blend(im, ImageChops.overlay(im, Image.merge("RGB", (g,g,g))), .4)
im.save(dst, quality=84, optimize=True, progressive=True)
