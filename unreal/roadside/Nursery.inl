int32 ReadySpecies=0;
for(int32 Variety=0;Variety<FFieldPatch::Count;++Variety){
 const FString Label=FString::Printf(TEXT("SM_Field%02d"),Variety);
 const FString AssetName=TEXT("/Game/Pass/Field/")+Label+TEXT(".")+Label;
 UStaticMesh* Model=LoadObject<UStaticMesh>(nullptr,*AssetName);
 if(Model)++ReadySpecies;
 auto* Batch=NewObject<UInstancedStaticMeshComponent>(WorldMesh);
 WorldMesh->AddInstanceComponent(Batch);
 Batch->SetMobility(EComponentMobility::Movable);
 Batch->SetStaticMesh(Model);
 Batch->SetCanEverAffectNavigation(false);
 Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 const bool Pebble=Variety==7||Variety==8;
 const bool Large=Variety==9||Variety==5||Variety==11;
 const int Limit=Large?13200:Pebble?4800:8300;
 Batch->SetCullDistances(Limit*3/4,Limit);
 Batch->SetCastShadow(!Pebble);
 Batch->RegisterComponent();
 FieldMeshes.Add(Batch);
}
UE_LOG(LogTemp,Display,TEXT("Roadside field library %d/%d"),ReadySpecies,FFieldPatch::Count);
