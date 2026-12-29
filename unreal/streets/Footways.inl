// Pick the longest uninterrupted part of each world-aligned block.
// An entire stride and turn must fit inside the same run of paving.
for(int Block0=((Begin0+31)/32)*32;Block0+32<=End0;Block0+=32){
 int First0=0,Kind0=0,Span0=0;
 for(int K=Block0;K<Block0+32;){
  const int Type0=Free(K,2)?2:Free(K,1)?1:0;
  const int From0=K;K+=2;
  if(!Type0)continue;
  while(K<Block0+32&&Free(K,Type0))K+=2;
  if(K-From0>Span0){Span0=K-From0;Kind0=Type0;First0=From0;}
 }
 if(Span0<6)continue;
 const uint32 Seed0=SBStreet::Seed(Block0+5,Sign0);
 const bool Esplanade=Kind0==2;
 if(!Esplanade&&Seed0%7==0)continue;
 for(int Path0=0;Path0<(Esplanade&&Seed0%3?2:1);Path0++){
  const double R0=Esplanade?(Path0?11.35:9.48):5.20;
  const double Z0=Esplanade?.16:.137;
  bool Fits=BandOK(First0,Span0,R0,Z0,.67);
  for(int K=First0;Fits&&K<First0+Span0;K+=2)
   Fits=Outside(TilePoint(K,R0,Z0),TilePoint(K+2,R0,Z0),.58);
  if(!Fits){++StreetLife.Rejected;continue;}
  const uint32 Key0=Seed0^uint32(Path0*0x748f3811u);
  FStreetVisit Event;
  Event.Role=Span0<=8?EStreetRole::Wait:
   (Span0>=14&&Key0%(Esplanade?2:5)==0?EStreetRole::Jog:EStreetRole::Walk);
  Event.Index=First0+1;
  Event.Run=Span0-2;
  Event.Key=Key0;Event.Side=Sign0;Event.Offset=R0;Event.Level=Z0;
  StreetLife.Visits.Add(Event);++StreetLife.Walkers;
 }
}
