const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync(require.resolve('../public/arcade/stops.js'),'utf8');
function load(localStorage) {
  return vm.runInNewContext(code+'\n;({routes,drawQuestion})',{localStorage});
}

test('arcade has distinct questions and three distinct answers with explanations',()=>{
  const questions=new Set();
  for(const route of load().routes){
    assert.equal(route.length,3);
    for(const [name,reference,pool] of route){
      assert.ok(name && reference && pool.length>=10);
      for(const [question,a,b,c,info] of pool){
        assert.ok(question && a && b && c && info);
        assert.equal(new Set([a,b,c]).size,3);
        assert.ok(!questions.has(question),question);
        questions.add(question);
      }
    }
  }
});

test('question decks survive reloads and avoid repeating across cycles',()=>{
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const {routes}=load(storage);
  for(const [name,,pool] of routes.flat()){
    const draws=Array.from({length:pool.length+1},()=>load(storage).drawQuestion(pool,name));
    assert.equal(new Set(draws.slice(0,-1)).size,pool.length);
    assert.notEqual(draws.at(-1),draws.at(-2));
  }
});

test('arcade rotates questions even without storage',()=>{
  const {routes,drawQuestion}=load();
  const pool=routes[0][0][2];
  assert.equal(new Set(pool.map(()=>drawQuestion(pool,'local'))).size,pool.length);
});
