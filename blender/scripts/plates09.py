from PIL import Image,ImageDraw,ImageFont
import math,random
from pathlib import Path
d=Path(__file__).resolve().parents[1]/'renders/winter09'
d.mkdir(exist_ok=True)
random.seed(9)
for name,title in [('red','红 茶'),('green','绿 茶'),('spring','四季春'),('water','热 水'),('frost','四年鲜桃'),('dry','凝霜  /  CO₂'),('gold','千溴水'),('coffee','速 溶'),('fire','火麒麟'),('order','07 / 02')]:
 a=Image.new('RGB',(512,180),'#f8efdb');g=ImageDraw.Draw(a);g.rectangle((6,6,505,173),outline='#af8246',width=6)
 g.text((256,85),title,font=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',71),anchor='mm',fill='#22344b')
 a.save(d/(name+'.png'))
a=Image.new('RGB',(2048,512),'#284761');g=ImageDraw.Draw(a)
for k in (8,22):g.rectangle((k,k,2047-k,511-k),outline='#e8ca8e',width=4)
for i,c in enumerate(['#ffe688','#c15e48','#fc9936','#b68a6b','#9bb890','#efaa91']):
 x=224+i*320
 g.polygon([(x-85,166),(x+85,166),(x+61,384),(x-61,384)],fill='#e3edf1')
 g.polygon([(x-72,204),(x+72,204),(x+54,372),(x-54,372)],fill=c)
 g.line((x,188,x+38,96,x+87,89),fill='white',width=10)
 g.ellipse((x-94,123,x-17,200),fill=c,outline='white',width=6)
 g.line((x-58,227,x-47,322),fill='white',width=7)
 for j in range(6):
  t=j*math.pi/3;g.line((x,282,x+31*math.cos(t),282+31*math.sin(t)),fill='white',width=5)
a.save(d/'menu.png')
a=Image.new('RGB',(2048,1024));g=ImageDraw.Draw(a)
for j in range(1024):
 v=math.exp(-((j-650)/245)**2);g.line((0,j,2048,j),fill=(int(13+76*v),int(29+108*v),int(80+133*v)))
for i in range(600):
 x=random.randrange(2048);y=random.randrange(700);g.ellipse((x,y,x+2,y+2),'#fbf6e4')
for i in range(30):
 x=i*72;y=random.randint(569,770);g.rectangle((x,y,x+72,1024),'#142442')
 if i%4==1:
  g.polygon([(x,y),(x-5,y-40),(x+36,y-106),(x+77,y-40),(x+72,y)],fill='#172643')
 for u in range(3):
  for v in range(5):
   if random.random()<.35:g.rectangle((x+9+u*20,y+18+v*34,x+17+u*20,y+34+v*34),'#ffd798')
a.save(d/'sky.png')
