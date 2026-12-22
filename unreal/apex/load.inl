// A clip is optional. A missing, truncated or incompatible file keeps the classic rider.
 if(!FParse::Param(FCommandLine::Get(),TEXT("ClassicRider"))){
  const FString AssetPath=DataRoot/TEXT("athlete.bin");
  const int64 Bytes=IFileManager::Get().FileSize(*AssetPath);
  bool Valid=false;
  if(Bytes>=16&&Bytes<=64000000&&FFileHelper::LoadFileToArray(Athlete,*AssetPath)&&Athlete.Num()==Bytes){
   const uint32* H=reinterpret_cast<const uint32*>(Athlete.GetData());
   Valid=H[0]==0x30394253u&&H[1]>0&&H[1]<=100000&&H[2]>0&&H[2]<=600000&&H[2]%3==0&&H[3]==20
    &&Bytes==16+484LL*H[1]+4LL*H[2];
   if(Valid)for(uint32 I=0;I<H[2];I++)if(H[4+H[1]+I]>=H[1]){Valid=false;break;}
  }
  if(!Valid)Athlete.Empty();
 }
 UE_LOG(LogTemp,Display,TEXT("Apex motion: %s (%d bytes)"),Athlete.IsEmpty()?TEXT("classic"):TEXT("Genesis"),Athlete.Num());
