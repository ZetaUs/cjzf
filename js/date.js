const lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
});

const dayNames = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

const weekdayNames = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function pad(value) {
    return String(value).padStart(2, '0');
}

function toLunarParts(date) {
    const parts = lunarFormatter.formatToParts(date);
    const get = function (type) {
        const part = parts.find(function (item) {
            return item.type === type;
        });
        return part ? part.value : '';
    };
    return {
        year: get('relatedYear'),
        yearName: get('yearName'),
        month: get('month'),
        day: Number(get('day'))
    };
}

function formatLunar(parts) {
    const yearLabel = parts.yearName ? parts.yearName + '年' : (parts.year ? parts.year + '年' : '');
    return (yearLabel + ' ' + parts.month + ' ' + (dayNames[parts.day - 1] || parts.day)).trim();
}

function formatSolar(date) {
    return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日 ' +
        weekdayNames[date.getDay()];
}

function findNextSpringFestival(from) {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const cursor = new Date(start.getTime());
    for (let i = 0; i < 400; i++) {
        const parts = toLunarParts(cursor);
        if (parts.month === '正月' && parts.day === 1) {
            return {
                date: new Date(cursor.getTime()),
                year: parts.year,
                yearName: parts.yearName
            };
        }
        cursor.setDate(cursor.getDate() + 1);
    }
    return { date: new Date(2027, 1, 7), year: '2027', yearName: '丁未' };
}

let springFestival = findNextSpringFestival(new Date());
let springTarget = springFestival.date.getTime();

function renderCountdown(targetTime) {
    const diff = Math.max(0, targetTime - Date.now());
    const totalSeconds = Math.floor(diff / 1000);
    lDaysEl.textContent = pad(Math.floor(totalSeconds / 86400));
    lHoursEl.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
    lMinutesEl.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
    lSecondsEl.textContent = pad(totalSeconds % 60);
    return diff;
}

function dayKey(date) {
    return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
}