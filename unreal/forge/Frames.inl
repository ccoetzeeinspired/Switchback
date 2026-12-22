// Fixed crank, bar, saddle and hubs. Swept sections change the profiles
   // and the load paths without changing the fit or leg solver.
   const V3 HeadBase(.422,0,.737);
   const V3 DownJoint(.411,0,.776);
   const V3 Bridge=FMath::Lerp(Crank,Top,(Build.StayHeight-Crank.Z)/(Top.Z-Crank.Z));
   const V3 Across(0,1,0);
   auto Form=[&](V3 From,V3 To,double RootDepth,double TipDepth,double HalfWidth,uint32 Dye){
    const V3 Axis=(To-From).GetSafeNormal();
    const V3 Perp=V3::CrossProduct(Axis,Across).GetSafeNormal();
    const V3 Lateral=V3::CrossProduct(Perp,Axis);
    const int Count=Close?10:5,FirstRing=Vert.Num();
    for(int End=0;End<2;End++){
     const double Radius=End?TipDepth:RootDepth;
     for(int J=0;J<Count;J++){
      const double A=2.*PI*J/Count;
      const V3 Norm=(Perp*(cos(A)*HalfWidth)+Lateral*(sin(A)*Radius)).GetSafeNormal();
      Add((End?To:From)+Perp*(Radius*cos(A))+Lateral*(HalfWidth*sin(A)),Dye,Shade(Norm),Norm);
     }
    }
    Join(FirstRing,FirstRing+Count,Count);
   };
   // Raked blades up to a single crown, asymmetric chainstay height, and a
   // contrasting band just above each dropout. The brake turns with the wheel.
   for(double Side:{-1.,1.}){
    const V3 RearAxle=Back+Across*(.063*Side);
    const V3 Drop=SteerPoint(Front+Across*(.052*Side));
    const V3 Crown=HeadBase+Across*(.021*Side);
    const V3 Knee=SteerPoint(Front+V3(Series==2?-.105:-.089,.047*Side,.288));
    const V3 Heel=FMath::Lerp(Drop,Knee,.27);
    Form(Drop,Heel,.009,.012,.009,Livery);
    Form(Heel,Knee,.012,Build.ForkDepth,.010,Paint);
    Form(Knee,Crown,Build.ForkDepth,Build.ForkDepth*1.25,.011,Paint);
    const V3 StayTop=Bridge+Across*(.015*Side);
    const V3 StayElbow=FMath::Lerp(RearAxle,StayTop,.68)+V3(-.011,.012*Side,.013);
    Form(RearAxle,StayElbow,.008,.010,.007,Paint);
    Form(StayElbow,StayTop,.010,Series==0?.021:.012,.008,Livery);
    const V3 ChainBend=RearAxle+V3(.232,-.011*Side,Side>0?-.043:-.026);
    Form(RearAxle,ChainBend,.010,.016,.010,Carbon);
    Form(ChainBend,Crank+Across*(.035*Side),.016,.022,.010,Paint);
    if(Close){
     Rod(RearAxle,RearAxle+Across*(.006*Side),.011,.009,0x838b95);
     Rod(Drop,Drop+Across*(.006*Side),.011,.009,0x838b95);
    }
   }
   Form(Crank,Top,Build.PostDepth+.008,Build.PostDepth+.003,.019,Paint);
   Form(Top,Seat,Build.PostDepth,Build.PostDepth*.86,.013,Carbon);
   Form(Top,Stem,Build.TopDepth*.77,Build.TopDepth,.016,Paint);
   Form(HeadBase,Stem,.033,.027,.030,Paint);
   Form(Stem,Stem+V3(-.004,0,.016),.025,.023,.025,Livery);
   if(Close){
    const V3 Tube=DownJoint-Crank;
    const V3 Spine=V3(-Tube.Z,0,Tube.X).GetSafeNormal();
    const int FirstTube=Vert.Num();
    auto RingAt=[&](double U,double Radius,uint32 Hue){
     const int K=Vert.Num();
     for(int J=0;J<12;J++){
      const double A=PI*J/6.;
      const double Edge=Series==0?1.-.32*cos(A):1.;
      const V3 Norm=(Spine*(cos(A)*Build.BladeWidth)+Across*(Radius*sin(A))).GetSafeNormal();
      Add(Crank+Tube*U+Spine*(Radius*cos(A))+Across*(Build.BladeWidth*Edge*sin(A)),Hue,Shade(Norm),Norm);
     }
     if(K>FirstTube)Join(K-12,K,12);
    };
    const double DepthScale=Build.BladeDepth;
    RingAt(0.,DepthScale*.74,Carbon);
    RingAt(.14,DepthScale*1.08,Carbon);
    RingAt(.15,DepthScale*1.08,Paint);
    RingAt(.61,DepthScale,Paint);
    RingAt(.62,DepthScale,Livery);
    RingAt(Series==0?.86:.68,DepthScale*.94,Livery);
    RingAt(Series==0?.87:.69,DepthScale*.94,Paint);
    RingAt(1.,DepthScale*.81,Paint);
    // Paired stencil bars, shaped like the V, peaked A or twin rails.
    for(double Side:{-1.,1.}){
     const V3 Centre=Crank+Tube*.43+Across*((Build.BladeWidth+.001)*Side);
     const V3 Step=Tube.GetSafeNormal()*.034;
     const V3 Mark=Spine*(DepthScale*.54);
     const V3 Apex=Centre+(Series==0?-Mark:Mark);
     const V3 Foot=Centre-(Series==0?-Mark:Mark);
     Rod(Foot-Step,Apex-(Series==2?Step:V3::ZeroVector),.004,.004,Livery);
     Rod(Foot+Step,Apex+(Series==2?Step:V3::ZeroVector),.004,.004,Livery);
    }
    Form(Top,FMath::Lerp(Top,Seat,.067),Build.PostDepth+.004,Build.PostDepth+.004,.020,Livery);
    Oval(SteerPoint(Front+V3(-.026,-.042,.068)),V3(.027,.015,.019),Carbon,.33);
    Oval(Back+V3(.068,-.043,-.013),V3(.025,.017,.020),Carbon,-.15);
    Rod(HeadBase+V3(.028,0,.005),Stem+V3(.026,0,-.014),.007,.005,Livery);
   }else Form(Crank,DownJoint,Build.BladeDepth,Build.BladeDepth*.82,Build.BladeWidth,Paint);
