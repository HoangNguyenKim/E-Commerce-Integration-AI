const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync('js/initialization.js','utf8');
const match = source.match(/let products\s*=\s*(\[[\s\S]*?\])\s*;?\s*localStorage\.setItem\('products'/);
if (!match) throw new Error('Không tìm thấy dữ liệu sản phẩm gốc');
const products=vm.runInNewContext('('+match[1]+')',Object.create(null),{timeout:1000});
fs.writeFileSync('backend/catalog.json',JSON.stringify(products,null,2),'utf8');
console.log(JSON.stringify({products:products.length,categories:[...new Set(products.map(p=>p.category))]}));
