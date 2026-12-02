R='/Users/danielpaul/Desktop/hitisop/src/'
def edit(path,old,new):
    s=open(R+path,encoding='utf-8').read()
    assert s.count(old)==1,(path,old[:50],s.count(old))
    open(R+path,'w',encoding='utf-8').write(s.replace(old,new))
edit('core/effects.js',"ps.spark(x,y,'#ffffff',Math.round(24*k),14)}   // große Energie-Explosion","ps.spark(x,y,'#ffffff',Math.round(24*k),14);ps.mega(x,y,color,1.7*k,2.2,1.3);ps.mega(x,y,'#ffffff',.9*k,1.3,1.1)}   // große Energie-Explosion")
edit('core/combat.js',"if(mv.explode){game.fx.explode(sx,sy,col,1);game.camera.kick(.07);","if(mv.explode){game.fx.explode(sx,sy,col,1);game.flash=Math.max(game.flash,7);game.flashColor='#cfeaff';game.shake=Math.max(game.shake,16);game.camera.kick(.07);")
print('ok')
