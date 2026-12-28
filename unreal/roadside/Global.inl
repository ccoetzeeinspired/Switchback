const FVector RsA0=Point(I,0,0),RsB0=Point(I+2,0,0);
const FVector RsS0=Point(I,S,0)-RsA0,RsS1=Point(I+2,S,0)-RsB0;
auto Local=[&](double X0,double R0,double Z0){
 return FMath::Lerp(RsA0+RsS0*R0,RsB0+RsS1*R0,X0*.5)+FVector(0,0,Z0*100.);
};
auto RsSlope=[&](double D0){
 if(!Survey||Path.Num()<2||D0<0||D0>Length)return 0.;
 const FVector2D P0=FVector2D(Point(D0,37*S,0))*.01;
 const FVector2D P1=FVector2D(Point(D0,-37*S,0))*.01;
 return .5*(SurveyHeight(P0,Height(D0))-SurveyHeight(P1,Height(D0)));
};
const double RsBank=RsSlope(I),RsNext=RsSlope(I+2.);
const FVector RsSample=Local(1,13.,0.)*.01;
int RsCover=-1;
if(Survey&&RsSample.X>=0&&RsSample.Y>=0&&RsSample.X<SurveyW&&RsSample.Y<SurveyH){
 const int RsX=FMath::Clamp(int(RsSample.X*SurveyCols/SurveyW),0,SurveyCols-1);
 const int RsY=FMath::Clamp(int(RsSample.Y*SurveyRows/SurveyH),0,SurveyRows-1);
 RsCover=(*Survey)[RsY*SurveyCols+RsX]>>13;
}
FShoulderSite RsSite=FShoulderSite::At(RsCover,RsBank,RsNext,Height(I),false,false,false,
 Mapped.Bridge(),Mapped.Gravel(),Developed&&!Arterial);
if(RsSpace<7.42)RsSite.Retain=false;
if(RsSpace<11.)RsSite.Paved=false;
const bool RsWarm=false,RsCrowd=false,RsTree=false;
#include "Shoulder.inl"
