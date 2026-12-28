// Both geographic paths use the same deck. Keep the rider line at Z=0.
// UV0.x >= 64 stores metres along this 1024 m window. Each segment owns
// all four endpoints, so a wrap never interpolates backwards. All endpoint
// values are exact even on a half-float vertex buffer. UV0.y is signed offset.
const uint32 PavingTag=Mapped.Gravel()?0x0000ff:Arterial?0xff0000:Developed?0x00ff00:0;
auto CourseStrip=[&](double A,double B){
 SetSurface(64+(I&1023));
 Strip(A,B,Camber(A),Camber(B),PavingTag);
 const int32 FirstPaved=UV.Num()-4;
 UV[FirstPaved+1].X+=2.;
 UV[FirstPaved+2].X+=2.;
};
CourseStrip(-3.94,-.18);
CourseStrip(-.18,.18);
CourseStrip(.18,3.94);
if(!Mapped.Gravel()){
 SetSurface(26);
 if(I%6==0)Strip(-.063,.063,Camber(0)+.009,Camber(0)+.009,0xf6f2e5);
 SetSurface(25);
 for(int Verge:{-1,1}){
  const double PaintIn=3.53*Verge,PaintOut=3.66*Verge;
  Strip(PaintIn,PaintOut,Camber(PaintIn)+.009,Camber(PaintOut)+.009,Cape?0xffbc3b:0xfff9e8);
 }
}
SetSurface(0);
