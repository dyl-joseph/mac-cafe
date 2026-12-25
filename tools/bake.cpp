// Static diffuse light transport, indexed by the deterministic interior mesh.
// Embree 4, g++ -O3 -march=native -fopenmp -Itools/usr/include
#include <embree4/rtcore.h>
#include <cstdio>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstring>
#include <omp.h>
#include <fstream>
#include <functional>
#include <string_view>
#include <cstdlib>
#include <string>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator*(float t)const{return {x*t,y*t,z*t};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1.f/sqrtf(max(1.e-16f,dot(*this))));}
};
struct Checkpoint {
 static constexpr auto path="tools/bake.checkpoint";
 static constexpr auto temp="tools/bake.checkpoint.tmp";
 string key;
 vector<V>& energy;
 vector<V>& bounce;

 static size_t checksum(const vector<V>& values){
  return hash<string_view>{}({reinterpret_cast<const char*>(values.data()),values.size()*sizeof(V)});
 }
 int load(){
  if(key.empty())return 0;
  ifstream in(path,ios::binary);
  int next;
  size_t stamp,total,last;
  if(!(in>>next>>stamp>>total>>last)||in.get()!='\n'||next<1||next>2||
     stamp!=hash<string>{}(key+to_string(next)))return 0;
  const auto bytes=energy.size()*sizeof(V);
  in.read(reinterpret_cast<char*>(energy.data()),bytes);
  if(next==2)in.read(reinterpret_cast<char*>(bounce.data()),bytes);
  if(!in||in.peek()!=EOF||total!=checksum(energy)||last!=(next==2?checksum(bounce):0)){
   fill(energy.begin(),energy.end(),V{});
   return 0;
  }
  if(next==1)bounce=energy;
  fprintf(stderr,"Resuming lighting at pass %d of 3\n",next+1);
  return next;
 }
 void save(int next){
  if(key.empty()||next==3)return;
  ofstream out(temp,ios::binary);
  out<<next<<' '<<hash<string>{}(key+to_string(next))<<' '
     <<checksum(energy)<<' '<<(next==2?checksum(bounce):0)<<'\n';
  const auto bytes=energy.size()*sizeof(V);
  out.write(reinterpret_cast<const char*>(energy.data()),bytes);
  if(next==2)out.write(reinterpret_cast<const char*>(bounce.data()),bytes);
  out.close();
  if(!out||rename(temp,path))fprintf(stderr,"Could not save lighting checkpoint\n");
 }
};

struct Vert{V p,n,c;};
struct Tri{unsigned a,b,c;};
struct Lamp{V p;float width,depth,area;};
RTCScene scene;
inline RTCRay ray(V p,V d,float len=64){
 return {p.x,p.y,p.z,.00045f,d.x,d.y,d.z,0,len,~0u,0,0};
}
inline bool clear(V p,V d,float len=64){
 auto r=ray(p,d,len);
 rtcOccluded1(scene,&r);
 return r.tfar>0;
}
const V beam={6.3,3.648,1.751};
struct Window{float x,z,radius,sill,head,ceiling;V sun;};
Window opening{};
unsigned char leaves[512][3072];
// A ray escaping through the shared edges of two walls, the floor or the
// ceiling must never sample outdoor sky. Test it on the window plane.
inline bool aperture(V p,V d){
 if(opening.radius>0){
   if(d.z>=-.00001f)return false;
   const V hit=p+d*max(0.f,(opening.z-p.z)/d.z);
   return fabsf(hit.x-opening.x)<=opening.radius && hit.y>=opening.sill && hit.y<=opening.head;
 }
 if(d.x>=-.00001f)return false;
 if(p.x<=-6.101f)return true;
 const V h=p+d*((-6.10f-p.x)/d.x);
 const int bay=int(floorf((h.z+10.98f)/3.66f));
 if(bay<0||bay>=6)return false;
 if(fabsf(h.z-(bay*3.66f-9.15f))>(bay?.944f:.984f))return false;
 return h.y>=(bay?.675f:-.002f)&&h.y<=(bay?2.945f:2.765f);
}
inline V emittedFrom(V p,V n){
 if(opening.radius>0){
   V o=p+n*.0015f;
   o.y=clamp(o.y,.0005f,opening.ceiling-.0005f);
   return o;
 }
 V o=p+n*.003f;
 o.y=clamp(o.y,.001f,3.658f);
 if(p.z<=10.9801f)o.z=clamp(o.z,-10.978f,10.978f);
 if(p.x<=10.9801f)o.x=min(o.x,10.978f);
 if(p.x>=-6.1001f)o.x=max(o.x,-6.098f);
 return o;
}
// Foliage on the exterior glazing plane. Same projection as the material shaders.
float transmission(V p){
 if(opening.radius>0){
   V hit=p+opening.sun*((opening.z-p.z)/opening.sun.z);
   p={-6.1f,hit.y,opening.x-hit.x+1.83f};
 }
 int u=clamp(int((12+p.z-.52f*(p.x+6.1f))*128),0,3071);
 int v=clamp(int((4-p.y-.42f*(p.x+6.1f))*128),0,511);
 return leaves[v][u]*(1.f/255);
}
int main(int argc,char** argv){
 const bool dorm=argc>2 && !strcmp(argv[2],"--dorm");
 int samples=argc>1?atoi(argv[1]):1536;
 if(samples<1)return 1;
 FILE* mask=fopen("tools/transmission.raw","rb");
 if(!mask||fread(leaves,1,sizeof(leaves),mask)!=sizeof(leaves))return 2;
 fclose(mask);
 FILE* in=fopen(dorm?"tools/dorm-input.bin":"tools/input.bin","rb");
 unsigned N,M;
 if (!in || fread(&N,4,1,in)!=1 || fread(&M,4,1,in)!=1 || N==0 || M==0) return 3;
 fseek(in,0,SEEK_END);
 const auto bytes=ftell(in);
 const auto geometrySize=8+N*sizeof(Vert)+M*sizeof(Tri);
 unsigned count;
 if(fseek(in,geometrySize,SEEK_SET)||fread(&count,4,1,in)!=1||!count||
    bytes!=geometrySize+4+count*sizeof(Lamp)+(dorm?sizeof(Window):0)){
   fprintf(stderr,"Incomplete scene export. Run %s again.\n",dorm?"npm run bake:dorm":"node tools/export.mjs");return 3;
 }
 vector<Lamp> lamps(count);
 if(fread(lamps.data(),sizeof(Lamp),count,in)!=count)return 3;
 if(dorm && fread(&opening,sizeof(Window),1,in)!=1)return 3;
 const V sun=dorm?opening.sun:V{-1,.42,-.52}.unit();
 fseek(in,8,SEEK_SET);
 vector<Vert> v(N);vector<Tri> f(M);
 fread(v.data(),sizeof(Vert),N,in);fread(f.data(),sizeof(Tri),M,in);fclose(in);
 auto dev=rtcNewDevice(nullptr);
 scene=rtcNewScene(dev);auto geo=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
 for(Tri& t:f){
   if(t.a>=N||t.b>=N||t.c>=N)return 4;
   if(v[t.a].c.x<0)t.b=t.c=t.a;
 }
 rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,v.data(),0,sizeof(Vert),N);
 rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,f.data(),0,sizeof(Tri),M);
 rtcCommitGeometry(geo);rtcAttachGeometry(scene,geo);rtcReleaseGeometry(geo);rtcCommitScene(scene);
 vector<V> energy(N),old(N),work(N);
 vector<float> weight(N);
 vector<V> seq(samples);
 for(int i=0;i<samples;i++){
  float ang=2.39996323f*i,r=sqrtf((i+.5f)/samples);
  seq[i]={r*cosf(ang),r*sinf(ang),sqrtf(1-r*r)};
 }
 double t0=omp_get_wtime();
 const char* key=getenv("MAC_CAFE_BAKE_KEY");
 Checkpoint checkpoint{key?key:"",energy,old};
 const int start=checkpoint.load();
 const int lightCount=start?0:static_cast<int>(N);
 // Direct irradiance from the ceiling diffusers. Kept separate from sunlight.
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<lightCount;i++){
  auto [p,n,c]=v[i];p=emittedFrom(p,n); float power=0;
  for(auto l:lamps){
   // Integrate the rectangular area of each ceiling panel. A staggered grid
   // suppresses the hard point-source shadows below the chair legs.
   if(l.p.y<=p.y || (l.p-p).dot(l.p-p)>56) continue;
   const int taps=dorm?32:4;
   for(int j=0;j<taps;j++){
    float u=dorm?((j%4+.5f)/4-.5f):j*.25f-.375f;
    float v=dorm?((j/4+.5f)/8-.5f):((j*3+2)%4*.25f-.375f);
    V mid=l.p+V{l.width*u,0,l.depth*v};
    V d=mid-p;float r2=d.dot(d);
    if(d.y<=0||r2>48||n.dot(d)<=0)continue;
    float r=sqrtf(r2);
    if(clear(p,d*(1/r),r-.01f))power+=(l.area/taps)*n.dot(d)*d.y/(r2*(r2+l.area*.22f));
   }
  }
  energy[i]=V{.96f,.985f,1.f}*(power*1.02f);
 }
 if(!start)fprintf(stderr,"lights %.2f\n",omp_get_wtime()-t0);
 for(int pass=start;pass<3;pass++){
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<(int)N;i++){
   auto [p,n,c]=v[i]; p=emittedFrom(p,n);
   float angle=(i*0x97654321u)*1.462918e-9f;
   V tx=n.cross(fabsf(n.z)<.8?V{0,0,1}:V{1,0,0}).unit();
   V x=tx*cosf(angle)+n.cross(tx)*sinf(angle),y=n.cross(x);
   V light={};
   for(V q:seq){
    V d=x*q.x+y*q.y+n*q.z;
    RTCRayHit h;h.ray=ray(p,d);h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&h);
    if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID){
     if(!pass && aperture(p,d))light=light+(d.y>0?V{1.74f,2.28f,3.16f}:V{.98f,1.01f,.78f});
    }else{
     auto t=f[h.hit.primID];
     if(pass==0){
      V normal=V{h.hit.Ng_x,h.hit.Ng_y,h.hit.Ng_z}.unit();
      float k=normal.dot(sun);
      if(k>0 && normal.dot(d)<0 && aperture(p+d*h.ray.tfar,sun) && clear(p+d*h.ray.tfar+normal*.002f,sun))
        light=light+v[t.a].c*beam*(k*transmission(p+d*h.ray.tfar));
     }else{
      float a=h.hit.u,b=h.hit.v;
      light=light+(old[t.a]*(1-a-b)+old[t.b]*a+old[t.c]*b)*v[t.a].c;
     }
    }
   }
   work[i]=light*(1.f/samples);
  }
  // Local spatial filter restricted to connected surfaces, preserving normal discontinuities.
  auto& sum=old;
  for(int k=0;k<3;k++){
   if(dorm && !pass && k==2)
    for(unsigned i=0;i<N;i++)work[i]=work[i]+energy[i];
   fill(sum.begin(),sum.end(),V{});fill(weight.begin(),weight.end(),0);
   auto connect=[&](unsigned a,unsigned b){
    V d=v[a].p-v[b].p;
    float w=clamp((v[a].n.dot(v[b].n)-.78f)*5,0.f,1.f)/(1+780*d.dot(d));
    sum[a]=sum[a]+work[b]*w;sum[b]=sum[b]+work[a]*w;
    weight[a]+=w;weight[b]+=w;
   };
   for(auto t:f){connect(t.a,t.b);connect(t.b,t.c);connect(t.c,t.a);}
   for(int i=0;i<(int)N;i++)work[i]=(work[i]*2+sum[i])*(1/(2+weight[i]));
  }
  for(int i=0;i<(int)N;i++){
   // The dorm filters its lamp light with the first bounce, so work already holds it.
   energy[i]=dorm&&!pass?work[i]:energy[i]+work[i];
   old[i]=pass?work[i]:energy[i];
  }
  checkpoint.save(pass+1);
  fprintf(stderr,"pass %d %.2f\n",pass,omp_get_wtime()-t0);
 }
 auto out=fopen(dorm?"tools/dorm-gi.bin":"tools/gi.bin","wb");
 if(!out)return 5;
 for(V c:energy){
  c=c+V{.009,.008,.008};
  for(float q:{c.x,c.y,c.z})fputc(clamp(int(sqrtf(q)*165+.5f),0,255),out);
 }
 fclose(out);
}
