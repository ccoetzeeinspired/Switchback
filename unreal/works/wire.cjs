module.exports=({overlay})=>{
 const src='Source/Pass/CoastMode.';
 overlay(src+'h','int BikeModel=2;', 'int BikeModel=2, WheelModel=2, BarModel=2;');
 overlay(src+'cpp','BikeModel=int(FMath::Min(2u,P.Jersey>>8));',`const int BuildCode=int(FMath::Min(26u,P.Jersey>>8));
  BikeModel=BuildCode%3;WheelModel=(BuildCode/3)%3;BarModel=BuildCode/9;`);
};
