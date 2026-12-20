// TFJV DE_DATA の当日用 RA/SE レコードをバイト位置で読み取る。
const TFJV = (() => {
    const decoder = new TextDecoder('shift_jis', { fatal: true });
    const field = (b, start, end) => decoder.decode(b.slice(start, end)).trim();
    const venues = ['','札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉'];
    const ages = {'11':'2歳','12':'3歳','13':'3歳上','14':'4歳上','18':'3歳上','19':'4歳上'};
    const weights = {'1':'ハンデ','2':'別定','3':'馬齢','4':'定量'};
    const grades = {'A':'G1','B':'G2','C':'G3','F':'G1','G':'G2','H':'G3','L':'OP(L)'};
    const classes = {'005':'1勝ｸﾗｽ','010':'2勝ｸﾗｽ','016':'3勝ｸﾗｽ','701':'新馬','703':'未勝利','999':'ｵｰﾌﾟﾝ'};
    function records(buffer, prefix, length) {
        const bytes = new Uint8Array(buffer), result = [];
        let start = 0;
        for (let i = 0; i < bytes.length; i++) if (bytes[i] === 10) {
            const end = i > start && bytes[i - 1] === 13 ? i - 1 : i;
            const line = bytes.slice(start, end); start = i + 1;
            if (line.length !== length || field(line, 0, 2) !== prefix) throw new Error('ファイルの形式が対応していません。');
            result.push(line);
        }
        if (start !== bytes.length || !result.length) throw new Error('ファイルが空か、途中で切れています。');
        return result;
    }
    function parse(raBuffer, seBuffer) {
        const raceRecords = records(raBuffer, 'RA', 890);
        const entryRecords = records(seBuffer, 'SE', 157);
        const entries = new Map();
        for (const b of entryRecords) {
            const key = field(b,11,27), num = Number(field(b,28,30));
            if (!num || num > 18) continue;
            const id = key + ':' + num, previous = entries.get(id);
            if (!previous || field(b,3,11) >= field(previous,3,11)) entries.set(id, b);
        }
        const result = [];
        for (const b of raceRecords) {
            if (!'234567'.includes(field(b,2,3))) continue;
            const key = field(b,11,27), venue = venues[Number(field(b,19,21))];
            const age = ages[field(b,616,618)], weight = weights[field(b,621,622)];
            const grade = grades[field(b,614,615)] || classes[field(b,634,637)];
            const trackCode = Number(field(b,705,707));
            const track = trackCode >= 10 && trackCode <= 22 ? '芝' : [23,24,25,26,29].includes(trackCode) ? 'ダート' : trackCode >= 51 && trackCode <= 59 ? '障害' : '';
            const distance = String(Number(field(b,697,701))), count = Number(field(b,881,883));
            if (!venue || !age || !weight || !grade || !track || !distance || count < 5 || count > 18) continue;
            const horses = [];
            for (let n = 1; n <= count; n++) {
                const entry = entries.get(key + ':' + n);
                if (!entry || !'234567'.includes(field(entry,2,3))) break;
                const sex = {'1':'牡','2':'牝','3':'セ'}[field(entry,78,79)] || '';
                const status = field(entry,147,148);
                // 取消・除外以外の未知の状態は推測しない。
                if (!['0','1','2','3','4','5','6','7'].includes(status)) break;
                horses.push({name: field(entry,40,76), info: sex + Number(field(entry,82,84)), jockey: field(entry,122,130), scratched: ['1','2','3'].includes(status)});
            }
            if (horses.length !== count || horses.some(h => !h.name || !h.jockey)) continue;
            const female = field(b,618,621).slice(1,2) === '2';
            const date = key.slice(0,4) + '-' + key.slice(4,6) + '-' + key.slice(6,8);
            const raceNum = Number(key.slice(14,16)) + 'R';
            result.push({raceDate:date, title:field(b,32,92) || `${venue} ${raceNum}`, venue, raceNum, ageLimit:age + (female ? ' 牝' : ''), raceClass:grade, track, distance, weightType:weight, horseCount:count, horses});
        }
        return result;
    }
    return {parse};
})();
if (typeof module !== 'undefined') module.exports = TFJV;
