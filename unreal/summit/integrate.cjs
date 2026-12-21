module.exports=ctx=>{
 const {dest,read,save,overlay}=ctx;
 require('../habitat/integrate.cjs')(ctx);
 require('./coast.cjs')(ctx);
 const src='Source/Pass/';
 for(const file of ['Riders.inl','Gantry.inl'])save(dest+src+file,read('unreal/summit/'+file));
 overlay(src+'Peninsula.inl','const double Wear=', '#include "Gantry.inl"\n const double Wear=');
 // Give the renderer a moving component transform for the bunch. Its
 // translation is rigid. Knees, wheels and rider gaps still deform locally.
 overlay(src+'Riders.inl','FBunchMesh Mesh;',`FBunchMesh Mesh;
 const FVector PelotonOrigin=Point(Station,-1.65,0);
 Riders->SetWorldLocation(PelotonOrigin);`);
 overlay(src+'Riders.inl','Mesh.Draw(Id,','Mesh.Base-=PelotonOrigin;\n  Mesh.Draw(Id,');
 overlay(src+'CoastMode.h','int CameraMode=','int LastShot=-1;\n int CameraMode=');
 overlay(src+'CoastMode.cpp','#include "Camera/CameraActor.h"','#include "Camera/CameraActor.h"\n#include "Camera/PlayerCameraManager.h"');
 overlay(src+'View.inl','View->GetCameraComponent()->SetFieldOfView',`if(LastShot!=CameraMode){
  if(auto* Controller=GetWorld()->GetFirstPlayerController()){
   if(Controller->PlayerCameraManager)Controller->PlayerCameraManager->SetGameCameraCutThisFrame();
  }
  LastShot=CameraMode;
 }
 View->GetCameraComponent()->SetFieldOfView`);
};
