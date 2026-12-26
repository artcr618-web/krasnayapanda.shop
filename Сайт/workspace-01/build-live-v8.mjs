import {readFileSync,writeFileSync} from 'node:fs';
const pathGuard="if(!/^\\/members\\/basket\\/tcart\\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('kp_preview')!=='7')return;";
const liveGuard="if(!/^\\/members\\/basket\\/tcart\\/?$/.test(location.pathname))return;";
const delivery=readFileSync('T123-delivery-v7.txt','utf8').replace(pathGuard,liveGuard).replaceAll('kpV7','kpLiveV8');
const checkout=readFileSync('T123-checkout-v7.txt','utf8').replace(pathGuard,liveGuard);
for(const source of [delivery,checkout])new Function(source.split('<script>')[1].split('</script>')[0]);
if(delivery.includes("kp_preview")||checkout.includes("kp_preview"))throw Error('preview guard remains');
if(!checkout.includes("order.inert=true")||!checkout.includes("stopImmediatePropagation"))throw Error('order safety guard missing');
writeFileSync('T123-KP-live-v8.txt',delivery+'\n'+checkout);
