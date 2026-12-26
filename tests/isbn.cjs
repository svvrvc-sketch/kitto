const assert = require('node:assert/strict');
const ts = require('typescript');
const source = {};
function load(name,fetch){
 const mod={};
 const code=ts.transpileModule(require('fs').readFileSync('src/lib/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 new Function('exports','require','fetch',code)(mod,path=>source[path],fetch);
 return mod;
}
source['@/lib/listings']=load('listings');
const reader=source['./reader']=load('reader');
const sample='9789910953323';
assert.equal(reader.isbnCode('ISBN-13: 978–9910–95–332–3'),sample);
assert.equal(reader.isbnCode('9789910953324'),'');
assert.equal(reader.canonicalIsbn('0-306-40615-2'),'9780306406157');
const queue=[];
const {lookupIsbn}=load('isbn-lookup',async()=>{assert.ok(queue.length);const result=queue.shift();return Response.json(result,{status:typeof result==='number'?result:200})});
(async()=>{
 queue.push({['ISBN:'+sample]:{title:'Test',authors:[{name:'Author'}]}});
 assert.equal((await lookupIsbn(sample)).entry.author,'Author');
 const volume=(identifier)=>({items:[{volumeInfo:{title:'Test',industryIdentifiers:[{identifier}]}}]});
 queue.push({},volume('9780306406157'));
 assert.equal((await lookupIsbn(sample)).status,404);
 queue.push(503,volume('0306406152'));
 assert.equal((await lookupIsbn('9780306406157')).entry.source,'Google Books');
 queue.push({},429);
 assert.equal((await lookupIsbn(sample)).status,503);
 queue.push({},{totalItems:0});
 assert.equal((await lookupIsbn(sample)).status,404);
 assert.equal(queue.length,0);
 console.log('PASS checksum, edition, provider fallback, rate limit, miss');
})();
