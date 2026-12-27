# Vehículos bien colombianos, hechos por código: chiva rumbera, Renault 4, jeep Willys (yipao) y bicitaxi.
# No salen de mallas bajadas. Las medidas del Renault 4 y del Willys son las de fábrica, redondeadas; las de la chiva y el
# bicitaxi, a ojo: cada taller hace los suyos. Sin escudos ni nombres de empresas.
# Uso: uv run -q --with numpy,scipy,shapely python -I source/autos/criollos.py [clave ...]
# Escribe lo mismo que convertir.py (dist/autos/<clave>.bin, lejos/ y meta/); después va juntar.py (ver README.md).
# Las capas de polígonos, las letras de trazo y las mallas son las de ambulancia.py.
import importlib.util,json,math,os,sys
import numpy as np
from shapely.geometry import Polygon,Point,LineString,box
from shapely.ops import unary_union
aqui=os.path.dirname(os.path.abspath(__file__));salida=os.path.join(aqui,'..','..','dist','autos')
e=importlib.util.spec_from_file_location('ambulancia',os.path.join(aqui,'ambulancia.py'));A=importlib.util.module_from_spec(e);e.loader.exec_module(A)
PI,rect,pol,linea,texto=math.pi,A.rect,A.pol,A.linea,A.texto
sen,cos=math.sin,math.cos
BLANCO,NEGRO,GOMA,JUNTA=(255,)*3,(20,21,23),(26,26,28),(70,72,75)
VIDRIO,CLARO,CROMO,HIERRO=(16,22,27),(39,57,70),(196,200,203),(44,46,49)
LUZ,FRENO,AMBAR=(236,241,244),(178,22,28),(232,144,42)
# Las letras que le faltan al alfabeto de la ambulancia.
A.LETRAS.update({' ':(.16,[[(0,-.3),(0,-.29)]]),'E':(.54,[[(.54,1),(0,1),(0,0),(.54,0)],[(0,.52),(.44,.52)]]),'R':(.62,[[(0,0),(0,1),(.34,1),*A.arco(.34,.76,.26,.24,90,-90,5),(0,.52)],[(.30,.52),(.64,0)]]),
 'S':(.58,[[*A.arco(.30,.76,.27,.24,30,270,7),*A.arco(.29,.26,.29,.26,90,-150,7)]]),'D':(.64,[[(0,0),(0,1),(.28,1),*A.arco(.28,.5,.36,.5,90,-90,7),(0,0)]]),
 'P':(.60,[[(0,0),(0,1),(.34,1),*A.arco(.34,.74,.26,.26,90,-90,5),(0,.48)]])})
class Nivel(A.Nivel):
    def tubos(s,parte,c,r,lados,*tramos):
        for t in tramos:s.tubo(parte,c,t,r,lados)
    def disco(s,parte,c,centro,r,hacia,n=12,u=0.):
        """Círculo a ras, mirando hacia el eje x o z."""
        x,y,z=centro;p=[(x+(0 if hacia[0] else r*cos(2*PI*k/n)),y+r*sen(2*PI*k/n),z+(r*cos(2*PI*k/n) if hacia[0] else 0)) for k in range(n)];s.cara(parte,p,c,hacia,u)
    def rueda_de(s,x,z,lado,R,perfil,c,lados,parte='rin'):
        A.R=R;s.giro(parte,z,lado,[(x+d,r) for d,r in perfil],c,lados)
    def bulto(s,c,centro,medidas,n=8,m=4,parte='moldura',chato=.6):
        """Costal, racimo o canasto: superelipsoide apoyado en su base."""
        x,y,z=centro;w,h,l=(k/2 for k in medidas);f=lambda v:math.copysign(abs(v)**chato,v)
        P=lambda i,j:(x+w*f(cos(2*PI*i/n))*f(cos((j/m-.5)*PI)),y+h+h*f(sen((j/m-.5)*PI)),z+l*f(sen(2*PI*i/n))*f(cos((j/m-.5)*PI)))
        N=lambda i,j:(cos(2*PI*i/n)*cos((j/m-.5)*PI)/w,sen((j/m-.5)*PI)/h,sen(2*PI*i/n)*cos((j/m-.5)*PI)/l)
        for i in range(n):
            for j in range(m):
                q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)];p=[P(*k) for k in q];o=[N(*k) for k in q];s.tri(parte,p[:3],o[:3],c);s.tri(parte,[p[0],p[2],p[3]],[o[0],o[2],o[3]],c)
    def empacar(s):
        b=bytearray();tabla={};total=0
        for parte in('rin','chapa','luna','moldura','faro','persona'):
            if parte not in s.piezas:continue
            u,inv=np.unique(np.concatenate(s.piezas[parte]),return_inverse=True);inv=inv.reshape(-1);assert len(u)<65536
            tabla[parte]=[len(b),len(u),len(inv)];total+=len(inv)//3;b+=u.tobytes()+inv.astype('<u2').tobytes()
            while len(b)%4:b.append(0)
        return b,tabla,total
class Casco:
    """Carrocería a partir de su silueta de lado: una línea abierta de (z, y), del pie de la trompa al pie de la cola.
    w(z, y) da el medio ancho. El borde entre el costado y el lomo se redondea con radio r."""
    def __init__(s,silueta,w,r=.05,corona=.015,gradas=3):
        q=np.array(silueta,float);s.q,s.w,s.r,s.corona,s.gradas=q,w,r,corona,gradas
        d=np.diff(q,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);n=np.stack([-d[:,1],d[:,0]],1)   # hacia afuera
        a=np.vstack([n[:1],n]);b=np.vstack([n,n[-1:]]);m=a+b;m/=np.linalg.norm(m,axis=1,keepdims=True)
        s.n=m;s.inglete=1/np.maximum((m*b).sum(1),.5);s.s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))])
        s.linea=LineString(q);s.dentro=q-m*(r*s.inglete)[:,None];s.costado=Polygon(s.dentro).buffer(0);s.todo=box(0,-1,s.s[-1],1)
    def en(s,z,y):return s.linea.project(Point(z,y))
    def franja(s,a,b,x0,x1):
        """Rectángulo del lomo entre dos puntos (z, y) de la silueta y dos x en metros."""
        k=float(s.w(*np.array([(a[0]+b[0])/2,(a[1]+b[1])/2])))-s.r;return rect(s.en(*a),s.en(*b),x0/k,x1/k)
    def lado(s,l):
        def f(z,y):
            h=.004;x=s.w(z,y);n=np.stack([np.ones_like(z),-(s.w(z,y+h)-s.w(z,y-h))/(2*h),-(s.w(z+h,y)-s.w(z-h,y))/(2*h)],-1);n[...,0]*=l;return np.stack([l*x,y,z],-1),n
        return f
    def lomo(s,a,u):
        z,y,nz,ny=(np.interp(a,s.s,k) for k in(s.q[:,0],s.q[:,1],s.n[:,0],s.n[:,1]));k=s.w(z,y)-s.r;c=s.corona*(1-u*u)
        return np.stack([u*k,y+ny*c,z+nz*c],-1),np.stack([2*s.corona*u/k,ny,nz],-1)
    def armar(s,m,capasLado,capasLomo,cortesZ=(),cortesY=(),cortesU=(-.6,0,.6),canto=None):
        for l in(-1,1):
            m.capas(s.costado,capasLado(l) if callable(capasLado) else capasLado,s.lado(l),cortesZ,cortesY)
            for i in range(len(s.q)-1):
                parte,color=(canto and canto((s.q[i]+s.q[i+1])/2)) or ('chapa',BLANCO)
                for k in range(s.gradas):
                    t=[PI/2*(k+j)/s.gradas for j in(0,1)]
                    def p(j,o):
                        c=s.q[j]-s.n[j]*s.inglete[j]*s.r*(1-sen(o));x=float(s.w(*c))-s.r*(1-cos(o));return (l*x,c[1],c[0]),(l*cos(o),sen(o)*s.n[j][1],sen(o)*s.n[j][0])
                    v=[p(i,t[0]),p(i+1,t[0]),p(i+1,t[1]),p(i,t[1])];P,N=zip(*v);m.tri(parte,P[:3],N[:3],color);m.tri(parte,[P[0],P[2],P[3]],[N[0],N[2],N[3]],color)
        m.capas(s.todo,capasLomo,s.lomo,list(s.s[1:-1]),cortesU)
def interpolar(*q):
    x,y=zip(*q);return lambda v:np.interp(v,x,y)
def llanta(m,x,z,l,R,ancho,rin,cerca,estilo='acero',color=(196,199,202),lados=22,parte='rin'):
    """Llanta con su rin. x es la cara de afuera."""
    if not cerca:
        o=lambda d,r,k,n:(l*(x+d),R+r*sen(2*PI*k/n),z+r*cos(2*PI*k/n))
        m.cara('moldura',[o(0,R,k+.5,8) for k in range(8)],GOMA,(l,0,0));m.cara('moldura',[o(.008,rin,k,6) for k in range(6)],color,(l,0,0))
        for k in range(8):a=(k+1)*PI/4;m.cara('moldura',[o(0,R,k+.5,8),o(0,R,k+1.5,8),o(-ancho,R,k+1.5,8),o(-ancho,R,k+.5,8)],GOMA,(0,sen(a),cos(a)))
        return
    g=lambda p,c,k=lados:m.rueda_de(x,z,l,R,p,c,k,parte);h=(R-rin)
    g([(-ancho,rin),(-ancho+.004,R-.35*h),(-ancho+.02,R),(-.02,R),(-.004,R-.35*h),(0,rin+.3*h),(-.008,rin)],GOMA)
    for d in(.30,.5,.70):g([(-ancho*d-.004,R+.0012),(-ancho*d+.004,R+.0012)],(12,12,13))
    oscuro=tuple(int(k*.62) for k in color)
    if estilo=='rayos':
        # Rueda de bicicleta reforzada: aro, radios cruzados y maza.
        g([(-ancho-.002,rin),(-.002,rin),(-.008,rin-.022),(-ancho+.004,rin-.022),(-ancho-.002,rin)],color)
        g([(-ancho-.02,.028),(.02,.028),(.022,0)],oscuro,10);g([(-ancho-.02,.028),(-ancho-.022,0)],oscuro,10)
        for i in range(18):
            t=2*PI*i/18;q=t+(.5 if i%2 else -.5);d=-ancho-.012 if i%4<2 else .012
            m.tubo(parte,(150,154,157),[(l*(x+d),R+.026*sen(q),z+.026*cos(q)),(l*(x-ancho/2),R+(rin-.02)*sen(t),z+(rin-.02)*cos(t))],.0022,3)
        return
    g([(-.008,rin),(-.022,rin-.012)],color);g([(-.022,rin-.012),(-.055,rin*.84)],oscuro);g([(-.055,rin*.84),(-.035,rin*.5)],color)
    g([(-.035,rin*.5),(-.006,rin*.40),(.004,rin*.2),(.004,0)],CROMO if estilo=='copa' else oscuro,14)
    for i in range(8 if estilo=='camion' else 5 if estilo=='ventanas' else 10):
        n=8 if estilo=='camion' else 5 if estilo=='ventanas' else 10
        t=2*PI*i/n;r=rin*.70;cy,cz=R+r*sen(t),z+r*cos(t);a=rin*(.13 if estilo!='acero' and estilo!='copa' else .07)
        m.cara(parte,[(l*(x-.043),cy+a*sen(k*PI/3),cz+a*cos(k*PI/3)) for k in range(6)],(24,25,27),(l,0,0))
def paso(m,l,z,R,r,x0,x1,c=(17,17,18),a0=-.05):
    """Bóveda del paso de rueda."""
    for k in range(8):
        a,b=[a0+(PI-2*a0)*(k+i)/8 for i in(0,1)];q=lambda t,x:(l*x,R+r*sen(t),z+r*cos(t));m.cara('moldura',[q(a,x1),q(b,x1),q(b,x0),q(a,x0)],c,(0,-sen((a+b)/2),-cos((a+b)/2)))
    m.cara('moldura',[(l*x0,R-.05,z-r),(l*x0,R-.05,z+r),(l*x0,R+r,z+r),(l*x0,R+r,z-r)],(12,12,13),(l,0,0))
def timon(m,x,y,z,r=.182,tumbado=.378,color=(24,25,27),columna=(.30,-.25)):
    """Aro donde quedan las manos del conductor del juego (habitaculo, en dist/cars.js)."""
    aro=lambda R,k,h=0:(x+R*cos(k*PI/8),y+R*sen(k*PI/8)+h*tumbado,z-R*sen(k*PI/8)*tumbado+h)
    m.tubo('moldura',color,[aro(r,k) for k in range(17)],.012,5)
    for k in(0,8,12):m.tubo('moldura',color,[aro(.02,k),aro(r,k)],.009,4)
    m.tubo('moldura',(38,40,43),[(x,y,z),(x,y+columna[1],z-columna[0])],.022,6)
def silla(m,x,y,z,w,c,alto=.5,fondo=.46):
    m.caja('moldura',c,x,y,z,w,.14,fondo,'b');q=[(x-w/2,y+.12,z+fondo/2-.02),(x+w/2,y+.12,z+fondo/2-.02),(x+w/2,y+alto,z+fondo/2+.10),(x-w/2,y+alto,z+fondo/2+.10)]
    d=np.array([0,.01,.10]);p=[np.array(k) for k in q]
    m.cara('moldura',p,c,(0,0,-1));m.cara('moldura',[k+d for k in p],c,(0,0,1));m.cara('moldura',[p[2],p[3],p[3]+d,p[2]+d],c,(0,1,0))
    for a,b,l in((0,3,-1),(1,2,1)):m.cara('moldura',[p[a],p[b],p[b]+d,p[a]+d],c,(l,0,0))
def piernas(m,cadera,rodilla,pie,tela,zapato=(30,28,27)):
    """El conductor del juego no tiene piernas: detrás de una puerta no se ven. En un vehículo abierto, sí."""
    x,y,z=cadera
    for l in(-1,1):
        a,b,c=[np.array([x+l*k[0],k[1],k[2]]) for k in((.085,y,z),rodilla,pie)]
        m.tubo('persona',tela,[a,(a+b)/2,b],.078,8);m.bulto(tela,b-[0,.075,0],(.15,.15,.15),7,4,'persona',.9);m.tubo('persona',tela,[b,(b+c)/2,c+[0,.05,0]],.056,8)
        m.bulto(zapato,c+[0,-.03,-.06],(.10,.10,.27),7,4,'persona')
COSTAL,FIQUE,PLATANO,MADERA=(176,146,98),(150,118,72),(96,138,44),(126,82,46)
def costales(m,lista,n=8):
    for i,(x,y,z,w,h,l) in enumerate(lista):m.bulto(COSTAL if i%3 else FIQUE,(x,y,z),(w,h,l),n,4,chato=.55)
def racimo(m,x,y,z,alto=.55,n=6):
    """Racimo de plátano colgado."""
    m.tubo('moldura',(92,108,52),[(x,y,z),(x,y-alto,z)],.018,5)
    for j in range(4):
        for i in range(n):
            t=2*PI*(i+j*.5)/n;h=y-.10-j*alto*.21;r=.11-.012*j;d=np.array([cos(t),0,sen(t)]);o=np.array([x,h,z])
            m.tubo('moldura',PLATANO if (i+j)%4 else (128,160,52),[o+d*.02,o+d*r+[0,.02,0],o+d*(r+.015)+[0,.12,0]],.021,4)

# ---- Renault 4 -----------------------------------------------------------------------------------------
def renault4(cerca):
    m=Nivel();R,ZD,ZT,VIA=.292,-1.20,1.22,.64
    alto=interpolar((.25,.715),(.45,.742),(.85,.742),(.98,.725),(1.42,.625),(1.56,.60));planta=interpolar((-1.80,.055),(-1.45,.016),(-1.1,0),(1.3,0),(1.75,.02))
    w=lambda z,y:alto(y)-planta(z)
    s=[(-1.70,.30),(-1.745,.42),(-1.745,.80),(-1.70,.885),(-1.58,.925),(-1.15,.975),(-.78,1.005),(-.72,1.02),(-.42,1.44),(-.31,1.497),(.10,1.525),(.60,1.535),(1.10,1.515),(1.32,1.475),(1.40,1.42),(1.60,.97),(1.655,.80),(1.665,.45),(1.62,.30)]
    if not cerca:s=[s[i] for i in(0,2,3,5,7,8,9,11,13,14,15,17,18)]
    c=Casco(s,w,.045,.012,3 if cerca else 1)
    arcos=[Point(z,R).buffer(.355,quad_segs=8 if cerca else 3).intersection(box(-9,0,9,2)) for z in(ZD,ZT)]
    # Tres vidrios por lado, con las esquinas redondas.
    v0,v1=.985,1.40;vidrios=[pol((-.63,v0),(-.03,v0),(-.03,v1),(-.37,v1)),rect(.05,.66,v0,v1),pol((.76,v0),(1.44,v0),(1.27,v1),(.76,v1))]
    lado=[('chapa',BLANCO,c.costado,0),*[('luna' if not cerca else 'moldura',(70,82,92) if not cerca else NEGRO,g if not cerca else g.buffer(.012),0) for g in vidrios]]
    if cerca:
        lado+=[('luna',VIDRIO if i else CLARO,g.buffer(-.02).buffer(.014,quad_segs=2),0) for i,g in enumerate(vidrios)]
        lado+=[('moldura',NEGRO,rect(-.38,-.365,v0,v1).intersection(vidrios[0]),0),('moldura',NEGRO,rect(.35,.365,v0,v1),0)]
        for q in([(-.70,.94),(-.70,.52),(-.62,.36),(.01,.36),(.01,1.43)],[(.01,.36),(.70,.36),(.70,.66),(.70,1.43)],[(-.70,.955),(1.50,.955)]):lado.append(('moldura',JUNTA,linea(.007,*q),0))
        # Nervios de las puertas y moldura baja.
        for y in(.47,.52,.57):lado+=[('moldura',(150,152,154),rect(-.56,-.08,y,y+.005),0),('moldura',(150,152,154),rect(.09,.62,y,y+.005),0)]
        lado+=[('moldura',(30,31,33),rect(-.85,.86,.30,.335),0)]
    for g in arcos:lado.append(('moldura',NEGRO,g,0) if not cerca else (None,None,g,0))
    # Trompa: marco de aluminio con los faros adentro. Parabrisas, luneta y placas van sobre el lomo.
    F=c.franja;marco=F((-1.745,.56),(-1.735,.815),-.60,.60);par=F((-.70,1.05),(-.443,1.41),-.60,.60);lun=F((1.42,1.375),(1.575,1.025),-.53,.53)
    lomo=[('chapa',BLANCO,c.todo,0),('moldura',CROMO if cerca else (120,124,127),marco,0),('luna',CLARO if cerca else (84,98,110),par,0),('luna',VIDRIO if cerca else (70,82,92),lun,0)]
    if cerca:
        lomo+=[('moldura',(34,36,39),marco.buffer(-.014),0)];b=marco.bounds
        for i in range(7):y=b[0]+.03+i*(b[2]-b[0]-.06)/6;lomo.append(('moldura',(150,154,157),rect(y-.004,y+.004,b[1]*.97,b[3]*.97),0))
        for g in(par,lun):lomo.insert(1,('moldura',NEGRO,g.buffer(.014),0))
        # Capó con su nervio, portón y rejilla de aire.
        k=c.en(-1.60,.92),c.en(-.80,1.003)
        for u in(-.93,.93):lomo.append(('moldura',JUNTA,rect(*k,u-.004,u+.004),0))
        lomo+=[('moldura',JUNTA,rect(k[1],k[1]+.008,-.93,.93),0),('moldura',(30,31,33),rect(k[1]+.03,k[1]+.075,-.35,.35),0),('moldura',JUNTA,rect(c.en(1.385,1.43),c.en(1.385,1.43)+.008,-.95,.95),0),('moldura',JUNTA,rect(c.en(1.66,.50),c.en(1.66,.50)+.008,-.80,.80),0)]
        for u in(-.80,.80):lomo.append(('moldura',JUNTA,rect(c.en(1.385,1.43),c.en(1.66,.50),u-.004,u+.004),0))
    c.armar(m,lado,lomo,(-1.45,-1.1,1.3) if cerca else (-1.1,1.3),(.45,.85,.98,1.42) if cerca else (.92,),(-.6,0,.6) if cerca else (0,))
    luz='faro' if cerca else 'moldura'
    for l in(-1,1):
        x,y,z=l*.455,.69,-1.775
        if cerca:
            for r,q,col,parte,u in((.105,.0,CROMO,'moldura',0),(.092,-.006,LUZ,'faro',0)):m.disco(parte,col,(x,y,z+q),r,(0,0,-1),16,u)
            m.tubo('moldura',CROMO,[(x,y,z),(x,y,z+.05)],.105,16)
            m.caja('faro',AMBAR,l*.50,.475,-1.755,.14,.055,.02,'a',2)
            m.caja('faro',FRENO,l*.60,.70,1.665,.085,.10,.03,'f',1);m.caja('faro',AMBAR,l*.60,.80,1.655,.085,.06,.03,'f',2);m.caja('faro',(238,240,242),l*.60,.64,1.665,.085,.055,.03,'f',3)
            m.tubo('moldura',CROMO,[(l*.68,1.04,-.52),(l*.80,1.09,-.55)],.008,5);m.caja('moldura',(40,42,45),l*.84,1.05,-.555,.13,.09,.03);m.cara('luna',[(l*.84-.055,1.06,-.538),(l*.84+.055,1.06,-.538),(l*.84+.055,1.13,-.538),(l*.84-.055,1.13,-.538)],(99,119,134),(0,0,1),3.5)
            for z1 in(-.10,.58):m.caja('moldura',CROMO,l*.745,.885,z1,.022,.022,.11,'')
            m.tubo('moldura',NEGRO,[(l*.10-.02,1.055,-.69),(l*.10+.33,1.12,-.625)],.006,4)
            for z1,r in((ZD,.355),(ZT,.355)):paso(m,l,z1,R,r,.42,.735)
        else:m.cara(luz,[(x-.10,y-.09,z),(x+.10,y-.09,z),(x+.10,y+.09,z),(x-.10,y+.09,z)],LUZ,(0,0,-1));m.cara(luz,[(l*.56,.64,1.69),(l*.65,.64,1.69),(l*.65,.86,1.675),(l*.56,.86,1.675)],FRENO,(0,0,1))
        for z1 in(ZD,ZT):llanta(m,.712,z1,l,R,.145,.185,cerca,'ventanas',(178,181,183))
    # Defensas tubulares, bajos y parrilla de techo con el trasteo de todo colombiano: una maleta y un colchón enrollado.
    k=8 if cerca else 4
    for z,d in((-1.80,.07),(1.72,-.07)):m.tubo('moldura',CROMO,[(-.70,.42,z+d),(-.62,.42,z),(.62,.42,z),(.70,.42,z+d)],.032,k)
    m.caja('moldura',(15,15,16),0,.22,0,1.10 if cerca else 1.36,.12,3.25,'t')
    # Llanta de repuesto debajo de la cola y exhosto.
    if cerca:
        t=(168,172,175)
        for x in(-.50,.50):m.tubo('moldura',t,[(x,1.60,-.10),(x,1.60,1.12)],.012,5)
        for i in range(6):z=-.10+i*.244;m.tubo('moldura',t,[(-.53,1.605,z),(.53,1.605,z)],.009,4)
        m.tubo('moldura',t,[(-.53,1.68,-.10),(-.53,1.68,1.12),(.53,1.68,1.12),(.53,1.68,-.10),(-.53,1.68,-.10)],.012,5)
        for x in(-.53,.53):
            for z in(-.10,.51,1.12):m.tubo('moldura',t,[(x*1.02,1.47,z),(x,1.68,z)],.010,4)
        m.tubo('moldura',(110,112,114),[(-.45,.27,1.0),(-.72,.27,.55)],.02,6)
        # Interior: tablero plano, palanca en el tablero, dos sillas y la banca.
        g,tela=(60,62,66),(108,82,58)
        m.cara('moldura',[(-.66,.34,-.75),(.66,.34,-.75),(.66,.34,1.55),(-.66,.34,1.55)],(38,38,40),(0,1,0))
        m.cara('moldura',[(-.64,1.0,-.70),(.64,1.0,-.70),(.64,.97,-.50),(-.64,.97,-.50)],g,(0,1,0));m.cara('moldura',[(-.64,.97,-.50),(.64,.97,-.50),(.64,.76,-.56),(-.64,.76,-.56)],(48,50,54),(0,0,1))
        m.caja('moldura',(28,29,31),-.31,.97,-.56,.30,.08,.10,'b');m.tubo('moldura',NEGRO,[(-.06,.86,-.54),(-.06,.88,-.34),(-.06,.95,-.32)],.010,5)
        for x in(-.31,.31):silla(m,x,.46,-.02,.46,tela,.56)
        silla(m,0,.48,.80,1.20,tela,.52)
        timon(m,-.31,.985,-.42,columna=(.14,-.10))
        for l in(-1,1):m.cara('moldura',[(l*.69,.67,-.70),(l*.69,.67,1.35),(l*.69,.95,1.35),(l*.69,.95,-.70)],(74,68,62),(-l,0,0))
    else:m.caja('moldura',(120,124,127),0,1.54,.51,1.06,.12,1.22,'b')
    return m,{'nombre':'Renault 4 (1970-1992)','familia':0,'estilo':'hatch','ejes':[VIA,R,ZD,ZT],'anchoRueda':.145,'placas':[[0,.415,-1.842,.335,.165,round(PI,5)],[0,.62,1.688,.335,.165,0]],'conductor':[.081,.05,-.066]}

# ---- Jeep Willys: el yipao -----------------------------------------------------------------------------
def willys(cerca):
    m=Nivel();R,ZD,ZT,VIA=.365,-1.02,1.02,.62;V=(255,)*3;luz='faro' if cerca else 'moldura'
    # Capó: trompa casi vertical, más angosta que el resto.
    w=lambda z,y:np.interp(z,[-1.42,-.50],[.36,.47])+0*y
    c=Casco([(-1.38,.58),(-1.405,.98),(-1.36,1.045),(-1.25,1.065),(-.50,1.11),(-.48,1.0)],w,.04,.02,2 if cerca else 1)
    ranuras=[c.franja((-1.39,.70),(-1.402,.95),x-.018,x+.018).buffer(.012,quad_segs=2) for x in np.arange(-4,5)*.054]
    lomo=[('chapa',V,c.todo,0),*([('moldura',(16,17,18),g,0) for g in ranuras] if cerca else [('moldura',(40,42,44),c.franja((-1.39,.70),(-1.402,.95),-.22,.22),0)])]
    lado=[('chapa',V,c.costado,0)]
    if cerca:lado+=[('moldura',JUNTA,linea(.008,(-1.34,.86),(-.50,.90)),0),*[('moldura',(24,25,27),rect(-.95+i*.07,-.92+i*.07,.90,1.0,.008),0) for i in range(5)]]
    c.armar(m,lado,lomo,(),(),(-.5,0,.5) if cerca else (0,))
    # Guardabarros planos con la caída adelante.
    for l in(-1,1):
        q=[(-1.44,.66),(-1.42,.80),(-1.34,.86),(-.62,.875),(-.44,.60),(-.40,.44)]
        for (z0,y0),(z1,y1) in zip(q,q[1:]):
            n=(0,z1-z0,-(y1-y0));m.cara('chapa',[(l*.40,y0,z0),(l*.755,y0,z0),(l*.755,y1,z1),(l*.40,y1,z1)],V,n)
            if cerca:m.cara('moldura',[(l*.40,y0-.012,z0+.008),(l*.755,y0-.012,z0+.008),(l*.755,y1-.012,z1+.008),(l*.40,y1-.012,z1+.008)],(18,18,19),tuple(-k for k in n));m.cara('chapa',[(l*.755,y0,z0),(l*.755,y1,z1),(l*.755,y1-.035,z1+.004),(l*.755,y0-.035,z0+.004)],V,(l,0,0))
        x,y,z=l*.27,.86,-1.418
        if cerca:m.tubo('moldura',CROMO,[(x,y,z+.03),(x,y,z-.012)],.088,14);m.disco('moldura',CROMO,(x,y,z-.012),.088,(0,0,-1),14);m.disco('faro',LUZ,(x,y,z-.016),.076,(0,0,-1),14);m.disco('faro',AMBAR,(l*.60,.80,-1.45),.035,(0,0,-1),8,2)
        else:m.cara(luz,[(x-.07,y-.07,z),(x+.07,y-.07,z),(x+.07,y+.07,z),(x-.07,y+.07,z)],LUZ,(0,0,-1))
    # Caja: costado recto con la entrada baja y curva y el arco trasero.
    curva=[(-.36,.99),(-.30,.80),(-.20,.66),(-.08,.61),(.12,.61),(.24,.68),(.32,.82),(.37,.96)] if cerca else [(-.33,.90),(-.20,.63),(.18,.63),(.35,.92)]
    borde=pol((-.50,.44),(-.50,1.09),(-.40,1.09),*curva,(.42,1.0),(1.60,1.0),(1.60,.50),(-.40,.44))
    arco=Point(ZT,R).buffer(.44,quad_segs=8 if cerca else 3).intersection(box(-9,0,9,.80))
    capas=[('chapa',V,borde,0)];capas+=[(None,None,arco,0)] if cerca else [('moldura',NEGRO,arco,0)]
    if cerca:capas+=[('moldura',JUNTA,linea(.007,(.40,.94),(1.58,.94)),0),('moldura',(168,172,175),rect(1.40,1.52,.70,.76,.01),0)]
    for l in(-1,1):
        m.capas(borde,capas,lambda z,y,l=l:(np.stack([np.full_like(z,l*.74),y,z],-1),np.broadcast_to((l,0,0),(*z.shape,3))))
        if cerca:
            m.capas(borde,[('chapa',V,borde,0)],lambda z,y,l=l:(np.stack([np.full_like(z,l*.705),y,z],-1),np.broadcast_to((-l,0,0),(*z.shape,3))))
            p=[(-.40,1.09),*curva,(.42,1.0),(1.60,1.0)]
            for (z0,y0),(z1,y1) in zip(p,p[1:]):m.cara('chapa',[(l*.705,y0,z0),(l*.74,y0,z0),(l*.74,y1,z1),(l*.705,y1,z1)],V,(0,z1-z0,-(y1-y0)))
            paso(m,l,ZT,R,.44,.44,.735,a0=.0);m.caja('moldura',(30,31,33),l*.79,.40,-.02,.12,.03,.62)
    # Tapa de atrás, piso y torpedo.
    m.cara('chapa',[(-.74,.50,1.60),(.74,.50,1.60),(.74,1.0,1.60),(-.74,1.0,1.60)],V,(0,0,1))
    m.cara('moldura',[(-.72,.47,-.5),(.72,.47,-.5),(.72,.47,1.6),(-.72,.47,1.6)],(46,46,48),(0,1,0))
    m.cara('chapa',[(-.74,.50,-.50),(-.74,1.09,-.50),(.74,1.09,-.50),(.74,.50,-.50)],V,(0,0,-1));m.cara('chapa',[(-.74,1.09,-.50),(.74,1.09,-.50),(.74,1.09,-.38),(-.74,1.09,-.38)],V,(0,1,0))
    m.cara('chapa',[(-.72,1.09,-.38),(.72,1.09,-.38),(.72,.86,-.40),(-.72,.86,-.40)],V,(0,0,1))
    # Parabrisas abatible.
    a,b=np.array([0,1.10,-.47]),np.array([0,1.60,-.36])
    m.cara('luna',[a+[-.66,.05,0],a+[.66,.05,0],b+[.66,-.04,0],b+[-.66,-.04,0]],CLARO if cerca else (92,106,117),(0,.2,-1))
    k=6 if cerca else 3
    m.tubos('chapa',V,.022,k,[a+[-.69,0,0],b+[-.69,0,0]],[a+[.69,0,0],b+[.69,0,0]],[b+[-.70,0,0],b+[.70,0,0]],[a+[-.69,.02,0],a+[.69,.02,0]])
    if cerca:m.tubo('chapa',V,[a+[0,.02,0],b],.012,5)
    # Carpa de lona sobre arcos: techo combado y sin costados.
    lona,x,y0=(118,108,82),.72,1.68;Z=[-.40,.15,.75,1.35,1.62] if cerca else [-.40,1.62];comba=[(-x,y0-.10),(-x*.96,y0),(-.35,y0+.055),(.35,y0+.055),(x*.96,y0),(x,y0-.10)] if cerca else [(-x,y0-.08),(-.5,y0+.04),(.5,y0+.04),(x,y0-.08)]
    hunde=lambda i:-.022 if i%2 else 0
    for i in range(len(Z)-1):
        for (xa,ya),(xb,yb) in zip(comba,comba[1:]):m.cara('moldura',[(xa,ya+hunde(i),Z[i]),(xb,yb+hunde(i),Z[i]),(xb,yb+hunde(i+1),Z[i+1]),(xa,ya+hunde(i+1),Z[i+1])],lona,(-(yb-ya),.4,0))
    for l in(-1,1):
        for z in(.42,1.52):m.tubo('moldura',HIERRO,[(l*.70,.98,z),(l*.70,1.64,z)],.016,k)
        for z in(ZD,ZT):llanta(m,.735,z,l,R,.17,.215,cerca,'acero',(200,196,184))
    m.caja('moldura',(24,25,27),0,.30,.08,.62,.14,2.7);m.caja('moldura',HIERRO,0,.46,-1.52,1.36,.11,.05)
    # Carga de cosecha: costales de café atrás y encima, racimos de plátano colgando de la cola y dos taburetes.
    n=8 if cerca else 5
    costales(m,[(-.36,.50,1.02,.62,.34,.80),(.36,.50,1.02,.62,.34,.80),(-.33,.80,1.05,.60,.32,.78),(.35,.80,1.0,.60,.32,.80),(0,1.08,1.06,.66,.30,.76)] if cerca else [(0,.62,1.05,1.30,.60,.86)],n)
    costales(m,[(-.32,1.70,.35,.56,.26,.82),(.32,1.70,.42,.56,.26,.82),(-.02,1.72,1.12,.98,.28,.52),(0,1.92,.42,.58,.25,.80)] if cerca else [(0,1.70,.55,1.10,.38,1.30)],n)
    if cerca:
        for i,x in enumerate((-.50,-.17,.17,.50)):racimo(m,x,1.60 if i%2 else 1.56,1.72,.52+.05*(i%2))
        for x,z in((.36,1.32),(-.36,1.34)):
            m.caja('moldura',MADERA,x,2.18,z,.34,.03,.32)
            for i in(-1,1):
                for j in(-1,1):m.tubo('moldura',MADERA,[(x+i*.14,1.88,z+j*.12),(x+i*.14,2.18,z+j*.12)],.014,4)
            m.caja('moldura',(150,104,62),x,1.97,z+.14,.32,.17,.02)
        m.tubo('moldura',(196,176,128),[(-.74,1.62,.42),(-.60,1.98,.42),(0,2.18,.42),(.60,1.98,.42),(.74,1.62,.42)],.012,4)
        for l in(-1,1):m.caja('faro',FRENO,l*.62,.64,1.61,.10,.08,.02,'f',1);m.caja('faro',AMBAR,l*.62,.73,1.61,.10,.05,.02,'f',2)
        # Repuesto en el costado y bidón.
        A.R=.72;m.giro('moldura',.62,1,[(.75,.20),(.755,.33),(.77,.365),(.87,.365),(.89,.33),(.895,.21)],GOMA,18);m.giro('moldura',.62,1,[(.895,.21),(.86,.17),(.87,.06),(.88,0)],(200,196,184),14)
        for x in(-.36,.34):silla(m,x,.60,.10,.44,(82,64,48),.52,.42)
        timon(m,-.36,1.13,-.14,columna=(.24,-.16))
        m.tubo('moldura',NEGRO,[(-.02,.48,-.12),(.0,.92,-.02)],.012,5);m.bulto(NEGRO,(0,.90,-.02),(.05,.05,.05),6,3)
        for l in(-1,1):m.tubo('moldura',HIERRO,[(l*.72,1.12,-.46),(l*.86,1.22,-.44)],.008,4);m.caja('moldura',(34,36,39),l*.90,1.16,-.44,.12,.15,.025);m.cara('luna',[(l*.90-.05,1.17,-.425),(l*.90+.05,1.17,-.425),(l*.90+.05,1.30,-.425),(l*.90-.05,1.30,-.425)],(99,119,134),(0,0,1),3.5)
        piernas(m,(-.36,.83,.20),(.11,.88,-.20),(.12,.53,-.34),(52,66,92))
    return m,{'nombre':'Jeep Willys CJ (yipao)','familia':1,'estilo':'suv','ejes':[VIA,R,ZD,ZT],'anchoRueda':.17,'placas':[[0,.56,-1.55,.335,.165,round(PI,5)],[0,.62,1.612,.335,.165,0]],'conductor':[.031,.037,.214]}

# ---- Bicitaxi ------------------------------------------------------------------------------------------
def bicitaxi(cerca):
    m=Nivel();R,ZD,ZT,VIA=.33,-1.05,.78,.52;V=(255,)*3;k=7 if cerca else 3;tubo=(58,62,68)
    # Una rueda adelante y dos atrás. De la de adelante se encarga ruedas(), en dist/cars.js (meta.triciclo).
    if cerca:
        for l in(-1,1):A.R=R;llanta(m,.0225,ZD,l,R,.045,.285,True,'rayos') if l>0 else None
        for l in(-1,1):llanta(m,.55,ZT,l,R,.05,.285,True,'rayos')
    else:
        llanta(m,.022,ZD,1,R,.045,.27,False,color=(120,124,127));llanta(m,.022,ZD,-1,R,.045,.27,False,color=(120,124,127))
        for l in(-1,1):llanta(m,.55,ZT,l,R,.05,.27,False,color=(120,124,127))
    # Cuadro: tenedor, tubo inclinado, sillín y larguero hasta el eje.
    if cerca:
        for l in(-1,1):m.tubo('moldura',tubo,[(l*.055,R,ZD),(l*.055,.72,ZD+.13),(l*.02,.80,ZD+.15)],.014,k)
        m.tubo('moldura',tubo,[(0,.74,ZD+.14),(0,1.10,ZD+.25),(0,1.18,ZD+.24)],.02,k)
        for l in(-1,1):m.tubo('moldura',(150,154,157),[(0,1.17,ZD+.24),(l*.12,1.20,ZD+.22),(l*.20,1.235,-.824),(l*.27,1.235,-.72)],.012,k);m.tubo('moldura',GOMA,[(l*.185,1.235,-.835),(l*.275,1.235,-.71)],.018,k)
        for y in(.0,):m.caja('faro',LUZ,0,.97,ZD+.085,.13,.12,.05,'a',0)
        m.tubos('chapa',V,.024,k,[(0,.96,ZD+.21),(0,.52,-.62),(0,.42,-.40)],[(0,.80,ZD+.16),(0,.44,-.56)],[(0,.42,-.40),(0,.90,-.26)])
        # Guardabarros, canasta del motor eléctrico y sillín.
        for i in range(6):
            a,b=[PI*(.22+.62*(i+j)/6) for j in(0,1)];q=lambda t,x:(x,R+.36*sen(t),ZD+.36*cos(t));m.cara('chapa',[q(a,-.045),q(a,.045),q(b,.045),q(b,-.045)],V,(0,sen((a+b)/2),cos((a+b)/2)))
        m.bulto(NEGRO,(0,.86,-.26),(.24,.09,.32),8,4);m.caja('moldura',(38,40,44),0,.36,-.20,.24,.20,.30)
        m.tubo('moldura',HIERRO,[(-.20,.34,-.54),(.20,.34,-.54)],.018,k)
        piernas(m,(0,.93,-.30),(.13,.80,-.66),(.15,.40,-.52),(44,52,70),(214,214,210))
    # Cabina: piso, tablero de adelante, costados bajos, banca y techo de lona sobre cuatro parales.
    m.caja('moldura',(40,42,45),0,.40,.42,.86,.05,1.30)
    a0,a1=-.12,1.12
    for l in(-1,1):
        g=pol((.20,.42),(.14,.72),(.30,.80),(.42,.98),(1.10,1.02),(1.14,.42));arco=Point(ZT,R).buffer(.39,quad_segs=6 if cerca else 2)
        franjas=[('chapa',V,g,0),('moldura',(240,238,230),pol((.16,.60),(1.2,.60),(1.2,.66),(.16,.66)).intersection(g),0),(None,None,arco,0) if cerca else ('moldura',NEGRO,arco.intersection(g),0)]
        if cerca:
            for i in range(6):franjas.append(('moldura',[(250,200,30),(30,80,170),(206,32,38)][i%3],Point(.36+i*.14,.90).buffer(.035,quad_segs=3).intersection(g),0))
        m.capas(g,franjas,lambda z,y,l=l:(np.stack([np.full_like(z,l*.47),y,z],-1),np.broadcast_to((l,0,0),(*z.shape,3))))
        # Guardabarros de atrás.
        n=6 if cerca else 3
        for i in range(n):
            a,b=[PI*(-.02+1.04*(i+j)/n) for j in(0,1)];q=lambda t,x:(l*x,R+.39*sen(t),ZT+.39*cos(t));m.cara('chapa',[q(a,.47),q(a,.60),q(b,.60),q(b,.47)],V,(0,sen((a+b)/2),cos((a+b)/2)))
    m.cara('chapa',[(-.47,.42,1.14),(.47,.42,1.14),(.47,1.24,1.10),(-.47,1.24,1.10)],V,(0,0,1));m.cara('moldura',[(-.47,.44,1.12),(.47,.44,1.12),(.47,1.24,1.085),(-.47,1.24,1.085)],(150,34,40),(0,0,-1))
    m.caja('moldura',(150,34,40),0,.62,.80,.92,.13,.50,'')
    if cerca:
        m.capas(box(-1,0,1,2),[('moldura',(245,243,236),texto('LA NENA',0,.90,.13,.62),0)],lambda u,v:(np.stack([u,v,np.interp(v,[.42,1.24],[1.14,1.10])+.006],-1),np.broadcast_to((0,.05,1),(*u.shape,3))))
        for l in(-1,1):m.caja('faro',FRENO,l*.38,.62,1.145,.10,.07,.02,'f',1);m.caja('faro',AMBAR,l*.38,.71,1.14,.10,.05,.02,'f',2);m.disco('moldura',(206,32,38),(l*.38,.54,1.146),.03,(0,0,1),8)
        m.caja('moldura',(24,25,27),0,.36,ZT,1.06,.035,.035)
    # Techo largo que también tapa al que pedalea, con flecos.
    comba=[(-.56,1.86),(-.50,1.94),(-.2,2.0),(.2,2.0),(.50,1.94),(.56,1.86)] if cerca else [(-.56,1.86),(-.25,1.98),(.25,1.98),(.56,1.86)];Z=[-.98,-.90,.05,1.14,1.24] if cerca else [-.98,1.24]
    baja=lambda z:-.07 if z in(-.98,1.24) and cerca else 0
    for z0,z1 in zip(Z,Z[1:]):
        for (xa,ya),(xb,yb) in zip(comba,comba[1:]):m.cara('chapa',[(xa,ya+baja(z0),z0),(xb,yb+baja(z0),z0),(xb,yb+baja(z1),z1),(xa,ya+baja(z1),z1)],V,(-(yb-ya),.4,0))
    for l in(-1,1):
        m.cara('moldura',[(l*.565,1.86,-.90),(l*.565,1.86,1.16),(l*.565,1.79,1.16),(l*.565,1.79,-.90)],(240,238,230),(l,0,0))
        if cerca:
            for i in range(20):z=-.88+i*.103;m.cara('moldura',[(l*.567,1.80,z),(l*.567,1.80,z+.06),(l*.567,1.735,z+.03)],[(250,200,30),(30,80,170),(206,32,38)][i%3],(l,0,0))
        m.tubo('moldura',tubo,[(l*.45,.98,1.10),(l*.50,1.86,1.12)],.016,k);m.tubo('moldura',tubo,[(l*.44,.76,.22),(l*.50,1.86,.10)],.016,k)
        m.tubo('moldura',tubo,[(l*.10,.98,ZD+.19),(l*.40,1.30,-.93),(l*.50,1.86,-.90)],.014,k)
        if cerca:m.tubo('moldura',tubo,[(l*.44,.45,.18),(l*.30,.44,-.30),(l*.03,.44,-.52)],.018,k)
    # Parabrisas de acrílico.
    m.cara('luna',[(-.40,1.32,-.93),(.40,1.32,-.93),(.47,1.80,-.905),(-.47,1.80,-.905)],CLARO if cerca else (104,118,128),(0,0,-1))
    if not cerca:m.cara('moldura',[(-.03,.42,-.4),(-.03,.95,-.85),(-.03,.8,-.9),(-.03,.40,-.6)],tubo,(1,0,0))
    return m,{'nombre':'Bicitaxi con motor eléctrico','familia':1,'estilo':'micro','triciclo':True,'ejes':[VIA,R,ZD,ZT],'anchoRueda':.05,'placas':[],'conductor':[.391,.142,-.470]}

# ---- Chiva rumbera -------------------------------------------------------------------------------------
AMA,AZU,ROJ,VER,NAR,CRE=(250,196,24),(24,72,164),(206,30,38),(26,136,74),(240,112,28),(250,244,226)
def chiva(cerca):
    m=Nivel();R,ZD,ZT,VIA=.47,-3.05,2.55,.94;V=(255,)*3;W=1.18;F0,F1=-2.45,4.62;luz='faro' if cerca else 'moldura'
    # Trompa de camión viejo: capó alto con lomo, persiana cromada y guardabarros redondos.
    w=lambda z,y:np.interp(z,[-4.1,-3.7,-2.6],[.44,.50,.72])*np.interp(y,[.7,1.35,1.75],[1,1,.86])
    s=[(-4.02,.72),(-4.10,.95),(-4.08,1.42),(-3.98,1.58),(-3.72,1.66),(-3.0,1.75),(-2.46,1.82),(-2.44,1.2)];s=s if cerca else [s[i] for i in(0,2,3,6,7)]
    c=Casco(s,w,.10,.05,3 if cerca else 1);per=c.franja((-4.09,.98),(-4.08,1.42),-.34,.34)
    lomo=[('chapa',V,c.todo,0),('moldura',CROMO,per,0)]
    if cerca:
        a,_,b,_=per.bounds
        lomo.append(('moldura',(24,25,27),per.buffer(-.022),0));lomo+=[('moldura',(214,217,219),rect(a+.04+i*(b-a-.08)/8-.009,a+.04+i*(b-a-.08)/8+.009,per.bounds[1]*.92,per.bounds[3]*.92),0) for i in range(9)]
        k=c.en(-3.90,1.61),c.en(-2.50,1.81);lomo+=[('moldura',AMA,rect(*k,-.10,.10),0),('moldura',AZU,rect(*k,-.17,-.10),0),('moldura',ROJ,rect(*k,.10,.17),0)]
    lado=[('chapa',V,c.costado,0)]
    if cerca:lado+=[('moldura',(24,25,27),rect(-3.62+i*.11,-3.56+i*.11,1.22,1.46,.01),0) for i in range(8)]+[('moldura',AMA,linea(.03,(-3.95,1.12),(-2.5,1.12)),0)]
    c.armar(m,lado,lomo,(-3.7,),(1.35,),(-.6,0,.6) if cerca else (0,))
    n=9 if cerca else 4
    for l in(-1,1):
        q=[(ZD+.66*cos(PI*(1.08-1.13*i/n)),R+.66*sen(PI*(1.08-1.13*i/n))) for i in range(n+1)]
        for (z0,y0),(z1,y1) in zip(q,q[1:]):
            N=(0,z1-z0,-(y1-y0));m.cara('moldura',[(l*.50,y0,z0),(l*1.14,y0,z0),(l*1.14,y1,z1),(l*.50,y1,z1)],AZU,N)
            m.cara('moldura',[(l*1.14,y0,z0),(l*1.14,y1,z1),(l*1.14,y1-.07,z1+(ZD-z1)*.06),(l*1.14,y0-.07,z0+(ZD-z0)*.06)],AMA,(l,0,0))
            if cerca:m.cara('moldura',[(l*.50,y0-.02,z0),(l*1.13,y0-.02,z0),(l*1.13,y1-.02,z1),(l*.50,y1-.02,z1)],(18,18,19),tuple(-k for k in N))
        x,y,z=l*.80,1.06,-3.80
        if cerca:
            m.tubo('moldura',CROMO,[(x,y,z+.24),(x,y,z+.10),(x,y,z)],.12,14);m.disco('moldura',CROMO,(x,y,z),.12,(0,0,-1),16);m.disco('faro',LUZ,(x,y,z-.005),.104,(0,0,-1),16);m.disco('faro',AMBAR,(l*.98,.80,-3.74),.05,(0,0,-1),10,2)
        else:m.cara(luz,[(x-.1,y-.1,z),(x+.1,y-.1,z),(x+.1,y+.1,z),(x-.1,y+.1,z)],LUZ,(0,0,-1))
        llanta(m,1.10,ZD,l,R,.24,.27,cerca,'camion',(226,178,30));llanta(m,1.14,ZT,l,R,.24,.27,cerca,'camion',(226,178,30))
        if cerca:llanta(m,.87,ZT,l,R,.24,.27,cerca,'camion',(120,96,24))
    m.caja('moldura',CROMO,0,.52,-4.30,2.24,.20,.08);m.caja('moldura',(24,25,27),0,.50,.2,.92,.24,8.5)
    # Carrocería de madera: ocho bancas, costado bajo pintado, parales de colores y friso con bombillos.
    P0,P1,FR0,FR1=.74,1.42,2.62,2.94;N=8;paso_=(F1-F0)/N;colores=[AMA,AZU,ROJ,VER,NAR]
    zoc=rect(F0,F1,P0,P1);arco=Point(ZT,R).buffer(.60,quad_segs=8 if cerca else 3)
    capas=[('chapa',V,zoc,0)]
    for i in range(N):
        a=F0+i*paso_;b=a+paso_;f,g,h=(colores[(i+j*2)%5] for j in(0,1,2));o=((a+b)/2,(P0+P1)/2);k=lambda r,t:pol((o[0]-r*1.25,o[1]),(o[0],o[1]-r),(o[0]+r*1.25,o[1]),(o[0],o[1]+r)) if t else Point(o).buffer(r,quad_segs=5 if cerca else 2)
        capas.append(('moldura',f,rect(a+.03,b-.03,P0+.05,P1-.05),0))
        if cerca:
            for x,y in((a+.03,P0+.05),(b-.03,P0+.05),(a+.03,P1-.05),(b-.03,P1-.05)):capas.append(('moldura',h,Point(x,y).buffer(.17,quad_segs=4).intersection(rect(a+.03,b-.03,P0+.05,P1-.05)),0));capas.append(('moldura',CRE,Point(x,y).buffer(.09,quad_segs=3).intersection(rect(a+.03,b-.03,P0+.05,P1-.05)),0))
        for r,t,color in((.27,1,CRE),(.225,1,g),(.15,0,CRE),(.11,0,h),(.045,0,CRE)) if cerca else ((.27,1,CRE),(.17,1,g)):capas.append(('moldura',color,k(r,t),0))
    capas.append((None,None,arco,0) if cerca else ('moldura',NEGRO,arco.intersection(zoc),0))
    friso=[('moldura',AZU,rect(F0-.55,F1,FR0,FR1),0),('moldura',AMA,rect(F0-.55,F1,FR0,FR0+.05),0),('moldura',ROJ,rect(F0-.55,F1,FR1-.05,FR1),0)]
    M=30 if cerca else 0
    for i in range(M):
        a=F0-.50+i*(F1-F0+.45)/M;b=a+(F1-F0+.45)/M;friso.append(('moldura',(AMA,CRE,NAR)[i%3],pol((a+.01,FR0+.05),(b-.01,FR0+.05),((a+b)/2,FR0+.17)),0))
    for l in(-1,1):
        f=lambda z,y,l=l:(np.stack([np.full_like(z,l*W),y,z],-1),np.broadcast_to((l,0,0),(*z.shape,3)))
        m.capas(box(-9,0,9,9),capas,f);m.capas(box(-9,0,9,9),friso,f)
        for i in range(N+1):
            z=F0+i*paso_;m.caja('moldura',colores[(i+2)%5],l*(W-.03),P1 if i else 1.2,z,.075,FR0-(P1 if i else 1.2),.09,'bt')
            if cerca and i<N:
                # Baranda, estribo y espaldar de cada banca.
                m.caja('moldura',MADERA,l*(W-.02),P1,z+paso_/2,.05,.035,paso_-.09,'b');m.caja('moldura',AMA,l*(W-.02),1.66,z+paso_/2,.03,.03,paso_-.09,'')
        m.caja('moldura',(92,60,36),l*(W+.09),P0-.10,.35 if not cerca else -.25,.20,.045,(4.2 if cerca else 7.0))
        if cerca:
            m.caja('moldura',(92,60,36),l*(W+.09),P0-.10,3.9,.20,.045,1.4);paso(m,l,ZT,R,.60,.55,W-.01)
            m.cara('moldura',[(l*(W-.05),P0,F0),(l*(W-.05),P0,F1),(l*(W-.05),P1,F1),(l*(W-.05),P1,F0)],(150,100,56),(-l,0,0))
            # Bombillos del friso: se alternan con la rumba (tipos 4 y 5, farosReales en dist/cars.js).
            for i in range(24):m.caja('faro',(AMA,(60,220,90),(255,60,70),(80,150,255),(255,120,230))[i%5],l*(W+.012),FR1-.035,F0-.45+i*.31,.05,.085,.085,'i' if l>0 else 'd',4+i%2)
    m.cara('moldura',[(-W,P0,F0),(W,P0,F0),(W,P0,F1),(-W,P0,F1)],(96,64,40),(0,1,0));m.cara('moldura',[(-W,P0-.01,F0),(W,P0-.01,F0),(W,P0-.01,F1),(-W,P0-.01,F1)],(20,20,21),(0,-1,0))
    # Techo, parrilla y carga: parlantes, costales, plátano, canastos y un marrano no, que ya fue diciembre.
    m.caja('moldura',CRE,0,FR1-.02,(F0-.55+F1)/2,2*W-.03,.055,F1-F0+.52,'b');m.cara('moldura',[(-W,FR0+.02,F0-.55),(W,FR0+.02,F0-.55),(W,FR0+.02,F1),(-W,FR0+.02,F1)],(176,124,70),(0,-1,0))
    t=5 if cerca else 3;y=FR1+.30
    m.tubo('moldura',ROJ,[(-1.08,y,F0-.2),(1.08,y,F0-.2),(1.08,y,F1-.1),(-1.08,y,F1-.1),(-1.08,y,F0-.2)],.025,t)
    if cerca:
        m.tubo('moldura',AMA,[(-1.08,y-.14,F0-.2),(1.08,y-.14,F0-.2),(1.08,y-.14,F1-.1),(-1.08,y-.14,F1-.1),(-1.08,y-.14,F0-.2)],.018,t)
        for i in range(8):
            for l in(-1,1):m.tubo('moldura',ROJ,[(l*1.08,FR1,F0-.2+i*(F1-F0+.1)/7),(l*1.08,y,F0-.2+i*(F1-F0+.1)/7)],.018,4)
    costales(m,[(-.55,FR1+.03,1.0,.80,.36,1.0),(.45,FR1+.03,1.05,.80,.38,1.0),(-.1,FR1+.36,1.02,.85,.32,.95),(-.6,FR1+.03,2.1,.7,.34,.9)] if cerca else [(0,FR1,1.4,1.7,.60,2.0)],8 if cerca else 5)
    for x in(-.62,.62):
        for z,g in((-2.2,-1),(4.2,1)):
            m.caja('moldura',(22,23,25),x,FR1+.03,z,.62,.74,.46,'b')
            if cerca:
                for yy,r in((.25,.20),(.56,.10)):m.disco('moldura',(70,73,77),(x,FR1+.03+yy,z+g*.232),r,(0,0,g),16);m.disco('moldura',(34,36,38),(x,FR1+.03+yy,z+g*.234),r*.8,(0,0,g),14);m.disco('moldura',(120,124,128),(x,FR1+.03+yy,z+g*.236),r*.3,(0,0,g),10)
    if cerca:
        for x,z in((.2,2.2),(.62,2.0),(.5,2.7),(.1,2.8)):
            m.bulto((166,124,70),(x,FR1+.03,z),(.44,.34,.44),10,4,chato=.8)
            for i in range(5):m.bulto((NAR,(226,60,40),AMA)[i%3],(x+.12*cos(i*1.26),FR1+.30,z+.12*sen(i*1.26)),(.13,.13,.13),6,4,chato=1)
        for i in range(5):racimo(m,-.95+i*.2,FR1+.55,3.25,.42)
        for i in range(3):m.bulto(PLATANO,(-.6+i*.35,FR1+.02,3.1+.1*i),(.30,.22,.75),7,4,chato=.8)
        # Banderines entre los parlantes.
        for l in(-1,1):
            for i in range(26):
                q=lambda k:(l*(1.0-.0*k),FR1+.74-.24*sen(PI*k/26),-2.0+k*5.9/26);a,b=np.array(q(i)),np.array(q(i+1));m.cara('moldura',[a,b,(a+b)/2-[0,.17,0]],colores[i%5],(l,0,0))
    # Cabina: parabrisas partido, marco de madera y frente del techo con el nombre.
    Z=F0-.42;m.cara('luna',[(-W+.10,1.80,Z+.16),(W-.10,1.80,Z+.16),(W-.10,FR0,Z),(-W+.10,FR0,Z)],CLARO if cerca else (92,106,117),(0,0,-1))
    for x in(-W+.05,0,W-.05):m.tubo('moldura',ROJ,[(x,1.74,Z+.15),(x,FR0+.02,Z-.02)],.045 if x else .028,6 if cerca else 3)
    m.caja('moldura',AMA,0,1.68,F0-.27,2*W-.05,.12,.10)
    for l in(-1,1):m.cara('moldura',[(l*.60,.80,F0-.22),(l*W,.80,F0-.22),(l*W,1.74,F0-.22),(l*.60,1.74,F0-.22)],AZU,(0,0,-1));m.cara('moldura',[(l*W,.80,F0-.22),(l*W,.80,F0),(l*W,1.74,F0),(l*W,1.74,F0-.22)],AZU,(l,0,0))
    frente=[('moldura',ROJ,rect(-W,W,FR0,FR1+.03),0),('moldura',AMA,rect(-W+.05,W-.05,FR0+.04,FR1-.02),0)]
    if cerca:frente.append(('moldura',AZU,texto('LA CONSENTIDA',0,FR0+.07,.17,1.85,.20),0))
    plano=lambda z,g:lambda u,v:(np.stack([-g*u if g<0 else u,v,np.full_like(u,z)],-1),np.broadcast_to((0,0,g),(*u.shape,3)))
    m.capas(box(-9,0,9,9),frente,lambda u,v:(np.stack([-u,v,np.full_like(u,F0-.57)],-1),np.broadcast_to((0,0,-1),(*u.shape,3))))
    # Cola: tablero pintado, escalera y bómper.
    cola=[('chapa',V,rect(-W,W,P0,2.05),0),('moldura',AZU,rect(-W+.06,W-.06,P0+.06,1.99),0)]
    if cerca:
        o=(0,1.45);sol=[pol((o[0]+.30*cos(a-.13),o[1]+.30*sen(a-.13)),(o[0]+.30*cos(a+.13),o[1]+.30*sen(a+.13)),(o[0]+(.54 if i%2 else .48)*cos(a),o[1]+(.54 if i%2 else .48)*sen(a))) for i,a in enumerate(np.arange(12)*PI/6)]
        # Montañas, sol y un letrero, como en los tableros pintados de Pitalito y Andes.
        monte=pol((-1.12,P0+.06),(-1.12,1.18),(-.75,1.42),(-.45,1.16),(-.1,1.34),(.3,1.10),(.72,1.44),(1.12,1.14),(1.12,P0+.06))
        cola+=[('moldura',(118,190,226),rect(-W+.06,W-.06,1.0,1.99),0)]+[('moldura',AMA if i%2 else NAR,g,0) for i,g in enumerate(sol)]+[('moldura',AMA,Point(o).buffer(.27,quad_segs=6),0),('moldura',VER,monte,0),('moldura',(92,164,58),pol((-1.12,P0+.06),(-1.12,.96),(-.3,1.10),(.4,.94),(1.12,1.02),(1.12,P0+.06)),0),
         ('moldura',CRE,texto('LA CONSENTIDA',0,1.80,.13,1.55),0)]
        for l in(-1,1):cola+=[('moldura',AMA,rect(l*.98,l*1.10,.84,1.24),0)]
    m.capas(box(-9,0,9,9),cola,lambda u,v:(np.stack([u,v,np.full_like(u,F1)],-1),np.broadcast_to((0,0,1),(*u.shape,3))))
    m.cara('moldura',[(-W+.03,P0,F1-.03),(W-.03,P0,F1-.03),(W-.03,2.05,F1-.03),(-W+.03,2.05,F1-.03)],(150,100,56),(0,0,-1))
    m.cara('moldura',[(-W,FR0,F1),(W,FR0,F1),(W,FR1+.03,F1),(-W,FR1+.03,F1)],ROJ,(0,0,1));m.caja('moldura',CROMO,0,.52,F1+.12,2.2,.17,.10)
    for l in(-1,1):
        if cerca:
            m.caja('faro',FRENO,l*1.04,.86,F1+.012,.09,.14,.02,'f',1);m.caja('faro',AMBAR,l*1.04,1.02,F1+.012,.09,.09,.02,'f',2);m.caja('faro',(238,240,242),l*1.04,1.13,F1+.012,.09,.08,.02,'f',3)
            m.tubo('moldura',CROMO,[(l*.62+.0,.70,F1+.10),(l*.62,2.98,F1+.06)],.02,5) if l>0 else None
            m.tubo('moldura',CROMO,[(l*1.16,1.9,Z+.08),(l*1.42,2.12,Z-.10),(l*1.42,1.78,Z-.12)],.014,5);m.caja('moldura',(26,27,29),l*1.42,1.78,Z-.12,.20,.36,.05);m.cara('luna',[(l*1.42-.085,1.80,Z-.09),(l*1.42+.085,1.80,Z-.09),(l*1.42+.085,2.12,Z-.09),(l*1.42-.085,2.12,Z-.09)],(99,119,134),(0,0,1),3.5)
            for i in range(9):m.disco('faro',(AMA,(60,220,90),(255,60,70),(80,150,255),(255,120,230))[i%5],(l*.05*0+(-1.0+i*.25),FR1+.075,F0-.555),.055,(0,0,-1),6,4+i%2) if l>0 else None
            for i in range(5):m.tubo('moldura',CROMO,[(.62,.95+i*.42,F1+.095),(1.0,.95+i*.42,F1+.095)],.014,4) if l>0 else None
            m.tubo('moldura',CROMO,[(1.0,.70,F1+.10),(1.0,2.98,F1+.06)],.02,5) if l>0 else None
            # Cornetas sobre la cabina.
            m.tubo('moldura',CROMO,[(l*.18,FR1+.12,F0-.75),(l*.18,FR1+.12,F0-.35)],.03,8);m.disco('moldura',(40,41,43),(l*.18,FR1+.12,F0-.755),.045,(0,0,-1),10)
        else:m.cara(luz,[(l*.98,.84,F1+.01),(l*1.10,.84,F1+.01),(l*1.10,1.2,F1+.01),(l*.98,1.2,F1+.01)],FRENO,(0,0,1))
    if cerca:
        for i in range(1,N):
            z=F0+i*paso_+.30;c1=colores[i%5];m.caja('moldura',MADERA,0,P0+.40,z,2*W-.14,.06,.42);m.caja('moldura',c1,0,P0+.44,z+.24,2*W-.14,.52,.05,'');m.caja('moldura',(110,72,42),0,P0,z,2*W-.3,.40,.05,'bt')
        # Puesto del conductor. puesto: cadera; las manos quedan .354 más arriba y .554 adelante.
        x=-.60;m.caja('moldura',MADERA,x,P0,F0+.34,.60,.50,.44,'b');m.caja('moldura',ROJ,x,1.24,F0+.34,.56,.10,.46,'b');m.caja('moldura',ROJ,x,1.34,F0+.58,.56,.55,.09,'b');m.caja('moldura',ROJ,.60,1.24,F0+.34,.90,.10,.46,'b');m.caja('moldura',MADERA,.60,P0,F0+.34,.90,.50,.44,'b')
        m.cara('moldura',[(-W+.05,1.72,F0-.2),(W-.05,1.72,F0-.2),(W-.05,1.60,F0-.08),(-W+.05,1.60,F0-.08)],MADERA,(0,1,.4));m.cara('moldura',[(-W+.05,1.60,F0-.08),(W-.05,1.60,F0-.08),(W-.05,1.0,F0-.12),(-W+.05,1.0,F0-.12)],(120,78,44),(0,0,1))
        timon(m,x,1.704,F0-.02+.13,.20,columna=(.20,-.22));piernas(m,(x,1.42,F0+.36),(.13,1.44,F0+.02),(.14,.86,F0-.02),(48,58,78))
    puerta=[F0+.02,F0+paso_-.05,1,.74]
    return m,{'nombre':'Chiva rumbera','familia':1,'estilo':'bus','ejes':[VIA,R,ZD,ZT],'anchoRueda':.24,'placas':[[0,.62,-4.352,.335,.165,round(PI,5)],[0,.605,F1+.182,.335,.165,0]],'conductor':[0,0,0],
     'bus':{'servicio':'chiva','puesto':[-.60,1.35,F0+.45],'puertas':[puerta]}}

def principal():
    hacer={'chiva':(chiva,4000),'renault4':(renault4,8000),'willys':(willys,8000),'bicitaxi':(bicitaxi,8000)}
    for d in(salida,os.path.join(aqui,'lejos'),os.path.join(aqui,'meta')):os.makedirs(d,exist_ok=True)
    for clave in sys.argv[1:] or hacer:
        f,A.ESCALA=hacer[clave];m,meta=f(True);q=np.concatenate([np.concatenate(p)['p'] for k,p in m.piezas.items() if k!='persona']).reshape(-1,3)/A.ESCALA;lo,hi=q.min(0),q.max(0)
        cerca,tc,nc=m.empacar();l,_=f(False)
        # De lejos las luces van con las molduras, como en convertir.py.
        assert not {'faro','rin'}&set(l.piezas),clave
        lejos,tl,nl=l.empacar();nombre=meta.pop('nombre')
        meta={'nombre':nombre,'credito':None,'escala':A.ESCALA,**meta,'tris':[nc,nl],'caja':[[round(float(k),3) for k in lo],[round(float(k),3) for k in hi]],'cerca':tc,'lejos':tl}
        open(os.path.join(salida,clave+'.bin'),'wb').write(cerca);open(os.path.join(aqui,'lejos',clave+'.bin'),'wb').write(lejos);open(os.path.join(aqui,'meta',clave+'.json'),'w').write(json.dumps(meta,separators=(',',':')))
        print(clave,'triángulos cerca/lejos',nc,nl,'| bytes',len(cerca),len(lejos),'| caja',meta['caja'])
if __name__=='__main__':principal()
