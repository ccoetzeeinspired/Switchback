module.exports=({overlay})=>{
 const src='Source/Pass/';
 overlay(src+'Road.h','bool Cape=false;',`bool Cape=false;
 TSharedPtr<TArray<uint16>,ESPMode::ThreadSafe> Survey;
 int SurveyCols=0,SurveyRows=0;
 float SurveyW=0,SurveyH=0;
 double SurveyHeight(FVector2D P,double Fallback) const;`);
 overlay(src+'Road.cpp','double FPassRoad::Height(',`double FPassRoad::SurveyHeight(FVector2D P,double Fallback) const {
 if(!Survey)return Fallback;
 const double U=P.X*SurveyCols/SurveyW-.5,VV=P.Y*SurveyRows/SurveyH-.5;
 const double Margin=FMath::Min(FMath::Min(U,VV),FMath::Min(SurveyCols-1-U,SurveyRows-1-VV));
 if(Margin<=0.)return Fallback;
 int I=int(U)+int(VV)*SurveyCols;
 auto H=[&](int J){return double((*Survey)[J]&8191)-512.;};
 const double A=FMath::Lerp(H(I),H(I+1),U-int(U));
 const double B=FMath::Lerp(H(I+SurveyCols),H(I+SurveyCols+1),U-int(U));
 return FMath::Lerp(Fallback,FMath::Lerp(A,B,VV-int(VV)),FMath::Min(1.,Margin));
}
double FPassRoad::Height(`);
 const file=src+'CoastMode.cpp';
 overlay(file,'Data.Num()>192012||Data.Num()%4','Data.Num()>2392028||Data.Num()%2');
 overlay(file,'FMemory::Memcpy(&Course.Length','float NextLength=0;FMemory::Memcpy(&NextLength');
 overlay(file,'Course.Length>=1&&Course.Length<=2000000','NextLength>=1&&NextLength<=2000000');
 overlay(file,'if(Count<2||Count>16000||Data.Num()!=12+12*Count)continue;',`if(Count<2||Count>16000||Kind<0||Kind>3)continue;
   const int Header=12+12*Count;
   if(Kind==3){
    if(Data.Num()<Header+16)continue;
    int NX,NY;float W,H;
    auto Ptr=Data.GetData()+Header;
    FMemory::Memcpy(&NX,Ptr,4);FMemory::Memcpy(&NY,Ptr+4,4);
    FMemory::Memcpy(&W,Ptr+8,4);FMemory::Memcpy(&H,Ptr+12,4);
    if(NX<2||NX>1600||NY<2||NY>1600||NX*NY>1100000||
       !(W>=1&&W<=225000&&H>=1&&H<=225000)||Data.Num()!=Header+16+2*NX*NY)continue;
    Course.Survey=MakeShared<TArray<uint16>,ESPMode::ThreadSafe>();
    Course.Survey->SetNumUninitialized(NX*NY);
    FMemory::Memcpy(Course.Survey->GetData(),Ptr+16,2*NX*NY);
    Course.SurveyCols=NX;Course.SurveyRows=NY;Course.SurveyW=W;Course.SurveyH=H;
   }else{
    if(Data.Num()!=Header)continue;
    Course.Survey.Reset();
   }
   Course.Length=NextLength;`);
};
