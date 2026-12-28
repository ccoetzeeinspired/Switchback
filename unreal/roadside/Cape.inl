const bool RsHistoric=SeaLon<18.379&&SeaLon>18.342&&SeaLat> -34.099&&SeaLat< -34.057&&
 (SeaLat< -34.0875||SeaLat> -34.076);
const double RsBank=Bank,RsNext=Bank;
const FShoulderSite RsSite=FShoulderSite::At(Cover,Bank,Bank,From.CenterCm.Z*.01,true,false,
 RsHistoric,Mapped.Bridge(),Mapped.Gravel(),Developed&&!Arterial);
const bool RsWarm=SeaLat< -34.085&&SeaLat> -34.212&&SeaLon>18.419;
const bool RsCrowd=CrowdStation,RsTree=GeoAtlantic&&I%24==0&&Earth->Tri.Num();
#include "Shoulder.inl"
