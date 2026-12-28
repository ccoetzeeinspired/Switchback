// Regional optional half-metre heights in an extended local grid.
 FEarthRegion Blocks;
 TArray<int16> ReliefGrid;
 int32 HillsX=0,HillsY=0;
 float Pad=0;
 void LoadHills(const FString& File){
  const int64 Bytes=IFileManager::Get().FileSize(*File);
  TArray<uint8> Blob;
  if(Bytes<20||Bytes>13000012||!FFileHelper::LoadFileToArray(Blob,*File))return;
  int32 X,Y;float M;
  FMemory::Memcpy(&X,Blob.GetData(),4);
  FMemory::Memcpy(&Y,Blob.GetData()+4,4);
  FMemory::Memcpy(&M,Blob.GetData()+8,4);
  if(X<2||Y<2||X>4096||Y>4096||!(M>=0&&M<=16000)||12+X*Y*2!=Blob.Num())return;
  HillsX=X;HillsY=Y;Pad=M;ReliefGrid.SetNumUninitialized(X*Y);
  FMemory::Memcpy(ReliefGrid.GetData(),Blob.GetData()+12,X*Y*2);
  UE_LOG(LogTemp,Display,TEXT("Meridian elevation %dx%d, %.0f m margin"),X,Y,M);
 }
 double Hills(FVector2D P,double Fallback) const{
  if(!HillsX)return Fallback;
  const double X=(P.X+Pad)*HillsX/(Width+2.*Pad)-.5,Y=(P.Y+Pad)*HillsY/(Depth+2.*Pad)-.5;
  if(!(X>=0&&Y>=0&&X<HillsX-1&&Y<HillsY-1))return Fallback;
  const int I=int(Y)*HillsX+int(X);
  const int16* Z=ReliefGrid.GetData()+I;
  if(Z[0]==-32768||Z[1]==-32768||Z[HillsX]==-32768||Z[HillsX+1]==-32768)return Fallback;
  const double A=FMath::Lerp(double(Z[0]),double(Z[1]),X-int(X));
  const double B=FMath::Lerp(double(Z[HillsX]),double(Z[HillsX+1]),X-int(X));
  return FMath::Lerp(A,B,Y-int(Y))*.5;
 }
