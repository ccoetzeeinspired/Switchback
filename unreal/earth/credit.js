(() => {
 const box=$('horizon');
 if(!box)return;
 const credits=document.createElement('small');
 credits.style.cssText='grid-column:1/-1;letter-spacing:0;font-size:11px;line-height:1.4';
 credits.textContent='© OpenStreetMap contributors · ODbL · openstreetmap.org/copyright · Modified Copernicus Sentinel data (2021) · ESA WorldCover · CC BY 4.0';
 box.append(credits);
})();
