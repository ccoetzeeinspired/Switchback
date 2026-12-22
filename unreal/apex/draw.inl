if(Hero){
    Finish=0;
    for(double Sign:{-1.,1.}){
     const V3 Hood=SteerPoint(V3(.55,Sign*HalfBar,.923));
     const V3 Hook=SteerPoint(V3(.583-ShortDrop*.45,Sign*(HalfBar+.55*EndFlare),.836+.55*ShortDrop));
     const V3 Bend=SteerPoint(V3(.55,Sign*(HalfBar+EndFlare),.786+ShortDrop));
     const V3 End=SteerPoint(V3(.45,Sign*(HalfBar+EndFlare),.782+ShortDrop));
     Rod(Hood,Hook,.021,.017,Carbon);Rod(Hook,Bend,.017,.015,Carbon);
     Rod(Bend,End,.015,.014,Carbon);Oval(Hood,V3(.027,.018,.018),Carbon,.28);
     Rod(Hood,Hook+V3(.022,0,0),.008,.006,Carbon);
     const V3 Pedal=Crank+V3(Sign*.17*cos(Phase),Sign*.109,-Sign*.17*sin(Phase));
     Rod(Crank+V3(0,.079*Sign,0),Pedal-V3(0,.03*Sign,0),.016,.011,Carbon);
     Rod(Pedal-V3(0,.034*Sign,0),Pedal+V3(0,.034*Sign,0),.012,.011,0x414650);
    }
    const uint32* Data=reinterpret_cast<const uint32*>(Clip->GetData());
    const int Count=int(Data[1]),Elements=int(Data[2]),Offset=Vert.Num();
    const uint32* Indices=Data+4+Count;
    const uint8* Dye=Clip->GetData()+16;
    if(Reindex){
     Faces.Reserve(Faces.Num()+Elements);
     for(int J=0;J<Elements;J++)Faces.Add(Offset+int(Indices[J]));
    }
    const int16* Stream=reinterpret_cast<const int16*>(Indices+Elements);
    const double T=Phase*(10./PI);
    const int Frame=FMath::FloorToInt(T);
    const int16* A=Stream+(Frame%20)*Count*6;
    const int16* B=Stream+((Frame+1)%20)*Count*6;
    const int Stride=20*Count*6;
    const double U=T-Frame,V=Standing;
    const double W0=(1-U)*(1-V),W1=U*(1-V),W2=(1-U)*V,W3=U*V;
    for(int J=0;J<Count;J++,A+=6,B+=6,Dye+=4){
     auto Mix=[&](int K){return W0*A[K]+W1*B[K]+W2*A[Stride+K]+W3*B[Stride+K];};
     V3 P(Mix(0)*.0001,Mix(1)*.0001,Mix(2)*.0001);
     V3 N=V3(Mix(3),Mix(4),Mix(5)).GetSafeNormal();
     uint32 RGB=Dye[3]==1?Jersey:Dye[3]==2?Skin:Dye[3]==3?Bib:
      (uint32(Dye[0])<<16)|(uint32(Dye[1])<<8)|Dye[2];
     Finish=Dye[3]==2?4:Dye[3]?1:0;
     Add(P,RGB,Shade(N),N);
    }
    return;
   }
