// TFJV本体は読み取り専用。検証できた週末データだけをアプリ側へ反映する。
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { parse } = require('./tfjv.js');

const TFJV_ROOT = '/Volumes/[C] Windows 11/TFJV';
const OUTPUT = path.join(__dirname, 'race_list.json');
const SETTLE_MS = 5 * 60 * 1000;

function weekendDates(now = new Date(), mondayRace = false) {
    const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    const day = jst.getUTCDay();
    const saturday = new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate() + (day === 0 ? -1 : day === 1 && mondayRace ? -2 : 6 - day)));
    return [-1, 0, 1, 2].map(offset => new Date(saturday.getTime() + offset * 86400000).toISOString().slice(0, 10));
}

function readStable(file, now) {
    const before = fs.statSync(file);
    if (now - before.mtimeMs < SETTLE_MS) throw new Error('TFJVデータの更新直後のため待機します');
    const bytes = fs.readFileSync(file);
    const after = fs.statSync(file);
    if (before.size !== after.size || before.mtimeMs !== after.mtimeMs || bytes.length !== after.size) throw new Error('TFJVデータの更新中のため待機します');
    return bytes;
}

function readDay(root, date, now = Date.now()) {
    const digits = date.replaceAll('-', '');
    const dir = path.join(root, 'DE_DATA', digits.slice(0, 4));
    const ra = readStable(path.join(dir, `DR${digits}.DAT`), now);
    const se = readStable(path.join(dir, `DU${digits}.DAT`), now);
    const races = parse(ra, se);
    const records = ra.toString('latin1').split('\r\n').filter(Boolean);
    const keys = records.filter(row => row.startsWith('RA') && '234567'.includes(row[2]) && row.slice(11, 19) === digits && Number(row.slice(19, 21)) >= 1 && Number(row.slice(19, 21)) <= 10).map(row => row.slice(11, 27));
    const expected = new Set(keys);
    const actual = new Set(races.map(race => `${race.venue}:${race.raceNum}`));
    if (!expected.size || expected.size !== keys.length || races.length !== expected.size || actual.size !== races.length || races.some(race => race.raceDate !== date)) {
        throw new Error(`${date} の出馬表が未完成か未対応のため反映を見送ります`);
    }
    return races;
}

function mergeDays(existing, days, weekend) {
    if (!Array.isArray(existing)) throw new Error('既存のレースデータが配列ではありません');
    const dates = new Set(days.flat().map(race => race.raceDate));
    return [...days.flat(), ...existing.filter(race => weekend.includes(race.raceDate) && !dates.has(race.raceDate))];
}

function sync({root = TFJV_ROOT, output = OUTPUT, now = new Date()} = {}) {
    const days = [];
    const messages = [];
    const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    const today = jst.toISOString().slice(0, 10).replaceAll('-', '');
    const mondayFile = path.join(root, 'DE_DATA', today.slice(0, 4), `DR${today}.DAT`);
    const weekend = weekendDates(now, jst.getUTCDay() === 1 && fs.existsSync(mondayFile));
    for (const date of weekend) {
        try { days.push(readDay(root, date, now.getTime())); }
        catch (error) {
            const digits = date.replaceAll('-', '');
            const dir = path.join(root, 'DE_DATA', digits.slice(0, 4));
            if (error.code !== 'ENOENT' || date === weekend[1] || date === weekend[2] || fs.existsSync(path.join(dir, `DR${digits}.DAT`)) || fs.existsSync(path.join(dir, `DU${digits}.DAT`))) {
                messages.push(`${date}: ${error.code === 'ENOENT' ? 'データなし' : error.message}`);
            }
        }
    }
    if (!days.length) return {changed: false, messages};
    const original = fs.readFileSync(output);
    const existing = JSON.parse(original.toString('utf8'));
    const updated = mergeDays(existing, days, weekend);
    if (JSON.stringify(existing) === JSON.stringify(updated)) return {changed: false, messages};
    const temporary = path.join(path.dirname(output), `.race-list-${crypto.randomUUID()}.tmp`);
    try {
        fs.writeFileSync(temporary, JSON.stringify(updated, null, 2) + '\n', {flag: 'wx'});
        if (!fs.readFileSync(output).equals(original)) throw new Error('アプリのデータが同時に変更されたため反映を中止しました');
        fs.renameSync(temporary, output);
    } finally {
        if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
    return {changed: true, messages, count: days.flat().length};
}

if (require.main === module) {
    try {
        const result = sync();
        console.log(result.changed ? `${result.count}レースを反映しました` : '更新対象はありません');
        result.messages.forEach(message => console.log(message));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = {weekendDates, readDay, mergeDays, sync};
