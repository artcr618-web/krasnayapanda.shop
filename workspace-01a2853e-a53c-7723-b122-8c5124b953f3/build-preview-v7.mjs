import {readFileSync,writeFileSync} from 'node:fs';
const delivery=readFileSync('T123-delivery-v6.txt','utf8')
  .replace("get('kp_preview')!=='6'","get('kp_preview')!=='7'")
  .replaceAll('kpV6','kpV7');
const checkout=readFileSync('T123-checkout-v6.txt','utf8').replace("get('kp_preview')!=='6'","get('kp_preview')!=='7'");
for(const source of [delivery,checkout])new Function(source.split('<script>')[1].split('</script>')[0]);
writeFileSync('T123-delivery-v7.txt',delivery);
writeFileSync('T123-checkout-v7.txt',checkout);
writeFileSync('T123-KP-preview-7.txt',delivery+'\n'+checkout);
