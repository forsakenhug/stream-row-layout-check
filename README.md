# Stream Row Layout Check

Check that a vertical message list still has its rows in order, without overlap, **after a streamed update makes an earlier row taller**. A screenshot taken before the update can pass while a virtualizer is still positioning the following rows at their old offsets.

The browser module works on one sample at a time and reports overlaps, inverted positions, missing expected rows and duplicate rendered keys. In an app test, sample once before the update, then again after the app’s normal layout update, and again on reopening history. Use test IDs, not message contents.

```js
import { checkRows } from './stream-row-layout-check.mjs';
// Test DOM: a data-transcript-row attribute on each message's outer layout box.
const issues = checkRows(document.querySelector('[data-transcript]'), ['one', 'two', 'three']);
if (issues.length) throw new Error(JSON.stringify(issues));
```

Supply the visible or rendered subset you actually expect in that sample, in chronological order. Use a separate root for each vertical column. The check measures boxes, not painted glyphs, and does not predict app state, virtualization latency or the correct scroll position. By default, displacement of at most 0.5 CSS pixels is tolerated. Positive-area rows outside the viewport can still be measured; split the sample if the list virtualizes disjoint groups.

Run the synthetic browser fixture with `node verify.mjs` after making Playwright and Chromium available. To use installed Edge, set `BROWSER_CHANNEL=msedge`. Set `PLAYWRIGHT_MODULE` only if Playwright is installed outside this folder. The fixture emulates a stale offset and then repositions subsequent rows; it does not run Seira or identify the cause in that application.
