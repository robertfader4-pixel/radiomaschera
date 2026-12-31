"""Sigle senza voce: acqua della laguna e campane lontane (sintesi, nessun campione). python3 tools/sigle.py"""
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def water(n,rng):
    out=[]
    for ch in range(2):
        t=np.arange(n)/SR; w=rng.standard_normal(n); env=np.zeros(n)
        c=0.0
        while c<n/SR:                       # onde piccole contro la pietra
            r,d,a=rng.uniform(.15,.4),rng.uniform(.5,1.1),rng.uniform(.4,1)
            u=t-c; env+=a*np.where(u<0,0,np.where(u<r,np.sin(np.pi/2*np.clip(u/r,0,1))**2,np.exp(-np.clip(u-r,0,None)/d*2.2)))
            c+=rng.uniform(.7,1.7)
        s=bp(w,350,1500)*env*.5+bp(w,1500,5000)*env**2*.12+bp(w,60,220)*.25
        for _ in range(int(n/SR*7)):        # gocce e bolle
            p=rng.integers(0,n-9000); L=rng.integers(1500,5000); u=np.arange(L)/SR; f=rng.uniform(450,1300)
            s[p:p+L]+=np.sin(2*np.pi*(f*u+f*2.2*u*u))*np.exp(-u*rng.uniform(45,90))*rng.uniform(.02,.09)
        out.append(s)
    return np.array(out)
def bell(f,n,at,g):
    t=np.arange(n)/SR-at; e=t>=0; y=np.zeros(n)
    for r,a,d in((.5,.5,4.5),(1,1,3),(1.19,.6,2.4),(1.5,.35,1.8),(2,.6,1.5),(2.74,.25,.9),(3.76,.12,.5)):
        y+=np.where(e,a*np.sin(2*np.pi*f*r*t)*np.exp(-np.clip(t,0,None)/d*1.6),0)
    return y*g*np.where(e,np.minimum(1,np.clip(t,0,None)/.006),0)
def make(name,dur,bells,seed):
    rng=np.random.default_rng(seed); n=int(dur*SR); x=water(n,rng)
    b=sum(bell(f,n,a,g) for f,a,g in bells)
    ir=[rng.standard_normal(int(2.6*SR))*np.exp(-np.arange(int(2.6*SR))/SR*2.4) for _ in(0,1)]
    for c in(0,1):
        wet=fftconvolve(b,ir[c])[:n]; wet=sosfilt(butter(1,3200,'low',fs=SR,output='sos'),wet)
        x[c]=x[c]/np.std(x[c])*.05+(b*.35/np.max(np.abs(b))+wet/np.max(np.abs(wet))*.5)*.42
    fi,fo=int(1.2*SR),int(2.8*SR); x[:,:fi]*=np.linspace(0,1,fi)**1.5; x[:,-fo:]*=np.linspace(1,0,fo)**1.5
    x*=.6/np.max(np.abs(x)); os.makedirs('audio/sigle',exist_ok=True)
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','160k',f'audio/sigle/{name}.mp3'],input=x.T.astype('f4').tobytes(),check=True)
make('campane-lontane',13,[(293.66,1.4,1),(220,3.6,.9),(246.94,5.8,.8)],1)
make('mezzanotte-in-laguna',14,[(146.83,1.2,1),(146.83,4.4,.85),(146.83,7.6,.7)],2)
make('la-gondola-passa',11,[(440,1.8,.7),(349.23,2.9,.6),(293.66,4,.8)],3)
