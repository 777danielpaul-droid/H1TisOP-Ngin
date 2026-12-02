p='/Users/danielpaul/Desktop/hitisop/src/core/effects.js'
s=open(p,encoding='utf-8').read()
a="ps.mega(x,y,color,1.7*k,2.2,1.3);"
assert s.count(a)==1
b=a+"ps.burst(x,y,{count:Math.round(90*k),speed:28,life:55,size:3.2,color,gravity:.08,streak:2.2});ps.burst(x,y,{count:Math.round(70*k),speed:34,life:45,size:2.4,color:'#ffffff',gravity:.04,streak:2.6});ps.burst(x,y,{count:Math.round(40*k),speed:18,life:80,size:4,color:'#cfeaff',gravity:.02,streak:1.4});   // Partikelregen über den ganzen Bildschirm\n  "
s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s);print('ok')
