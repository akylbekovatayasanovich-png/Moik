import numpy as np
b,g,r=np.meshgrid(*([np.linspace(0,255,33)]*3),indexing='ij')
def smooth(x):
 u=np.clip(x,0,1)
 return u*u*(3-2*u)
Y=.2126*r+.7152*g+.0722*b
# Select sunlit skin, mustard fabric, and cool water by chroma
warm=smooth((r-b-18)/48)*smooth((g-b-6)/19)*smooth((g-112)/57)
aqua=smooth((b-r-24)/53)*smooth((g-r-13)/40)
darkred=smooth((r-g-20)/26)*(1-smooth((g-24)/30))
tone=np.interp(Y,[0,12,28,55,100,155,195,255],[1,.89,.8,.79,.83,.94,1,1])
tone=tone+(1-tone)*np.maximum(warm,aqua)
red=r*tone+warm*(256-r)*.57+aqua*13+darkred*10
green=g*tone+warm*7+aqua*4
blue=b*tone-warm*b*.23-aqua*6+darkred*3
with open('cellar.cube','w') as out:
 out.write('TITLE "Cellar warm interiors"\nLUT_3D_SIZE 33\n')
 np.savetxt(out,np.clip(np.stack((red,green,blue),-1).reshape(-1,3)/255,0,1),fmt='%.6f')
