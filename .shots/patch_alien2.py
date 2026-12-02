R='/Users/danielpaul/Desktop/hitisop/src/'
def edit(path,old,new):
    s=open(R+path,encoding='utf-8').read()
    assert s.count(old)==1,(path,old[:70],s.count(old))
    open(R+path,'w',encoding='utf-8').write(s.replace(old,new))
edit('render/rig.js',"g.save();g.globalCompositeOperation='lighter';\n // 1) roter, flammenartiger Nebel","g.save();   // normales Mischen (nicht 'lighter'), damit das Feuer ROT bleibt statt zu überstrahlen\n // 1) roter, flammenartiger Nebel")
edit('render/rig.js',"blob(mx,my,(12+spit*26)*(.85+.15*Math.sin(t*.9)),Math.min(1,I*.9));","g.globalCompositeOperation='lighter';blob(mx,my,(10+spit*20)*(.85+.15*Math.sin(t*.9)),Math.min(1,I*.8));g.globalCompositeOperation='source-over';   // heißer Kern am Maul")
edit('render/rig.js',"g.globalAlpha=.5*spit;g.fillStyle=cg;","g.globalAlpha=.4*spit;g.fillStyle=cg;")
edit('core/movesets.js',"fxPal:['#ffd9a0','#ff4a2a','#c0122acc','#40000000'],label:'Blutrausch'","fxPal:['#ffb070','#ff2a1a','#c0122acc','#40000000'],label:'Blutrausch'")
print('ok')
