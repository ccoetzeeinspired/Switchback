module.exports=({overlay})=>{
 const src='Source/Pass/CoastMode.';
 overlay(src+'h','uint32 Kit=0','int BikeModel=2;\n uint32 Kit=0');
 overlay(src+'cpp','Kit=FMath::Min(5u,P.Jersey);','Kit=FMath::Min(5u,P.Jersey&255u);BikeModel=int(FMath::Min(2u,P.Jersey>>8));');
};
