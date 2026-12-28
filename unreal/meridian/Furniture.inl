// Station-local road furniture. Anchors are snapped to the route, never used to
// change the centreline. Only the road paint may enter the riding corridor.
const FMeridianRoad& Mapped=AtlasLayer->At(I);
const bool Developed=Mapped.Kind>=1&&Mapped.Kind<=4;
const bool Arterial=Mapped.Kind>=4&&Mapped.Kind<=5;
const bool RoadClose=I>=Start-64&&I<Start+290;
if(I>=0&&I<=Length){
 auto WPos=[&](double X,double Y,double Z){return Point(I+X,Y,Z);};
 auto Deck=[&](double X0,double X1,double Y0,double Y1,double Z,uint32 Dye){
  Quad(WPos(X0,Y0,Z),WPos(X1,Y0,Z),WPos(X1,Y1,Z),WPos(X0,Y1,Z),Dye);
 };
 auto FaceAcross=[&](double X,double A,double B,double Z0,double Z1,uint32 Dye){
  Quad(WPos(X,A,Z0),WPos(X,B,Z0),WPos(X,B,Z1),WPos(X,A,Z1),Dye);
 };
 const bool Marked=Mapped.Crossing||Mapped.Signal||Mapped.Stop;
 SetSurface(7);
 if(Marked){
  if(Mapped.Crossing){
   for(int J=-5;J<=5;J++)Deck(.06,1.96,J*.61-.175,J*.61+.175,.022,0xe7e4d4);
  }
  if(Mapped.Signal||Mapped.Stop)Deck(-1.02,-.69,-3.46,-.14,.022,0xfff8e4);
 }
 if(Arterial&&Mapped.Lanes>=2&&I%12==0){
  Deck(.72,.92,-.145,-.065,.028,0xf6c360);
  Deck(.72,.92,.065,.145,.028,0xf6c360);
 }
 if(RoadClose&&Mapped.Kind&&I%8==0&&!Marked){
  // Local frost joints, cat's eye bases and the raised reflective faces.
  for(int K:{-1,1}){
   const double R=K*3.44;
   SetSurface(0);Deck(.30,.44,R-.065,R+.065,.017,0x3e3c38);
   FaceAcross(.305,R-.048,R+.048,.017,.043,0xffb32d);
   Deck(.305,.43,R-.052,R+.052,.043,0xddc28c);
  }
 }
 SetSurface(0);
 for(int S0:{-1,1}){
  const double PropSide=double(S0);
  const bool Lamp=Mapped.Lamp==S0||((Mapped.Flags&1)&&I%38==0&&S0<0);
  const bool Shelter=Mapped.Bus==S0;
  const bool Signal=Mapped.Signal;
  const bool Sign=Mapped.Stop&&S0<0;
  const bool TreeHere=Mapped.Tree==S0&&RoadClose;
  if(!(Signal||Shelter||Lamp||Sign||TreeHere)||I>Start+540)continue;
  const double Margin=Shelter?6.85:TreeHere?7.65:6.02;
  const FVector Foot=WPos(0,Margin*PropSide,0);
  auto PropAxis=(Point(I+1,0,0)-Point(I-1,0,0)).GetSafeNormal2D()*100.;
  const FVector Away(-PropAxis.Y*PropSide,PropAxis.X*PropSide,0),Rise(0,0,100.);
  // Check all OTHER branches too, e.g. the next leg of a hairpin.
  const double HalfX=Shelter?2.2:TreeHere?1.65:.38;
  const double HalfY=Shelter?1.1:TreeHere?1.6:.48;
  const FVector2D C0(Foot.X*.01,Foot.Y*.01),DX=FVector2D(PropAxis)*(.01*HalfX),DY=FVector2D(Away)*(.01*HalfY);
  const FVector2D Bounds[]={C0-DX-DY,C0+DX-DY,C0+DX+DY,C0-DX+DY};
  if(Corridor&&Corridor->Hits(MakeArrayView(Bounds),C0,4.3))continue;
  auto P0=[&](double X,double Y,double Z){return Foot+PropAxis*X+Away*Y+Rise*Z;};
  auto Box=[&](double X,double Y,double Z,double L,double B,double H,uint32 Tone){
   const FVector P=P0(X-L*.5,Y-B*.5,Z),Q=P+PropAxis*L,R=Q+Away*B,U=P+Away*B,VH=Rise*H;
   Quad(P,Q,Q+VH,P+VH,Tone,.88);
   Quad(Q,R,R+VH,Q+VH,Tone,.74);
   Quad(R,U,U+VH,R+VH,Tone,.70);
   Quad(U,P,P+VH,U+VH,Tone);
   Quad(P+VH,Q+VH,R+VH,U+VH,Tone,1.08);
  };
  if(Signal){
   Box(0,0,-1.,.134,.134,4.7,0xd5a537);Box(0,0,.08,.18,.18,.43,0x3e4241);
   Box(0,-.10,2.09,.19,.46,1.22,0x192427);
   for(int M=0;M<3;M++){
    const double Z=2.33+.37*M;
    const uint32 Lens=M==0?0x34df9e:M==1?0x594528:0x48292a;
    auto Rim=[&](int J){return P0(-.115,-.1+.134*cos(J*PI*.25),Z+.134*sin(J*PI*.25));};
    for(int J=0;J<8;J++){
     const FVector Mid=P0(-.115,-.1,Z);
     Quad(Mid,Rim(J),Rim(J+1),Mid,Lens);
     if(J<4)Quad(Rim(J),Rim(J+1),Rim(J+1)-PropAxis*.14,Rim(J)-PropAxis*.14,0x21282b);
    }
   }
  }else if(Shelter){
   Box(0,0,-.62,4.22,2.,.77,0xb1aca0);
   for(double X:{-1.77,0.,1.77})Box(X,.77,.13,.086,.075,2.32,0x274549);
   Box(0,.866,.63,3.65,.04,1.36,0x719097);
   Box(0,.1,2.41,4.05,1.89,.12,0xe6d7b3);
   Box(0,-.83,2.32,4.06,.085,.23,0x176b72);
   Box(0,.34,.58,2.9,.46,.08,0x9e663e);
   for(double X:{-1.,1.})Box(X,.34,.12,.08,.36,.46,0x334649);
   Box(-1.85,-.65,.12,.085,.082,2.49,0x344d53);
   Box(-1.85,-.65,2.,.095,.57,.58,0x236a94);
   Box(-1.91,-.65,2.1,.03,.36,.32,0xf8f1dd);
   Box(-1.932,-.65,2.22,.02,.29,.133,0x254459);
  }else if(Lamp){
   Box(0,0,-1.35,.112,.112,8.5,0x787e80);
   Box(0,0,0.,.176,.176,1.14,0x595d5f);
   Box(0,-.77,7.07,.09,1.64,.085,0x8d9594);
   Box(0,-1.62,7.0,.43,.78,.14,0x475259);
   Box(0,-1.62,6.98,.36,.66,.026,0xe1e0cf);
  }else if(Sign){
   Box(0,0,-.7,.074,.074,2.88,0x737c7d);
   for(int B=0;B<2;B++){
    auto Oct=[&](int J){const double A=PI*(J+.5)*.25,R=B?.367:.41;return P0(-.06-.01*B,R*cos(A),2.13+R*sin(A));};
    for(int J=0;J<8;J++)Quad(Oct(0),Oct(J),Oct(J+1),Oct(0),B?0xb12d22:0xfff9ed);
   }
  }else{
   Box(0,0,-1.5,.24,.25,5.,0x5a4532);
   for(int J=0;J<9;J++){
    const double R=J*.34;
    const FVector PropCore=P0(cos(J*2.4)*R*.44,sin(J*2.4)*R*.44,3.48+.64*sin(J*1.43));
    for(int L=0;L<6;L++){
     auto Leaf=[&](int A){return PropCore+PropAxis*(1.09*cos(A*PI/3))+Away*(1.08*sin(A*PI/3));};
     Quad(Leaf(L),Leaf(L+1),PropCore+Rise*1.42,PropCore+Rise*1.42,J%2?0x3e6130:0x577a35,.76,1.4);
     Quad(Leaf(L),Leaf(L+1),PropCore-Rise*.92,PropCore-Rise*.92,0x334f2c);
    }
   }
  }
 }
 SetSurface(0);
}
