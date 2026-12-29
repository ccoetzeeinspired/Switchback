// Reject a stale sidecar before applying a single attribute. Missing tags are zero.
{
 const FString AttrPath=Name+TEXT(".places");
 const int32 Expected=12+Features.Num()*4;
 TArray<uint8> Attr;
 if(At==Raw.Num() && IFileManager::Get().FileSize(*AttrPath)==Expected &&
    FFileHelper::LoadFileToArray(Attr,*AttrPath)&&Attr.Num()==Expected&&
    FMemory::Memcmp(Attr.GetData(),"SBP1",4)==0){
  uint32 CheckMap,CheckTags;
  FMemory::Memcpy(&CheckMap,Attr.GetData()+4,4);
  FMemory::Memcpy(&CheckTags,Attr.GetData()+8,4);
  if(CheckMap==FCrc::MemCrc32(Raw.GetData(),Raw.Num())&&CheckTags==FCrc::MemCrc32(Attr.GetData()+12,Expected-12)){
   int32 Matches=0;
   for(int32 Idx=0;Idx<Features.Num();++Idx){
    const uint8* Values=Attr.GetData()+12+Idx*4;
    auto& Item=Features[Idx];
    if(Item.Road || Values[0]>5 || Values[1]>4 || Values[2]>4 || Values[3]>5)continue;
    Item.UseType=Values[0];Item.RoofType=Values[1];Item.RoofCover=Values[2];Item.WallType=Values[3];
    if(Values[0]|Values[1]|Values[2]|Values[3])++Matches;
   }
   UE_LOG(LogTemp,Display,TEXT("Identity attributes %d of %d"),Matches,Features.Num());
  }else UE_LOG(LogTemp,Warning,TEXT("Ignoring mismatched building attributes"));
 }
}
