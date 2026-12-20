import {readFileSync,writeFileSync} from 'node:fs';
const delivery=readFileSync('T123-delivery-v5.txt','utf8')
  .replace("get('kp_preview')!=='5'","get('kp_preview')!=='6'")
  .replaceAll('kpV5','kpV6');
const checkout=readFileSync('T123-checkout-v5.txt','utf8').replaceAll("get('kp_preview')!=='5'","get('kp_preview')!=='6'");
for(const source of [delivery,checkout])new Function(source.split('<script>')[1].split('</script>')[0]);
writeFileSync('T123-delivery-v6.txt',delivery);
writeFileSync('T123-checkout-v6.txt',checkout);
writeFileSync('T123-KP-preview-6.txt',delivery+'\n'+checkout);
