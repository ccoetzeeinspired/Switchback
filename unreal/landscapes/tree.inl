// Paired meshes share a root, rotation and size even when a tile is rebuilt.
 void Tree(const FApexCorridor* Map, int Wood, FVector Root, double HeightM, double Heading, double Breadth=1.){
  if(Wood<12 || Wood>=Count || (Wood&1) || Trees>=1050)return;
  const double Scale=HeightM/(Wood==18?12.6:10.5);
  const double Wide=Scale*Breadth;
  // Test the entire low crown against every branch of the route. For high
  // canopies, the woody centreline can still lean towards a second bend.
  const double Buffer=FLandscape::CrownRadius(Wood,Scale,Wide);
  if(!Room(Map,Root,2*Buffer)){++Rejected;return;}
  const FTransform Pose(FRotator(0.,Heading,0.),Root,FVector(Wide,Wide,Scale));
  Items[Wood].Add(Pose);
  Items[Wood+1].Add(Pose);
  ++Trees;
 }
