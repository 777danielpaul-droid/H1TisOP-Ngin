p='/Users/danielpaul/Desktop/hitisop/src/core/effects.js'
s=open(p,encoding='utf-8').read()
a="ps.mega(x,y,color,1.7*k,2.2,1.3);"
b="ps.mega(x,y,'#ffffff',.9*k,1.3,1.1)"
assert s.count(a)==1 and s.count(b)==1
s=s.replace(a,"ps.mega(x,y,color,4.6*k,3,2);").replace(b,"ps.mega(x,y,'#ffffff',2.6*k,2,1.6)")
open(p,'w',encoding='utf-8').write(s);print('ok')
