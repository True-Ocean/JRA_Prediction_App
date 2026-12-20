const assert = require('node:assert/strict');
const { parse } = require('./tfjv.js');

function record(type, length, values) {
    const b = Buffer.alloc(length, 0x20);
    b.write(type, 0, 'ascii');
    for (const [offset, value] of values) b.write(value, offset, 'ascii');
    return Buffer.concat([b, Buffer.from('\r\n')]);
}
const key = '2026122009050611';
const ra = record('RA', 890, [[2,'2'],[3,'20261219'],[11,key],[32,'Test'],[614,'A'],[616,'11'],[618,'N41'],[621,'3'],[634,'999'],[697,'1600'],[705,'18'],[881,'05']]);
const makeEntry = (n, status = '0', version = '2') => record('SE',157,[[2,version],[3,'20261219'],[11,key],[27,'1'],[28,String(n).padStart(2,'0')],[40,'Horse'+n],[78,'1'],[82,'02'],[122,'Jockey'],[147,status]]);
const entries = Buffer.concat([1,2,3,4,5].map(n => makeEntry(n, n === 3 ? '1' : '0')));
const races = parse(ra, entries);
assert.equal(races.length, 1);
assert.equal(races[0].venue, '阪神');
assert.equal(races[0].distance, '1600');
assert.equal(races[0].sexRestriction, '牡・牝');
for (const [code, expected] of [['A11','牡'],['N31','牡・セ'],['023','牝'],['003','']]) {
    const altered = Buffer.from(ra);
    altered.write(code, 618, 'ascii');
    assert.equal(parse(altered, entries)[0].sexRestriction, expected);
}
const femaleRace = Buffer.from(ra);
femaleRace.write('023', 618, 'ascii');
assert.equal(parse(femaleRace, entries)[0].ageLimit, '2歳 牝');
assert.equal(races[0].horses[2].scratched, true);
assert.equal(races[0].horses[0].info, '牡2');
assert.equal(parse(ra, Buffer.concat([makeEntry(1),makeEntry(2)])).length, 0);
assert.equal(parse(ra, Buffer.concat([makeEntry(1,'0','1'),makeEntry(2),makeEntry(3),makeEntry(4),makeEntry(5)])).length, 0);
assert.throws(() => parse(ra.subarray(0, 30), entries));
console.log('TFJV parser tests passed');
