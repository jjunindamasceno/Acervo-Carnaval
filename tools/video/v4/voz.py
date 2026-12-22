import numpy as np,soundfile as sf
SR=44100;B=60/139.7;TOT=134*B;n=int(TOT*SR)
import subprocess
FALAS=[('gancho',.5),('numeros',3.2),('ler',11.05),('ouvir',16.4),('notas',19.2),('escola',22.05),('jogar',25.85),('jurado',30.65),('contagem',34.0),('noticias',36.95),('academia',40.2),('gratis',45.35),('fim',49.7)]
voz=np.zeros(n+SR); fim_ant=0
for nome,ini in FALAS:
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'../diego/{nome}.wav','-af','highpass=f=75,atempo=1.05,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    v=np.frombuffer(raw,np.float32).astype(float); q=np.where(abs(v)>.02)[0]; v=v[max(0,q[0]-400):q[-1]+2500]; v[-2000:]*=np.linspace(1,0,2000)
    v*=.13/np.sqrt((v[abs(v)>.02]**2).mean()); i=int(ini*SR); assert ini>=fim_ant-.001,(nome,ini,fim_ant); voz[i:i+len(v)]+=v; fim_ant=ini+len(v)/SR; print(nome,ini,round(fim_ant,2))
voz=voz[:n]
