import numpy as np, soundfile as sf, json
SR=44100; x,sr=sf.read('../musica/m.wav',always_2d=True); assert sr==SR
B=60/139.7; NB=134; VEL=[0,12,18,24,30,36,42,48,54,60,64,68,74,78,88]; NOV=[0,19,30,38,44,51,60,66,71,78,86,93,105,115,134]; FIM=128; TOT=NB*B
def fft(x,f):
    F=np.fft.rfft(x,axis=0); w=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F*f(w)[:,None],len(x),axis=0)
low=fft(x[:SR*100],lambda w:(w<160)*1.).mean(1); h=256; e=np.sqrt(np.add.reduceat(low**2,np.arange(0,len(low)-h,h))/h); a=np.maximum(0,np.diff(e)); a-=a.mean(); fs=SR/h
best=(-9,)
for bpm in np.arange(138.5,141,.02):   # batida exata no trecho 16-60 s
    P=60/bpm*fs
    for f in np.arange(0,P,1.):
        i=np.round(16*fs+f+np.arange(0,44*fs,P)).astype(int); s=a[i].mean()
        if s>best[0]: best=(s,bpm,f/fs+16)
_,bpm,t0=best; B=60/bpm; TOT=NB*B
bt=t0+np.arange(0,100)*B; pw=[np.mean([ (low[int(t*SR):int((t+.18)*SR)]**2).mean() for t in bt[k::2]]) for k in(0,1)]
t0+=B*int(pw[1]>pw[0]); print('bpm',round(bpm,2),'t0',round(t0,3),'par/ímpar',[round(float(v)*1e4,2) for v in pw])
n=int(TOT*SR); m=x[int(t0*SR):int(t0*SR)+n].copy(); m*=.2/np.sqrt((m**2).mean())
esc=fft(m,lambda w:1/(1+(w/260)**4)); med=fft(m,lambda w:1/(1+(w/1400)**4)); t=np.arange(n)/SR; bn=t/B; b=np.interp(bn,NOV,VEL)
def r(u,v): z=np.clip((b-u)/(v-u),0,1); return z*z*(3-2*z)
g0=(1-r(6,11.7)); g1=r(6,11.7)*(1-(b>=12)); g2=(b>=12)*1.
suav=lambda g:np.convolve(g,np.ones(700)/700,'same')
mix=esc*(suav(g0)*1.5*(.25+.75*r(0,4)))[:,None]+med*(suav(g1)*.8)[:,None]+m*(suav(g2))[:,None]
# breque: um tempo de respiro antes da virada para o escuro e antes do fim
vol=np.ones(n)
for q in(47.5,): vol*=1-.85*((bn>65.5)&(bn<66))
vol*=1-(bn>=FIM)*1.
mix*=suav(vol)[:,None]
rng=np.random.default_rng(3); L=int(2.6*SR); ir=rng.standard_normal((L,2))*np.exp(-np.arange(L)/SR*2.6)[:,None]; ir=fft(ir,lambda w:(w>120)/(1+(w/5200)**2)); ir/=np.sqrt((ir**2).sum(0))
def rev(s): N=len(s)+L; return np.fft.irfft(np.fft.rfft(s,N,axis=0)*np.fft.rfft(ir,N,axis=0),N,axis=0)
# última batida, com cauda
k=int(FIM*B*SR); gol=m[k:k+int(.34*SR)].copy(); gol*=np.linspace(1,0,len(gol))[:,None]**.6; z=np.zeros((n,2)); z[k:k+len(gol)]+=gol*1.15; c=rev(gol*.55)[:n-k]; z[k:k+len(c)]+=c
z[-int(.8*SR):]*=np.linspace(1,0,int(.8*SR))[:,None]
mix=np.tanh((mix+z)*1.05); mix*=.9/abs(mix).max()
# ---- narração: voz da vidIQ usada no primeiro comercial; 5% mais rápida, sem mudar o tom
import subprocess
FALAS=[('gancho',.5),('numeros',3.2),('ler',11.05),('ouvir',16.4),('notas',19.2),('escola',22.05),('jogar',25.85),('jurado',30.65),('contagem',34.0),('noticias',36.95),('academia',40.2),('gratis',45.35),('fim',49.7)]
voz=np.zeros(n+SR); fim_ant=0
for nome,ini in FALAS:
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'../diego/{nome}.wav','-af','highpass=f=75,atempo=1.05,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    v=np.frombuffer(raw,np.float32).astype(float); q=np.where(abs(v)>.02)[0]; v=v[max(0,q[0]-400):q[-1]+2500]; v[-2000:]*=np.linspace(1,0,2000)
    v*=.13/np.sqrt((v[abs(v)>.02]**2).mean()); i=int(ini*SR); assert ini>=fim_ant-.001,(nome,ini,fim_ant); voz[i:i+len(v)]+=v; fim_ant=ini+len(v)/SR; print(nome,ini,round(fim_ant,2))
voz=voz[:n]
# a música abaixa enquanto a voz fala e volta nas pausas
env=np.convolve((abs(voz)>.012)*1.,np.ones(int(.35*SR))/int(.35*SR),'same')>.02
env=np.convolve(env*1.,np.hanning(int(.4*SR))/np.hanning(int(.4*SR)).sum(),'same')
mus=mix*(1-.62*env)[:,None]*.62
out=mus+voz[:,None]*1.5; out=np.tanh(out*.9); out*=.92/abs(out).max()
print('voz/música dB',round(20*np.log10(np.sqrt((voz[env>.9]**2).mean())*1.5/np.sqrt((mus[env>.9]**2).mean())),1))
sf.write('trilha4.wav',out,SR); json.dump({'B':B,'total':TOT},open('tempos4.json','w')); print('total',round(TOT,2))
