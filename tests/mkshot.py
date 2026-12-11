import sys
from PIL import Image, ImageDraw, ImageFont
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def shot(path, name, msgs):
    W,H=1080,1920; im=Image.new('RGB',(W,H),'#e2e8f0'); d=ImageDraw.Draw(im)
    d.rectangle([0,0,W,90],fill='#0068ff'); d.text((40,22),'9:41',font=ImageFont.truetype(FB,40),fill='white'); d.text((860,22),'LTE 85%',font=ImageFont.truetype(F,36),fill='white')
    d.rectangle([0,90,W,250],fill='#0068ff'); d.text((40,120),'<',font=ImageFont.truetype(FB,64),fill='white')
    d.text((120,110),name,font=ImageFont.truetype(FB,52),fill='white'); d.text((120,185),'Vừa mới truy cập',font=ImageFont.truetype(F,34),fill='#dbeafe')
    y=320; f=ImageFont.truetype(F,44)
    for who,t in msgs:
        tw=d.textlength(t,font=f); bw=min(W-200,tw+60)
        x=40 if who=='k' else W-40-bw
        d.rounded_rectangle([x,y,x+bw,y+100],28,fill='white' if who=='k' else '#d4e6ff'); d.text((x+30,y+25),t,font=f,fill='#111')
        y+=140
    im.save(path)
shot(sys.argv[1]+'/don-mau-1.png','Chị Lan Anh',[('k','Em ơi cho chị 2 cơm sườn, 1 cơm gà xối mỡ'),('k','1 phần ít cơm giúp chị nha'),('k','Giao tới 123 Nguyễn Trãi, Phường 2, Quận 5'),('k','Sđt 0901 234 567'),('q','Dạ em nhận rồi ạ')])
shot(sys.argv[1]+'/don-mau-2.png','Chị Lan Anh',[('k','Em ơi đổi cơm gà thành cơm cá kho nha'),('q','Dạ được chị')])
