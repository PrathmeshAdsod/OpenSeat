"""Compose the real hosted takes, timed narration, original underscore and English captions."""
import json, math, subprocess, textwrap, sys
from pathlib import Path
from functools import lru_cache
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageOps
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
W,H,F=1920,1080,30
root=Path('.work/film');out=Path('delivery');out.mkdir(exist_ok=True)
story=json.loads((root/'audio/timing.json').read_text('utf8'))
takes=root/'takes';manifest={x['key']:x['frames'] for x in json.loads((takes/'manifest.json').read_text())}
fontdir=root/'fonts';fontdir.mkdir(exist_ok=True)
for filename,source,weight in [('serif','node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2',None),('sans','node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',500),('bold','node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',720)]:
    f=TTFont(source)
    if weight: f=instantiateVariableFont(f,{'wght':weight},inplace=False)
    f.flavor=None;f.save(fontdir/(filename+'.ttf'))
@lru_cache(maxsize=100)
def font(face,size):return ImageFont.truetype(str(fontdir/(face+'.ttf')),size)
def txt(d,xy,s,face,size,fill):d.text(xy,s,font=font(face,size),fill=fill,stroke_width=0)
teal='#073c3b';white='#f6fbf8';gold='#f0ca72';mint='#b4d4ca';ink='#102e31'
def linear(a,b,v):return a+(b-a)*v
def smooth(v):v=max(0,min(1,v));return v*v*(3-2*v)
def crop(image,rect,w,h,zoom=1,dx=0,dy=0):
    l,t,r,b=rect;cw=r-l;ch=b-t;aspect=w/h
    if cw/ch>aspect: cw=ch*aspect
    else: ch=cw/aspect
    cw/=zoom;ch/=zoom;cx=(l+r)/2+dx;cy=(b+t)/2+dy
    cx=max(cw/2,min(image.width-cw/2,cx));cy=max(ch/2,min(image.height-ch/2,cy))
    return image.transform((w,h),Image.Transform.EXTENT,(cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2),Image.Resampling.BICUBIC)
art=Image.open('public/assembly.webp').convert('RGB')
@lru_cache(maxsize=110)
def frame(key,n):return Image.open(takes/key/(str(n).zfill(4)+'.jpg')).convert('RGB')
def shot(key,t,rect,w,h,v=0):
    count=manifest[key];n=min(count-1,max(0,int(t*count)))
    return crop(frame(key,n),rect,w,h,1+v*.024)
def logo(d,x,y,color=white):
    d.rounded_rectangle((x,y,x+45,y+45),10,fill=gold);d.rounded_rectangle((x+9,y+10,x+33,y+26),4,outline=teal,width=3);d.line((x+8,y+29,x+35,y+29),fill=teal,width=3)
    for dx in [11,32]:d.line((x+dx,y+29,x+dx,y+35),fill=teal,width=3)
    txt(d,(x+57,y-5),'OpenSeat','bold',38,color)
# Fraction, take, visible frame range, source-camera bounds, editorial callout.
shots={
'private':[(0,.44,'private-entry',.15,1,(290,70,1030,565),'A private note'),(.44,1,'private-review',0,1,(292,238,1030,749),'Review the local interpretation')],
'plan':[(0,.46,'plan',.2,1,(25,386,937,875),'A workable itinerary'),(.46,.83,'request',0,.16,(360,200,966,684),'Share a specific request'),(.83,1,'request',.99,1,(28,305,774,705),'Request sent to organizers')],
'inbox':[(0,.38,'inbox',.5,1,(306,243,1019,624),'The original venue message'),(.38,.78,'cloud',0,.6,(286,72,1032,578),'Review the cloud assessment'),(.78,1,'cloud',.65,1,(282,326,1035,868),'Confirm the quoted window')],
'resolve':[(0,.27,'conflict',0,.18,(27,7,781,411),'The room becomes unavailable'),(.27,.61,'conflict',.55,1,(280,85,1040,730),'Compare feasible rooms'),(.61,.83,'resolve',.3,.57,(284,292,1040,869),'Inspect rejected alternatives'),(.83,1,'publish',.65,1,(25,5,1005,530),'Publish the change')],
'replan':[(0,.42,'replan',0,.48,(25,290,1033,830),'A change reaches River'),(.42,.70,'replan',.7,1,(360,185,956,697),'Check the new room'),(.70,1,'updated',0,1,(29,310,1048,856),'Published programme history')]
}
left_titles={'private':['A plan that','stays private.'],'plan':['A day that','actually fits.'],'inbox':['A message','changes','the day.'],'resolve':['Keep the','promise.'],'replan':['One change','reaches','everyone.']}
context={'private':['Gemini Nano','On-device inference'],'plan':['Attendee itinerary','Confirmed facilities'],'inbox':['Cloud Gemini','Shared operational data'],'resolve':['Schedule validation','Organizer approval'],'replan':['Live programme','Private reassessment']}
def get_caption(s,t):
    for start,end,line in s['captions']:
        if not start<=t<end:continue
        words=line.split();groups=[];group=[]
        for w in words:
            if group and len(' '.join(group+[w]))>57:groups.append(group);group=[]
            group.append(w)
        if group:groups.append(group)
        weight=sum(len(' '.join(g)) for g in groups)
        pos=(t-start)/(end-start)*weight
        for g in groups:
            pos-=len(' '.join(g))
            if pos<=0:return ' '.join(g)
        return ' '.join(groups[-1])
    return ''
def draw_frame(s,second,index,global_t,total):
    key=s['key'];pct=second/s['duration']
    if key in ['intro','end']:
        img=crop(art,(0,0,art.width,art.height),W,H,1.01+.065*pct,12*pct)
        gradient=np.uint8(np.linspace(235,35,W));mask=Image.fromarray(np.repeat(gradient[None,:],H,axis=0))
        img=Image.composite(Image.new('RGB',(W,H),'#073333'),img,mask);d=ImageDraw.Draw(img);logo(d,86,70)
        if key=='intro':
            txt(d,(95,274),'11:30     /     Assembly Forum','bold',32,gold)
            txt(d,(85,348),'The room','serif',170,white);txt(d,(85,515),'just closed.','serif',170,white)
            d.line((94,777,610,777),fill=mint,width=2);txt(d,(94,806),'Robotics lab     /     60 seats','sans',30,white)
        else:
            txt(d,(88,338),'Make events adapt','serif',135,white);txt(d,(88,477),'to people.','serif',135,white);txt(d,(96,730),'openseat-forum-2026.web.app','sans',39,gold)
    else:
        img=Image.new('RGB',(W,H),teal);d=ImageDraw.Draw(img);logo(d,62,53)
        txt(d,(73,212),s['chapter'],'bold',30,gold)
        title_size=90
        while max(d.textlength(line,font=font('serif',title_size)) for line in left_titles[key])>367:title_size-=1
        for i,line in enumerate(left_titles[key]):txt(d,(65,275+i*94),line,'serif',title_size,white)
        d.line((73,685,375,685),fill='#779e93',width=2)
        for i,line in enumerate(context[key]):txt(d,(74,715+i*43),line,'sans',26,mint)
        selection=next((a for a in shots[key] if a[0]<=pct<a[1]),shots[key][-1]);a,b,k,lo,hi,rect,label=selection
        f=max(0,min(1,(pct-a)/(b-a)));v=smooth(f);im=shot(k,linear(lo,hi,v),rect,1400,750,v)
        d.rounded_rectangle((455,117,1873,921),17,fill='#eaf2ee');txt(d,(487,125),label,'bold',27,ink);img.paste(im,(464,165))
        d=ImageDraw.Draw(img);txt(d,(460,51),'Assembly Forum','sans',32,white);txt(d,(1535,62),'Product walkthrough','sans',24,mint)
    d=ImageDraw.Draw(img)
    caption=get_caption(s,second)
    if caption:
        cw=d.textlength(caption,font=font('sans',35));left=(W-cw)/2
        d.rounded_rectangle((int(left)-22,955,int(left+cw)+22,1023),12,fill='#092b2d');txt(d,(int(left),964),caption,'sans',35,white)
    d.rectangle((0,H-5,int(W*global_t/total),H),fill=gold)
    return img
def stamp(t):
    v=int(round(t*1000));return f'{v//3600000:02}:{v//60000%60:02}:{v//1000%60:02},{v%1000:03}'
total=sum(s['duration'] for s in story);sr=24000
voice=[];offset=0;captions=[];chapters=[]
for s in story:
    chapters.append([round(offset,2),s['heading']])
    wav,rate=sf.read(root/'audio'/(s['key']+'.wav'));assert rate==sr;voice.extend(wav)
    for start,end,line in s['captions']:captions.append(f'{len(captions)+1}\n{stamp(offset+start)} --> {stamp(offset+end)}\n'+ '\n'.join(textwrap.wrap(line,69))+'\n')
    offset+=s['duration']
(out/'OpenSeat-English.srt').write_text('\n'.join(captions),encoding='utf8')
(root/'chapters.json').write_text(json.dumps(chapters,indent=2))
# Original quiet mallet and bass score, ducked later by the spoken track.
rng=np.random.default_rng(38);voice=np.asarray(voice,np.float32);music=np.zeros((len(voice),2),np.float32)
def tone(at,hz,duration,amp,pan,decay):
    start=int(at*sr);n=min(int(sr*duration),len(voice)-start)
    if n<=0:return
    time=np.arange(n)/sr;env=np.minimum(time/.018,1)*np.exp(-time*decay)*np.minimum(np.maximum(duration-time,0)/.14,1)
    sound=amp*env*(np.sin(2*np.pi*hz*time)+.22*np.sin(2*np.pi*hz*2*time)+.075*np.sin(2*np.pi*hz*3*time))
    music[start:start+n]+=sound[:,None]*np.array([1-pan,pan])[None,:]
chords=[[50,57,62,65,69],[46,53,58,62,65],[48,55,60,64,67],[45,52,57,62,64]]
beat=.49
for i in range(math.ceil(total/beat)):
    chord=chords[(i//16)%4]
    if i%4==0:tone(i*beat,440*2**((chord[0]-12-69)/12),2.1,.12,.48,.85)
    if i%2==0 or i%8==5:tone(i*beat,440*2**((chord[[1,3,2,4,3,2,4,1][i%8]]+12-69)/12),1.8,.10,.28+(.45 if i%4 else 0),2.8)
music*=np.minimum(np.arange(len(voice))/(sr*1.4),1)[:,None]*np.minimum(np.arange(len(voice))[::-1]/(sr*2),1)[:,None]
sf.write(root/'score.wav',music,sr);sf.write(root/'narration.wav',voice,sr)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(root/'narration.wav'),'-i',str(root/'score.wav'),'-filter_complex','[0:a]asplit=2[v][side];[1:a][side]sidechaincompress=threshold=0.025:ratio=5:attack=15:release=400[m];[v]pan=stereo|c0=c0|c1=c0[st];[st][m]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=6[a]','-map','[a]','-ar','48000',str(root/'mix.wav')],check=True)
picture=root/'picture.mp4';cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-an','-c:v','libx264','-threads','5','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',str(picture)]
with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
    offset=0;count=0
    for i,s in enumerate(story):
        final=round((offset+s['duration'])*F)
        for n in range(count,final):
            sec=n/F-offset;img=draw_frame(s,max(0,sec),i,n/F,total);proc.stdin.write(img.tobytes())
            if i==0 and n==0:img.resize((1280,720),Image.Resampling.LANCZOS).save(out/'OpenSeat-cover.jpg',quality=94)
        count=final;offset+=s['duration'];print('Rendered',s['key'],final,flush=True)
    proc.stdin.close();assert proc.wait()==0
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(picture),'-i',str(root/'mix.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',str(out/'OpenSeat-The-Room-Just-Closed.mp4')],check=True)

