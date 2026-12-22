// Share the rain band with Unreal and the local renderer. A dry gap
// returns to clear sky, and manual controls resume outside storm rides.
window.tempestSky=distance=>{
 if(!inRide||view||testRoute||route?.blocks||!Breeze.get()?.storm)return null;
 return Breeze.sample(route,distance).rain>.01?2:0;
};
