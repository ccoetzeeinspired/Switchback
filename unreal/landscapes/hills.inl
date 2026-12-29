// The photograph is the colour guide. Blend the four nearest source
// texels so terrain stability is independent of the resampling grid.
const auto& LsPhoto=Earth->RGB;
const int LsIndex=LsRelief(Side,36,[&](int Key0){return Cells[Key0].Vertex;},[&](int Key0){
 const auto& Site=Cells[Key0];
 const double U=FMath::Clamp(Site.Vertex.X*.01*Cols/Width-.5,0.,Cols-1.001);
 const double W=FMath::Clamp(Site.Vertex.Y*.01*Rows/Depth-.5,0.,Rows-1.001);
 const int Col=int(U),Row=int(W);
 auto LsChannel=[&](int Slot){
  double Value=(LandTones[Site.Cover]>>(16-Slot*8))&255;
  if(LsPhoto.Num()>=3*Rows*Cols){
   const int L=3*(Row*Cols+Col)+Slot,R=L+3*Cols;
   const double A=LsPhoto[L]+(LsPhoto[L+3]-LsPhoto[L])*(U-Col);
   const double B=LsPhoto[R]+(LsPhoto[R+3]-LsPhoto[R])*(U-Col);
   Value=A+(B-A)*(W-Row);
  }
  return uint8(Value*Value/255.+.5);
 };
 return FColor(LsChannel(0),LsChannel(1),LsChannel(2));
});
for(int J=0;J<Side-1;J++)for(int I=0;I<Side-1;I++){
 const int K=J*Side+I;
 if(Cells[K].Vertex.Z< -90.&&Cells[K+1].Vertex.Z< -90.&&Cells[K+Side].Vertex.Z< -90.&&Cells[K+Side+1].Vertex.Z< -90.)continue;
 LsFace(LsIndex+K,Side);
}
