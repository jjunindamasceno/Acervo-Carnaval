from voz import *
import sys,json,glob
T=json.load(open('../v4/tempos4.json'));TOT,BV=T['total'],T['B'];n=int(TOT*SR);voz=np.pad(voz,(0,max(0,n-len(voz))))[:n];FIM=128
def conv(a,k):
    N=len(a)+len(k)-1;M=1<<int(np.ceil(np.log2(N)));o=np.fft.irfft(np.fft.rfft(a,M)*np.fft.rfft(k,M),M);d=(len(k)-1)//2;return o[d:d+len(a)]
def le(f,e=1.,extra=''):
    fl=','.join(x for x in ([f'atempo={e:.6f}'] if abs(e-1)>1e-4 else [])+([extra] if extra else []))
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,*(['-af',fl] if fl else []),'-ar',str(SR),'-ac','2','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def fluxo(x,h=256,w=1024):
    m=x.mean(1);i=np.arange(0,len(m)-w,h);F=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m,w)[i]*np.hanning(w),axis=1));f=np.maximum(0,np.diff(np.log1p(F*10),axis=0)).sum(1);return (f-f.mean())/f.std(),SR/h
def bate(fl,fs,b0,d):
    best=(-9,)
    for bpm in np.arange(b0-d,b0+d,.05):
        P=60/bpm*fs
        for o in np.arange(0,P,2.):
            s=fl[np.round(o+np.arange(0,len(fl)-2*P,P)).astype(int)].mean()
            if s>best[0]: best=(s,bpm,o/fs)
    return best
t=np.arange(n)/SR;b=t/BV
def real(f,ini,bpm,flt):   # gravação de verdade: andamento do vídeo e entrada na batida
    x=le(f);fl,fs=fluxo(x[int(ini*SR):int((ini+50)*SR)]);_,g,_=bate(fl,fs,bpm,2.5);e=(60/BV)/g;x=le(f,e,flt);i0=int(ini/e*SR);fl,fs=fluxo(x[i0:i0+n]);s,g2,o=bate(fl,fs,60/BV,.25);i0+=max(0,int((o+.004)*SR));y=x[i0:i0+n];y=np.pad(y,((0,n-len(y)),(0,0)));print(f'  {g:.1f}->{g2:.2f} força {s:.2f} início {i0/SR*e:.1f}s sobra {len(x)/SR-(i0+n)/SR:.1f}')
    # nível por igual ao longo do tempo
    r=np.sqrt(conv((y**2).mean(1),np.ones(2*SR)/(2*SR)).clip(1e-9));return y/np.maximum(r,.25*np.median(r))[:,None]*.2
rng=np.random.default_rng(5)
def inst(k,copias,pan,jit,ganho,extra=''):   # um naipe: várias cópias do mesmo instrumento, com pequenas diferenças de tempo e afinação
    f=glob.glob(f'../musica/bt/plotzki*{k}*.wav')[0];o=np.zeros((n,2));e0=60/BV/110
    for c in range(copias):
        p=1+(c-(copias-1)/2)*.022;x=le(f,e0/p,f'asetrate={int(44100*p)},aresample=44100'+(','+extra if extra else '')).mean(1)
        L=int(round(len(x)/SR/(4*BV)))*4*BV;l=int(L*SR);x=np.pad(x,(0,max(0,l+50-len(x))))
        for j in range(int(np.ceil(TOT/L))+1):
            i=int(j*L*SR)+int(rng.uniform(0,jit)*SR)
            if i<n: s=x[:min(l,n-i)];q=pan+(c-(copias-1)/2)*.35;o[i:i+len(s),0]+=s*np.cos((q+1)*np.pi/4);o[i:i+len(s),1]+=s*np.sin((q+1)*np.pi/4)
    return o*ganho*.1/np.sqrt((o**2).mean())
rampa=lambda b0,b1:np.clip((b-b0)/(b1-b0),0,1)[:,None]
def ir(seg,dec,seed=3):
    L=int(seg*SR);r=np.random.default_rng(seed).standard_normal((L,2))*np.exp(-np.arange(L)/SR*dec)[:,None];F=np.fft.rfft(r,axis=0);w=np.fft.rfftfreq(L,1/SR);r=np.fft.irfft(F*((w>150)/(1+(w/4500)**2))[:,None],L,axis=0);return r/np.sqrt((r**2).sum(0))
def rev(s,r):
    N=len(s)+len(r);M=1<<int(np.ceil(np.log2(N)));return np.fft.irfft(np.fft.rfft(s,M,axis=0)*np.fft.rfft(r,M,axis=0),M,axis=0)[:len(s)]
def montada():
    m=inst('Surdo_4',3,0,.006,1.5,'bass=g=7:f=75:w=.7')+inst('Caixeta',4,-.45,.010,.75)+inst('Tamb_4',5,.5,.012,.7)+inst('Pandeiro_2Bar_C2',2,-.2,.008,.55)+inst('Shake_1Bar',3,.25,.008,.5)
    m+=inst('Repinique_Loop',2,.15,.008,.75)*(.55+.45*rampa(18.5,19));m+=inst('Repinique_4Bar',2,-.3,.008,.6)*rampa(18.5,19)
    return m+rev(m,ir(1.1,6))*.28
def eletro():
    f='../musica/op/broke-for-free_night-owl';ini=51;x=le(f);fl,fs=fluxo(x[ini*SR:(ini+50)*SR]);_,g,_=bate(fl,fs,129,1.5);e=60/BV/g;x=le(f,e);i0=int(ini/e*SR);fl,fs=fluxo(x[i0:i0+n]);s,_,o=bate(fl,fs,60/BV,.25);i0+=int((o+.004)*SR);y=x[i0:i0+n];return y*.2/np.sqrt((y**2).mean())
R={'1':('1-ensaio-de-bateria',lambda:real('../musica/bateria.wav',22,139.7,'highpass=f=45,bass=g=4:f=80')),
'2':('2-batucada-de-rua',lambda:real(glob.glob('../musica/bt/kevp*.wav')[0],58,139.5,'highpass=f=45,bass=g=4:f=80')),
'3':('3-parada-de-carnaval',lambda:real(glob.glob('../musica/bt/reinsamba-74720*.wav')[0],13,150,'highpass=f=45,bass=g=4:f=80')),
'4':('4-bateria-de-estudio',montada),
'5':('5-bateria-com-eletronico',lambda:montada()*.9+eletro()*(.35+.65*rampa(16,19))*.75)}
nome,fn=R[sys.argv[1]];m=fn();m=m*.2/np.sqrt((m**2).mean())
g=np.where(b<FIM,1.,0.);g*=1-.9*((b>65.5)&(b<66));g=conv(g,np.ones(500)/500);m0=m*g[:,None]*np.clip(t/.015,0,1)[:,None]
k=int(FIM*BV*SR);q=min(int(.3*SR),n-k);z=np.zeros((n,2));z[k:k+q]=m[k:k+q]*np.linspace(1,0,q)[:,None]**.6*1.25;m=m0+z+rev(z,ir(2.4,2.8))*.5
m*=(np.clip((TOT-t)/.7,0,1))[:,None];m=np.tanh(m*1.1)
env=conv((abs(voz)>.012)*1.,np.ones(int(.35*SR))/int(.35*SR))>.02;H=np.hanning(int(.4*SR));env=conv(env*1.,H/H.sum())
mus=m*(1-.55*env)[:,None];db=lambda a:20*np.log10(np.sqrt((a[env>.9]**2).mean()));mus*=10**((db(voz*1.5)-11-db(mus))/20)
out=mus+voz[:,None]*1.5;out=np.tanh(out*.9);out*=.92/abs(out).max();sf.write(nome+'.wav',out,SR);sf.write(nome+'-so.wav',m*.8/abs(m).max(),SR)
subprocess.run(f'ffmpeg -y -v error -i base.mp4 -i {nome}.wav -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -movflags +faststart -shortest bateria-{nome}.mp4',shell=True,check=True)
rr=[round(20*np.log10(np.sqrt((m[int(i*SR):int((i+1)*SR)]**2).mean())+1e-6)) for i in range(0,57)];print(nome,'música por segundo (dB):',rr)
