const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { weekendDates, readDay, sync } = require('./sync_tfjv');

assert.deepEqual(weekendDates(new Date('2026-12-20T01:00:00Z')), ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21']);
assert.deepEqual(weekendDates(new Date('2026-12-31T15:00:00Z')), ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']);
assert.deepEqual(weekendDates(new Date('2026-11-23T01:00:00Z'), true), ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23']);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tfjv-test-'));
try {
    const dir = path.join(tmp, 'DE_DATA', '2026');
    fs.mkdirSync(dir, {recursive: true});
    const key = '2026122009050611';
    function record(type, length, values) {
        const b = Buffer.alloc(length, 0x20);
        b.write(type, 0, 'ascii');
        values.forEach(([offset, value]) => b.write(value, offset, 'ascii'));
        return Buffer.concat([b, Buffer.from('\r\n')]);
    }
    const ra = record('RA', 890, [[2,'2'],[3,'20261219'],[11,key],[32,'Test'],[614,'A'],[616,'11'],[618,'N41'],[621,'3'],[634,'999'],[697,'1600'],[705,'18'],[881,'05']]);
    const entry = n => record('SE',157,[[2,'2'],[3,'20261219'],[11,key],[27,'1'],[28,String(n).padStart(2,'0')],[40,`Horse${n}`],[78,'1'],[82,'02'],[122,'Jockey'],[147,'0']]);
    const dr = path.join(dir, 'DR20261220.DAT'), du = path.join(dir, 'DU20261220.DAT');
    fs.writeFileSync(dr, ra);
    fs.writeFileSync(du, Buffer.concat([1,2,3,4,5].map(entry)));
    const now = new Date(Date.now() + 600000);
    assert.equal(readDay(tmp, '2026-12-20', now.getTime()).length, 1);
    const output = path.join(tmp, 'race_list.json');
    fs.writeFileSync(output, JSON.stringify([{raceDate:'2026-11-29', title:'前週以前'}, {raceDate:'2026-12-19', title:'今週土曜'}]));
    // 対象の週末を固定しつつ、ファイルを十分に古い状態にする。
    const old = new Date('2026-12-18T00:00:00Z');
    fs.utimesSync(dr, old, old); fs.utimesSync(du, old, old);
    const result = sync({root:tmp, output, now:new Date('2026-12-20T01:00:00Z')});
    assert.equal(result.changed, true);
    const saved = JSON.parse(fs.readFileSync(output));
    assert.equal(saved.length, 2);
    assert.equal(saved[1].title, '今週土曜');
    assert.equal(saved.some(race => race.raceDate === '2026-11-29'), false);
    assert.equal(sync({root:tmp, output, now:new Date('2026-12-20T01:00:00Z')}).changed, false);
    fs.writeFileSync(du, entry(1)); fs.utimesSync(du, old, old);
    assert.throws(() => readDay(tmp, '2026-12-20', new Date('2026-12-20T01:00:00Z').getTime()), /未完成/);
    assert.equal(sync({root:tmp, output, now:new Date('2026-12-20T01:00:00Z')}).changed, false);
    assert.deepEqual(JSON.parse(fs.readFileSync(output)), saved);
    for (const digits of ['20261121', '20261122', '20261123']) {
        const changeDate = bytes => Buffer.from(bytes.toString('latin1').replaceAll('20261220', digits), 'latin1');
        const drHoliday = path.join(dir, `DR${digits}.DAT`);
        const duHoliday = path.join(dir, `DU${digits}.DAT`);
        fs.writeFileSync(drHoliday, changeDate(ra));
        fs.writeFileSync(duHoliday, changeDate(Buffer.concat([1,2,3,4,5].map(entry))));
        const holidayOld = new Date('2026-11-19T00:00:00Z');
        fs.utimesSync(drHoliday, holidayOld, holidayOld); fs.utimesSync(duHoliday, holidayOld, holidayOld);
    }
    const holidayOutput = path.join(tmp, 'holiday.json');
    fs.writeFileSync(holidayOutput, JSON.stringify([{raceDate:'2026-11-15'}]));
    assert.equal(sync({root:tmp, output:holidayOutput, now:new Date('2026-11-21T01:00:00Z')}).changed, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(holidayOutput)).map(race => race.raceDate), ['2026-11-21', '2026-11-22', '2026-11-23']);
    assert.equal(sync({root:tmp, output:holidayOutput, now:new Date('2026-11-23T01:00:00Z')}).changed, false);
    fs.unlinkSync(path.join(dir, 'DU20261123.DAT'));
    const incomplete = sync({root:tmp, output:holidayOutput, now:new Date('2026-11-23T01:00:00Z')});
    assert.ok(incomplete.messages.some(message => message.includes('2026-11-23')));
    assert.ok(JSON.parse(fs.readFileSync(holidayOutput)).some(race => race.raceDate === '2026-11-23'));
    console.log('TFJV自動取り込みテスト成功');
} finally {
    fs.rmSync(tmp, {recursive: true, force: true});
}
