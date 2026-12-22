// Offscreen regression fixture runs independently of a live ride.
 if(Course.Corridor&&Chunk==int(Station/128)&&FParse::Param(FCommandLine::Get(),TEXT("AuditClearance"))){
  static int Frames=0;
  if(++Frames==90||Frames==180||Frames==270){
   FScreenshotRequest::RequestScreenshot(DataRoot/FString::Printf(TEXT("road-%d.png"),int32(FMath::RoundToInt(Station))),false,false);
  }
  if(Frames==300)FPlatformMisc::RequestExit(false);
 }
