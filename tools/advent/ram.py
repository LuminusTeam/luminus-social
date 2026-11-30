# Julram för luckvideor: 1080x1350 bakgrund (ram.png) + snölager (sno.png, 1080x2700, transparent)
import random, math
from PIL import Image, ImageDraw, ImageFilter
W,H=1080,1350; random.seed(7)
bg=Image.new('RGB',(W,H))
px=bg.load()
for y in range(H):
  for x in range(W):
    d=math.hypot((x-W/2)/W,(y-H/2)/H)
    t=min(1,d*1.6)
    px[x,y]=(int(128-70*t),int(22-12*t),int(24-12*t))
d=ImageDraw.Draw(bg,'RGBA')
# diskret mönster av små stjärnor
for i in range(220):
  x,y=random.randint(0,W),random.randint(0,H); r=random.choice([1,1,2])
  d.ellipse([x-r,y-r,x+r,y+r],fill=(255,220,160,40))
GOLD=(232,181,77); GOLD2=(190,140,50)
d.rectangle([22,22,W-23,H-23],outline=GOLD,width=4)
d.rectangle([34,34,W-35,H-35],outline=GOLD2+(255,),width=2)
def gren(cx,cy,ang,L):
  for k in range(L):
    a=math.radians(ang); x=cx+math.cos(a)*k*3; y=cy+math.sin(a)*k*3
    for s in (-1,1):
      b=a+s*math.radians(60); l=14-k*0.08
      d.line([x,y,x+math.cos(b)*l,y+math.sin(b)*l],fill=(30+random.randint(0,25),90+random.randint(0,40),45,255),width=3)
# girlang överst och nederst
for yy,sgn in ((40,1),(H-40,-1)):
  for i in range(0,W+60,44):
    gren(i-30,yy,sgn*random.uniform(10,30),14)
    gren(i-10,yy,sgn*random.uniform(150,170),12)
  for i in range(30,W,90):
    c=random.choice([(200,30,40),(232,181,77),(220,220,230)])
    y=yy+sgn*random.randint(4,18); r=random.choice([9,11,13])
    d.ellipse([i-r,y-r,i+r,y+r],fill=c+(255,)); d.ellipse([i-r//3-2,y-r//2-2,i-r//3+2,y-r//2+2],fill=(255,255,255,170))
# järnek i hörnen
def jarnek(cx,cy,rot):
  for a in (rot-25,rot+25):
    r=math.radians(a); pts=[]
    for t in range(0,11):
      u=t/10; L=70*u; w=22*math.sin(math.pi*u)*(1+0.25*math.sin(u*math.pi*6))
      pts.append((cx+math.cos(r)*L-math.sin(r)*w, cy+math.sin(r)*L+math.cos(r)*w))
    for t in range(10,-1,-1):
      u=t/10; L=70*u; w=22*math.sin(math.pi*u)*(1+0.25*math.sin(u*math.pi*6))
      pts.append((cx+math.cos(r)*L+math.sin(r)*w, cy+math.sin(r)*L-math.cos(r)*w))
    d.polygon(pts,fill=(25,105,55,255),outline=(15,60,30,255))
  for dx,dy in ((0,0),(12,6),(4,14)):
    d.ellipse([cx+dx-8,cy+dy-8,cx+dx+8,cy+dy+8],fill=(200,25,35,255))
for (cx,cy,rot) in ((60,60,45),(W-60,60,135),(60,H-60,-45),(W-60,H-60,-135)):
  jarnek(cx,cy,rot)
bg.save('./ram.png')
# snölager
sn=Image.new('RGBA',(W,H*2),(0,0,0,0)); s=ImageDraw.Draw(sn)
for i in range(260):
  x,y=random.randint(0,W),random.randint(0,H); r=random.choice([2,2,3,3,4,5])
  a=random.randint(140,230)
  for yy in (y,y+H): s.ellipse([x-r,yy-r,x+r,yy+r],fill=(255,255,255,a))
sn=sn.filter(ImageFilter.GaussianBlur(0.8)); sn.save('./sno.png')
