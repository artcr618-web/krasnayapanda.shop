const fs=require('node:fs');
const src=fs.readFileSync('../pvz-check/index.js','utf8');
const first=src.indexOf('const bounds');
const ya=src.indexOf('async function yandex');
const oz=src.indexOf('async function ozon');
const end=src.indexOf('exports.handler');
if(!(first>0&&ya>first&&oz>ya&&end>oz))throw Error('check source');
fs.writeFileSync('points.js',"'use strict';\n"+src.slice(first,ya)+src.slice(oz,end)+'module.exports={ozon,probe,readPoints};\n');
