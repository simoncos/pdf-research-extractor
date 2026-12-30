import test from 'node:test';
import assert from 'node:assert/strict';
import { proofSchema } from './proof-schema.mjs';
import { proofPages } from './proof-pages.mjs';
import { proofHeader } from './proof-header.mjs';
import { proofContinue } from './proof-continue.mjs';
import { proofUnits } from './proof-units.mjs';
import { proofSplit } from './proof-split.mjs';
import { proofIssues } from './proof-issues.mjs';
import { proofExport } from './proof-export.mjs';

import {extraction} from './demo.mjs';
test('page identities and grouping preserve the original rows',()=>{
 const tables=extraction.tables.map(t=>({doc:'sample',id:'t'+t.table_number,page:t.page,header:t.data[0],rows:t.data.slice(1)}));
 assert.equal(proofPages(tables.map(t=>({...t,rows:t.rows.length})),'sample','t2',1).page,5);
 assert.equal(proofContinue(tables[0],tables[1]).matching,3);
 const start=[[['t1'],['t2']]],joined=proofSplit(start,'t1','t2','join');
 assert.deepEqual(joined.at(-1),[['t1','t2']]);
 assert.deepEqual(proofSplit(joined,'t1','t2','undo'),start);
 assert.equal(extraction.tables[0].data[1][1],'0');
});
