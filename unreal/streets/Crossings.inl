// Collapse duplicate hits from shared nodes, lane dividers and adjacent
// OSM segments. Keep the longest usable leg of each side road.
int Arms=0;
for(int H0=0;H0<2;H0++){
 int Last=-100;
 for(int J=0;J<Way.Num();J++){
  auto& W0=Way[J];
  if(!W0.Reach[H0])continue;
  if(W0.Bridge()||W0.Gravel()||W0.Kind==5||J<3||J+3>=Way.Num()){
   W0.Reach[H0]=0;continue;
  }
  if(J-Last<9){
   if(Way[Last].Reach[H0]>=W0.Reach[H0]){W0.Reach[H0]=0;continue;}
   Way[Last].Reach[H0]=0;
  }
  Last=J;
 }
 for(int J=0;J<Way.Num();J++)if(Way[J].Reach[H0]){
  Arms++;
  for(int K=J-3;K<=J+3;K++)Way[K].Mouth[H0]=true;
 }
}
UE_LOG(LogTemp,Display,TEXT("Streets mapped approaches %d"),Arms);
