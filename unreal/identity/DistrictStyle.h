#pragma once
#include <cmath>
#include <cstdint>

// Pure inputs so streaming order, camera, start and direction cannot re-roll a street.
struct FLocalStyle {
 enum class Area { Ordinary, City, Atlantic, FalseBay, Garden, Mountain };
 Area Zone=Area::Ordinary;
 bool Home=false,Shop=false,Workshop=false;
 unsigned Seed=0,Wall=0,Trim=0,Roof=0;
 int Cover=0,Form=1,Glazing=0,Tree=0;
 double Rise=0;
 static unsigned Key(double X,double Y){
  auto A=static_cast<uint32_t>(static_cast<int64_t>(std::round(X*4)));
  auto B=static_cast<uint32_t>(static_cast<int64_t>(std::round(Y*4)));
  uint32_t H=(A*73856093u)^(B*19349663u);
  H=(H^(H>>16))*0x7feb352du; H=(H^(H>>15))*0x846ca68bu;
  return H^(H>>16);
 }
 static Area Locate(bool Cape,double Lon,double Lat,double Z){
  if(!Cape)return Z>950?Area::Mountain:Area::Ordinary;
  if(Lat> -33.935 && Lon>18.411 && Lon<18.45)return Area::City;
  if(Lon<18.412 && Lat> -34.02)return Area::Atlantic;
  if(Lon>18.414 && Lat< -34.085 && Lat> -34.215)return Area::FalseBay;
  return Area::Garden;
 }
 static FLocalStyle Choose(Area District,unsigned Hash,double FloorArea,double ZSize,
                           double SpanM,int Use,int Shape,int Material,int Cladding){
  FLocalStyle S;
  S.Zone=District; S.Seed=Hash;
  const bool Cbd=District==Area::City,Coast=District==Area::Atlantic,Bay=District==Area::FalseBay;
  const bool High=District==Area::Mountain;
  S.Workshop=Use==4;
  S.Home=Use==1 || (Use==0 && !Cbd && FloorArea<395. && ZSize<=8.4);
  S.Shop=Use==3 || (Use==0 && !S.Home && (Cbd||Coast||Bay||ZSize>10.));
  constexpr unsigned Lime[]={0xf5eee1,0xe9dec9,0xe0d2ba,0xf6f3e9,0xe4e1d6,0xd6c4a6};
  constexpr unsigned Harbour[]={0xe7ae75,0x99c0c2,0xf1d399,0xeeeae1,0xdc9985,0xc5d4bc};
  constexpr unsigned Modern[]={0xc9c7bd,0xacc0c6,0xdab898,0xe8e8e5,0xb0b1ac,0xe9e7e0};
  constexpr unsigned Shutters[]={0x26565c,0x436052,0x314b62,0x804639,0x415059};
  constexpr unsigned Walls[]={0,0xa56850,0xc9ad89,0x8099a6,0x795644,0xebe4d8};
  S.Wall=Cladding>=1&&Cladding<=5?Walls[Cladding]:
         (Bay?Harbour:(Cbd||ZSize>12.)?Modern:Lime)[Hash%6];
  S.Trim=High?0x573c2b:Shutters[(Hash/7)%5];
  S.Glazing=Cladding==3?3:S.Home||Use==5?0:Cbd||ZSize>22.?2+int(Hash%2):Coast||Use==2?1:int(Hash%3);
  S.Cover=Material>=1&&Material<=4?Material:High?3:S.Workshop?2:
          (Bay||District==Area::Garden)?(Hash%5<2?1:2):int((Hash/11)%3)+1;
  constexpr unsigned Roofs[]={0x93908a,0xad5e42,0x7c898c,0x505661,0x81694a};
  S.Roof=Roofs[S.Cover];
  S.Form=Shape>=1&&Shape<=4?Shape:S.Home?(High||Bay||Hash%3?2:3):S.Workshop?2:1;
  if(S.Form==1)S.Roof=Roofs[0];
  const double Pitch=S.Cover==4?.51:High?.42:S.Workshop?.103:S.Form==4?.135:.256;
  S.Rise=S.Form==1?0.:std::fmin(High?4.4:3.1,std::fmax(0.,SpanM*Pitch));
  S.Tree=High?18:Bay||Coast?16:District==Area::Garden?(Hash%2?12:14):14;
  return S;
 }
};
