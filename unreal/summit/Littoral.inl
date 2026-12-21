// Evaluate a single tide line for both meshes. The raw terrain mask has
// ten-metre square pixels, which otherwise leave a staircase of rock at sea.
auto Littoral=[&](FVector2D XY,int* Kind=nullptr){
 const double Z0=Ground(XY,Kind);
 if(Z0>35.)return Z0;
 const double GridX=XY.X*Cols/Width-.5,GridY=XY.Y*Rows/Depth-.5;
 if(GridX<1.||GridY<1.||GridX>=Cols-2||GridY>=Rows-2)return Z0;
 const int IX=int(GridX),IY=int(GridY);
 // Convolve a 1:2:1 tent on each axis with bilinear interpolation.
 const double AX=GridX-IX,AY=GridY-IY;
 const double WX[]={1.-AX,2.-AX,1.+AX,AX};
 const double WY[]={1.-AY,2.-AY,1.+AY,AY};
 double LandWeight=0.,HeightSum=0.;
 for(int DY=0;DY<4;DY++){
  const uint16* Samples=Grid->GetData()+((IY+DY-1)*Cols+IX-1);
  for(int DX=0;DX<4;DX++){
   const uint16 Sample=Samples[DX];
   if((Sample>>13)==4)continue;
   const double Weight=.0625*WX[DX]*WY[DY];
   LandWeight+=Weight;
   HeightSum+=Weight*FMath::Max(.5,double(Sample&8191)-512.);
  }
 }
 if(LandWeight<=.001)return -2.;
 if(LandWeight>=.999)return Z0;
 // Keep the dry-side slope, but use a common waterline on the seaward side.
 const double Shore=-.55+4.6*(LandWeight-.5);
 const double W=FMath::Clamp((LandWeight-.48)/.52,0.,1.);
 return FMath::Lerp(Shore,FMath::Lerp(HeightSum/LandWeight,Z0,W),W*W);
};
