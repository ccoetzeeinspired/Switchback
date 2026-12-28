Course.AtlasLayer=MakeShared<FMeridianMap,ESPMode::ThreadSafe>();
   FString AssetStem;
   if(Course.Cape)AssetStem=TEXT("cape");
   else if(Kind==3&&Data.Num()==Header+16+2*Course.SurveyCols*Course.SurveyRows+32){
    for(int PropI=Data.Num()-32;PropI<Data.Num();PropI++){
     const uint8 Byte=Data[PropI];
     if(!((Byte>=48&&Byte<=57)||(Byte>=97&&Byte<=102))){AssetStem.Reset();break;}
     AssetStem.AppendChar(TCHAR(Byte));
    }
   }
   if(!AssetStem.IsEmpty()){
    auto& Layer=*Course.AtlasLayer;
    if(Kind==3){
     Layer.Width=Course.SurveyW;Layer.Depth=Course.SurveyH;
     Layer.LoadHills(DataRoot/(AssetStem+TEXT(".hgt")));
     Layer.Blocks.LoadStreets(DataRoot/(AssetStem+TEXT(".blocks")));
     Layer.LoadColour(DataRoot/(AssetStem+TEXT(".rgb")));
    }
    Layer.Match(DataRoot/(AssetStem+TEXT(".ways")),Course.Length,[this](double D){return Course.Center(D);});
    UE_LOG(LogTemp,Display,TEXT("Meridian imagery %dx%d, coverage %d"),Layer.W,Layer.H,Layer.Way.Num());
   }
