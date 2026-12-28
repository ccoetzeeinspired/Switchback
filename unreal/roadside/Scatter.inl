int32 Planted=0;
for(int32 Variety=0;Variety<FieldMeshes.Num();++Variety){
 auto* Batch=FieldMeshes[Variety];
 auto& Poses=Pending->StationPlants.Items[Variety];
 Batch->ClearInstances();
 if(Poses.Num()&&Batch->GetStaticMesh()){
  Batch->AddInstances(Poses,false,true,false);
  Planted+=Poses.Num();
 }
}
UE_LOG(LogTemp,Display,TEXT("Roadside tile %d placed %d culled %d"),Chunk,Planted,Pending->StationPlants.Rejected);
