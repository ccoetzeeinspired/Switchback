// Give individual frontages their own architectural rhythm. These additions
// stay inside the previous balcony and awning projection of 1.38 metres.
if(LsStyle==2||LsStyle==3){
 for(int LsBay=0;LsBay<Bays;LsBay++){
  const double LsX=Step*(LsBay+.5);
  const double LsHead=FMath::Min(double(B.Size)-.5,43.);
  const double LsR=LsStyle==2?.32:.18;
  if(LsHead>3.45){
   Face(LsX-.061,LsX+.061,LsR,3.04,LsHead,Trim);
   for(double LsSign:{-1.,1.}){
    const double LsEdge=LsX+.061*LsSign;
    Quad(BayPoint(LsEdge,0,3.04),BayPoint(LsEdge,LsR,3.04),BayPoint(LsEdge,LsR,LsHead),BayPoint(LsEdge,0,LsHead),Trim,.77);
   }
  }
 }
}
for(int LsBay=0;LsBay<Bays;LsBay++){
 const double LsShop=Step*LsBay;
 Face(LsShop+.23,LsShop+Step+.07,.075,.11,.36,0x414c4b);
 Face(LsShop+.23,LsShop+Step+.07,.083,2.27,2.32,0x606667);
 Face(LsShop+Step*.6,LsShop+Step*.6+.067,.085,.35,2.26,0x474947);
 if((LsBay+ID)%4==1&&Step>2.){
  Face(LsShop+.44,LsShop+1.45,.13,.14,2.32,0x1a2d37);
  Face(LsShop+1.32,LsShop+1.36,.15,.95,1.54,0xeecf94);
  Face(LsShop+.44,LsShop+1.45,.15,2.21,2.25,0x708384);
 }
}
