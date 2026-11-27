let fail = false,
  reverseDelay = 0,
  detailsDelay = 0;
const address = {
  formatted: '12 City Road, Abuja, Nigeria',
  street: '12 City Road',
  city: 'Abuja',
  state: 'Federal Capital Territory',
  postcode: '900001',
  country: 'Nigeria',
  lat: 9.0765,
  lon: 7.3986,
};
const sdk = `(() => {
 class Map { constructor(element) { this.element=element; this.events={}; element.style.cssText='background:repeating-linear-gradient(25deg,#e3eadb,#e3eadb 40px,#f8f5e9 42px,#f8f5e9 50px);display:grid;place-content:center;gap:12px'; const button=document.createElement('button'); button.textContent='Select map location'; button.type='button'; button.onclick=()=>this.events.click?.({latLng:{lat:()=>9.08,lng:()=>7.41}}); element.appendChild(button); } addListener(event,callback){this.events[event]=callback;return{remove:()=>delete this.events[event]};} panTo(){} setZoom(){} }
 class Marker { constructor(options){this.position=options.position;this.events={};this.button=document.createElement('button');this.button.type='button';this.button.textContent='Move delivery pin';this.button.onclick=()=>{this.position={lat:9.09,lng:7.42};this.events.dragend?.();};this.map=options.map;} set map(value){this.currentMap=value;if(value)value.element.appendChild(this.button);else this.button.remove();} get map(){return this.currentMap;} addListener(event,callback){this.events[event]=callback;return{remove:()=>delete this.events[event]};} }
 window.google={maps:{Map,marker:{AdvancedMarkerElement:Marker}}}; window.__wynMapsReady();
})();`;
export async function deliveryFixture(request, response, url) {
  if (url.pathname === '/test/delivery') {
    if (url.searchParams.has('reset')) {
      fail = false;
      reverseDelay = 0;
      detailsDelay = 0;
    }
    if (url.searchParams.has('fail'))
      fail = url.searchParams.get('fail') === '1';
    if (url.searchParams.has('detailsDelay'))
      detailsDelay = Number(url.searchParams.get('detailsDelay'));
    if (url.searchParams.has('reverseDelay'))
      reverseDelay = Number(url.searchParams.get('reverseDelay'));
    response.end('ok');
    return true;
  }
  if (
    !url.pathname.startsWith('/api/places/') &&
    url.pathname !== '/api/shipping/lgas'
  )
    return false;
  if (fail) {
    response.writeHead(503).end();
    return true;
  }
  if (url.pathname.endsWith('/maps-script')) {
    response
      .writeHead(200, { 'Content-Type': 'application/javascript' })
      .end(sdk);
    return true;
  }
  let data;
  if (url.pathname.endsWith('/lgas'))
    data =
      url.searchParams.get('state') === 'Lagos'
        ? ['Eti-Osa', 'Ikeja']
        : ['Abaji', 'Bwari', 'Municipal Area Council'];
  else if (url.pathname.endsWith('/autocomplete'))
    data = [
      {
        place_id: 'city-road',
        description: address.formatted,
        structured_formatting: {
          main_text: '12 City Road',
          secondary_text: 'Abuja, Nigeria',
        },
      },
    ];
  else if (url.pathname.endsWith('/details')) {
    if (detailsDelay)
      await new Promise((resolve) => setTimeout(resolve, detailsDelay));
    data = address;
  } else {
    if (reverseDelay)
      await new Promise((resolve) => setTimeout(resolve, reverseDelay));
    data = {
      ...address,
      formatted: '14 Lake Road, Abuja, Nigeria',
      street: '14 Lake Road',
      lat: Number(url.searchParams.get('lat')),
      lon: Number(url.searchParams.get('lon')),
    };
  }
  response
    .writeHead(200, { 'Content-Type': 'application/json' })
    .end(JSON.stringify({ success: true, data }));
  return true;
}
