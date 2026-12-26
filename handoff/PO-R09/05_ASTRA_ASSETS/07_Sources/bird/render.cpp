#include <cmath>
#include <algorithm>
using namespace std;
struct P{float x,y,z,r,g,b;};
extern "C" void paint(int w,int h,int n,float *src,int *tri,unsigned char* canvas, float* zz){
 auto p=(P*)src;
 for(int i=0;i<n;i++,tri+=3){
  auto a=p[tri[0]],b=p[tri[1]],c=p[tri[2]];
  float dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
  float den=dx*ey-dy*ex;
  if(abs(den)<1e-7f)continue;
  int x0=max(0,(int)ceil(min({a.x,b.x,c.x}))),x1=min(w-1,(int)floor(max({a.x,b.x,c.x})));
  int y0=max(0,(int)ceil(min({a.y,b.y,c.y}))),y1=min(h-1,(int)floor(max({a.y,b.y,c.y})));
  dx/=den;dy/=den;ex/=den;ey/=den;
  for(int y=y0;y<=y1;y++){
   for(int x=x0;x<=x1;x++){
    float u=(x-a.x)*ey-(y-a.y)*ex, v=(y-a.y)*dx-(x-a.x)*dy,t=1-u-v;
    if(min({t,u,v})<-.0001)continue;
    int j=y*w+x;
    float z=a.z*t+b.z*u+c.z*v;
    if(z<=zz[j])continue;
    zz[j]=z;
    canvas[j*4+0]=a.r*t+b.r*u+c.r*v+.5;
    canvas[j*4+1]=a.g*t+b.g*u+c.g*v+.5;
    canvas[j*4+2]=a.b*t+b.b*u+c.b*v+.5;
    canvas[j*4+3]=255;
   }
  }
 }
}
