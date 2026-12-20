const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
scripts.forEach(script => new vm.Script(script[1]));
const source = scripts.at(-1)[1];
function functionSource(name) {
    const match = source.match(new RegExp(`function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n\\}`));
    assert.ok(match, `${name} が見つかりません`);
    return match[0];
}
function element(tagName = '') {
    const classes = new Set();
    return {
        tagName, value: '', disabled: false, options: [], style: {}, children: [],
        classList: {remove(name) { classes.delete(name); }, add(name) { classes.add(name); }, contains(name) { return classes.has(name); }, toggle(name, force) { if (force) classes.add(name); else classes.delete(name); }},
        focus() { context.document.activeElement = this; },
        blur() { context.document.activeElement = null; },
        showModal() { this.open = true; },
        close() { this.open = false; },
        getBoundingClientRect() { return {left:10, right:110, top:20, bottom:120}; },
        setAttribute(name, value) { this[name] = value; },
        add(option) { this.options.push(option); },
        replaceChildren(...children) { this.options = children; this.value = children[0]?.value || ''; this.children = children; },
        appendChild(child) { this.children.push(child); },
        get selectedOptions() { return this.options.filter(option => option.value === this.value); },
    };
}
const elements = {};
const get = id => elements[id] ||= element();
const races = [
    {raceDate:'2026-12-19', venue:'阪神', raceNum:'1R', title:'阪神 1R', ageLimit:'2歳', raceClass:'未勝利', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-20', venue:'阪神', raceNum:'11R', title:'朝日杯フューチュリティステークス', ageLimit:'2歳', sexRestriction:'牡・牝', raceClass:'G1', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[1,2,3,4,5].map(n => ({name:`馬${n}`, info:'牡2', jockey:'騎手', scratched:n === 2}))},
    {raceDate:'2026-12-20', venue:'中山', raceNum:'1R', title:'中山 1R', ageLimit:'2歳', raceClass:'未勝利', track:'ダート', distance:'1200', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-20', venue:'阪神', raceNum:'12R', title:'テストカップ', ageLimit:'2歳', raceClass:'G1', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-20', venue:'阪神', raceNum:'10R', title:'テストトロフィー', ageLimit:'2歳', raceClass:'G1', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-20', venue:'阪神', raceNum:'9R', title:'テストハンデキャップ', ageLimit:'2歳', raceClass:'G1', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-20', venue:'阪神', raceNum:'8R', title:'テストチャンピオンシップ', ageLimit:'2歳', raceClass:'G1', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-20', venue:'阪神', raceNum:'7R', title:'テストグランプリ', ageLimit:'2歳', raceClass:'G1', track:'芝', distance:'1600', weightType:'馬齢', horseCount:5, horses:[]},
    {raceDate:'2026-12-19', venue:'阪神', raceNum:'2R', title:'阪神 2R', raceClass:'新馬'},
    {raceDate:'2026-12-19', venue:'阪神', raceNum:'3R', title:'阪神 3R', raceClass:'1勝ｸﾗｽ'},
];
const context = {
    document: {getElementById:get, createElement:tag => element(tag)},
    Option: function(text, value) { this.textContent = text; this.value = String(value); },
    RACE_LIST:races, weekendDates:['2026-12-19','2026-12-20'],
    updateTheme() {}, gtag() {},
};
vm.createContext(context);
vm.runInContext('let isRace = false, currentActiveRace = null, currentPredictionText = "";', context);
vm.runInContext(['getWeekendDates','updateDateChoices','updateVenueChoices','updateRaceChoices','setRaceInformation','applySelectedRace','checkRaceMode','validateInputs','handleConditionChange','escapeHtml','closeResultOnBackdrop','generatePrediction','getWakuInfo'].map(functionSource).join('\n'), context);
context.updateDateChoices(new Date('2026-12-20T01:00:00Z'));
assert.deepEqual(get('raceDate').options.map(option => option.textContent), ['-- 選択 --', '2026/12/19（土）', '2026/12/20（日）']);
assert.equal(get('raceDate').value, '2026-12-20');
races.push({raceDate:'2026-12-21', venue:'中山', raceNum:'1R'});
context.weekendDates = Array.from(context.getWeekendDates(new Date('2026-12-21T01:00:00Z')));
context.updateDateChoices(new Date('2026-12-21T01:00:00Z'));
assert.equal(get('raceDate').options.at(-1).textContent, '2026/12/21（月）');
assert.equal(get('raceDate').value, '2026-12-21');
races.pop();
context.weekendDates = ['2026-12-19','2026-12-20'];
get('raceDate').value = '2026-12-19';
context.updateVenueChoices();
assert.deepEqual(get('raceVenueSelector').options.map(option => option.value), ['', '阪神']);
get('raceVenueSelector').value = '阪神';
context.updateRaceChoices();
assert.equal(get('raceSelector').disabled, false);
assert.equal(get('raceSelectorDisplay').classList.contains('is-disabled'), false);
assert.deepEqual(get('raceSelector').options.map(option => option.textContent), ['-- 選択 --', '1R 未勝利', '2R 新馬', '3R 1勝クラス']);
assert.equal(get('raceDate').value, '2026-12-19');
get('raceDate').value = '2026-12-20';
context.updateVenueChoices();
assert.deepEqual(get('raceVenueSelector').options.map(option => option.value), ['', '阪神', '中山']);
assert.equal(get('raceSelector').disabled, true);
assert.equal(get('raceSelectorDisplay').classList.contains('is-disabled'), true);
get('raceVenueSelector').value = '阪神';
context.updateRaceChoices();
assert.deepEqual(get('raceSelector').options.map(option => option.textContent), ['-- 選択 --', '11R 朝日杯フューチュリティS', '12R テストC', '10R テストT', '9R テストH', '8R テストCS', '7R テストGP']);
get('raceSelector').value = '1';
context.applySelectedRace();
assert.equal(get('raceDate').disabled, false);
assert.equal(get('raceNum').value, '11R');
assert.equal(get('raceSelectorDisplay').textContent, '11R');
assert.equal(get('raceClass').value, 'G1');
assert.equal(get('raceClassDisplay').textContent, 'G1');
assert.equal(get('raceInfoPlaceholder').hidden, true);
assert.equal(get('raceClassItem').hidden, false);
assert.equal(get('ageLimitDisplay').textContent, '2歳');
context.setRaceInformation({...races[1], ageLimit:'3歳上 牝', sexRestriction:'牝'});
assert.equal(get('ageLimitDisplay').textContent, '3歳上 牝');
context.setRaceInformation({...races[1], ageLimit:'3歳上', sexRestriction:'牡・セ'});
assert.equal(get('ageLimitDisplay').textContent, '3歳上 牡・セ');
context.setRaceInformation({...races[1], ageLimit:'3歳上', sexRestriction:'牡'});
assert.equal(get('ageLimitDisplay').textContent, '3歳上 牡');
context.setRaceInformation(races[1]);
assert.equal(get('distanceDisplay').textContent, '1600m');
assert.equal(get('horseCountDisplay').textContent, '5頭');
const columns = get('raceEntries').children[0];
assert.equal(columns.className, 'entry-columns');
const [left, right] = columns.children;
assert.equal(left.tagName, 'table');
assert.deepEqual(left.children[0].children[0].children.map(cell => cell.textContent), ['馬番','馬名','性齢','騎手']);
assert.equal(left.children[1].children[0].children[0].children[0].textContent, '1');
assert.equal(left.children[1].children[0].children[1].children[0].textContent, '馬1');
assert.equal(left.children[1].children[0].children[2].textContent, '牡2');
assert.equal(left.children[1].children[0].children[3].textContent, '騎手');
assert.equal(left.children[1].children[1].children[0].children[0].style.backgroundColor, '#000000');
assert.equal(context.getWakuInfo(18, 18).number, 8);
assert.equal(context.getWakuInfo(13, 18).number, 7);
assert.equal(left.children[1].children.length, 3);
assert.equal(right.children[1].children.length, 2);
assert.equal(left.children[1].children[1].children[1].children[0].children[0].textContent, '（取消・除外）');
assert.equal(Boolean(context.validateInputs().raceOk), false);
context.generatePrediction();
assert.equal(get('errorMessage').innerText, '馬場状態を選んでください。');
assert.notEqual(get('resultModal').open, true);
assert.equal(get('condition').classList.contains('needs-attention'), true);
assert.equal(context.document.activeElement, get('condition'));
get('condition').value = '良';
context.handleConditionChange();
assert.equal(get('condition').classList.contains('needs-attention'), false);
assert.equal(get('errorMessage').classList.contains('show'), false);
assert.equal(context.document.activeElement, null);
get('word1').value = 'テスト';
assert.equal(Boolean(context.validateInputs().allOk), true);
context.generatePrediction();
assert.equal(get('resultModal').open, true);
context.closeResultOnBackdrop({target:get('resultModal'), clientX:50, clientY:50});
assert.equal(get('resultModal').open, true);
context.closeResultOnBackdrop({target:get('resultModal'), clientX:0, clientY:0});
assert.equal(get('resultModal').open, false);
context.generatePrediction();
assert.equal(get('resultModal').open, true);
assert.match(get('result').innerHTML, /馬[1-5]/);
assert.match(get('result').innerHTML, /騎手/);
assert.doesNotMatch(get('result').innerHTML, /馬2/);
const selected = races[1];
selected.horseCount = 18;
selected.horses = Array.from({length:18}, (_, i) => ({name:`馬${i + 1}`, info:'牡2', jockey:'騎手'}));
context.applySelectedRace();
const halves = get('raceEntries').children[0].children;
assert.equal(halves[0].children[1].children.length, 9);
assert.equal(halves[1].children[1].children.length, 9);
assert.equal(halves[0].children[1].children[8].children[0].children[0].textContent, '9');
assert.equal(halves[1].children[1].children[0].children[0].children[0].textContent, '10');
assert.equal(halves[1].children[1].children[8].children[0].children[0].style.backgroundColor, '#ff00ff');
get('condition').value = '重';
context.checkRaceMode();
assert.equal(get('result').innerHTML, '');
assert.equal(get('saveBtn').style.display, 'none');
get('raceDate').value = '2026-12-21';
context.updateVenueChoices();
assert.deepEqual(get('raceVenueSelector').options.map(option => option.value), ['']);
assert.equal(get('raceSelector').disabled, true);
assert.equal(get('raceSelectorDisplay').textContent, '-- 選択 --');
assert.equal(get('raceNum').value, '');
assert.equal(get('raceClassDisplay').textContent, '');
assert.equal(get('raceInfoPlaceholder').hidden, false);
assert.equal(get('raceClassItem').hidden, true);
assert.equal(get('condition').value, '');
assert.equal(get('raceEntries').children.length, 0);
assert.equal(get('raceEntries').textContent, 'レースを選択してください。');
for (const id of ['raceClass','ageLimit','weightType','track','distance','horseCount']) {
    assert.match(html, new RegExp(`<input type="hidden" id="${id}">`));
    assert.doesNotMatch(html, new RegExp(`<select id="${id}"`));
}
assert.doesNotMatch(html, /レース条件を手動で設定/);
assert.match(html, /input\[type="hidden"\] \{ display: none; \}/);
assert.match(html, /<dl class="race-info-panel">/);
assert.match(html, /<details class="entry-details">/);
assert.match(html, /<div class="race-info-box">\s*<dl class="race-info-panel">[\s\S]*?<\/dl>\s*<details class="entry-details">[\s\S]*?<\/details>\s*<\/div>/);
assert.match(html, /\.race-info-panel \{[^}]*height: 44px; box-sizing: border-box; overflow-x: auto;/);
assert.match(html, /\.entry-table thead \{[^}]*clip-path: inset\(50%\)/);
assert.match(html, /#raceEntries \{ overflow-x: auto; \}/);
assert.match(html, /\.entry-table th, \.entry-table td \{[^}]*white-space: nowrap;/);
assert.match(html, /#genericWarning \{ display: flex; height: 44px; box-sizing: border-box; overflow-y: auto; \}/);
assert.match(html, /#guideText \{ margin: auto; white-space: nowrap;/);
assert.match(html, /レース条件、馬場状態を選択して、予想の種を蒔いてね！/);
assert.ok(html.indexOf('id="raceInfoHeading"') < html.indexOf('id="raceEntries"'));
assert.ok(html.indexOf('id="raceSelector"') < html.indexOf('id="condition"'));
assert.ok(html.indexOf('id="condition"') < html.indexOf('id="raceInfoHeading"'));
assert.match(html, /grid-template-areas: "date venue" "race condition"/);
assert.match(html, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
assert.match(html, /\.race-choice-row select \{ text-align: center; text-align-last: center; \}/);
assert.match(html, /\.race-selector-value \{[^}]*justify-content: center;/);
console.log('開催日・競馬場・レース選択のテスト成功');
