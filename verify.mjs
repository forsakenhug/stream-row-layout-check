import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? {channel:process.env.BROWSER_CHANNEL} : {});
try {
  const page = await browser.newPage();
  const code = await readFile(new URL('./stream-row-layout-check.mjs',import.meta.url),'utf8');
  const fixture = (rows, css='') => page.setContent(
    '<style>body{margin:0}.row{box-sizing:border-box;height:24px}'+css+
    '</style><main>'+rows.map(([id,style=''])=>
    '<div class="row" data-transcript-row="'+id+'" style="'+style+'">'+id+'</div>').join('')+
    '</main><script type=module>'+code+'\nwindow.checkRows=checkRows;</script>');
  const inspect = (ids=['a','b','c'], tolerance=0.5) =>
    page.evaluate(({ids,tolerance})=>window.checkRows(document.querySelector('main'),ids,{tolerance}),{ids,tolerance});
  const abs='main{position:relative}.row{position:absolute;width:100%}';
  const rows=[['a','top:0'],['b','top:24px'],['c','top:48px']];
  await fixture(rows,abs);
  await page.waitForFunction(()=>typeof window.checkRows==='function');
  assert.deepEqual(await inspect(),[]);
  await page.locator('[data-transcript-row=a]').evaluate(row=>{row.textContent+=' grows after streaming';row.style.height='47px'});
  assert.deepEqual(await inspect(),[{kind:'overlap',before:'a',after:'b',displaced:23}]);
  await page.locator('[data-transcript-row=b]').evaluate(row=>{row.style.top='47px'});
  await page.locator('[data-transcript-row=c]').evaluate(row=>{row.style.top='71px'});
  assert.deepEqual(await inspect(),[]);
  await page.locator('[data-transcript-row=b]').evaluate(row=>{row.style.top='46.75px'});
  assert.deepEqual(await inspect(),[]);
  assert.equal((await inspect(undefined,0))[0].displaced,0.25);
  await page.locator('[data-transcript-row=b]').evaluate(row=>{row.style.top='-24px'});
  assert.equal((await inspect())[0].kind,'out-of-order');
  await page.locator('[data-transcript-row=b]').evaluate(row=>{row.hidden=true});
  assert.deepEqual(await inspect(),[{kind:'missing',id:'b'}]);
  await page.locator('main').evaluate(el=>el.append(el.firstElementChild.cloneNode(true)));
  assert.deepEqual(await inspect(['a','c']),[{kind:'duplicate',id:'a'}]);
  await assert.rejects(inspect([]),/Expected unique/);
  console.log('PASS: nine actual Edge/Chromium DOM checks; synthetic row growth, not Seira.');
} finally { await browser.close(); }
