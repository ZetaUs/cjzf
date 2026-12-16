const PAY_TEXT = '#付款:ZetaWave(ay22678)/春节祝福收款/002';
const PAY_URL = 'weixin://' + PAY_TEXT;
const IS_WECHAT = /MicroMessenger/i.test(navigator.userAgent);
const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent);

function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () {
            return true;
        }).catch(function () {
            return false;
        });
    }
    try {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return Promise.resolve(ok);
    } catch (error) {
        return Promise.resolve(false);
    }
}

const BLESSINGS = [
    '工作顺利', '身体健康', '学习进步', '心想事成', '万事如意',
    '财源广进', '阖家幸福', '笑口常开', '前程似锦', '平安喜乐'
];

document.getElementById('addBtn').addEventListener('click', function () {
    if (IS_MOBILE) {
        openModal({
            title: '添加祝福人',
            text: '点击「打开微信付款」将跳转微信付款页面，备注里写上你要祝福的姓名。\n付款完成后把姓名告诉管理员，管理员会在登记页加入名单。',
            confirmText: '打开微信付款',
            onConfirm: function () {
                closeModal();
                window.location.href = PAY_URL;
                setTimeout(function () {
                    showToast('若未跳转，请手动复制口令到微信');
                }, 1500);
            }
        });
        return;
    }

    openModal({
        title: '添加祝福人',
        text: '电脑版微信不支持直接唤起付款，点击「复制并打开微信」会先复制下面的口令并尝试打开微信。\n\n口令：' + PAY_TEXT + '\n\n打开微信后把口令粘贴到聊天窗口并点击付款，付款时在备注里写上你要祝福的姓名，付款完成后把姓名告诉管理员。',
        confirmText: '复制并打开微信',
        onConfirm: function () {
            copyText(PAY_TEXT).then(function (ok) {
                closeModal();
                showToast(ok ? '口令已复制，正在打开微信' : '复制失败，请手动选中口令复制');
                setTimeout(function () {
                    window.location.href = PAY_URL;
                }, 260);
            });
        }
    });
});

document.getElementById('refundBtn').addEventListener('click', function () {
    openModal({
        title: '申请退款',
        text: '担心被坑？填写姓名即可提交退款申请，管理员会在登记页的退款列表中处理。',
        input: true,
        confirmText: '提交申请',
        onConfirm: function (name) {
            if (!name) {
                showToast('请先填写姓名');
                return;
            }
            submitRefund(name);
            closeModal();
            showToast('退款申请已提交：' + name);
        }
    });
});

let ceremonyStarted = false;
let typingTimer = 0;

async function startCeremony() {
    if (ceremonyStarted) {
        return;
    }
    ceremonyStarted = true;

    stageEl.classList.add('is-up');
    hintEl.classList.add('is-hidden');
    subtitleEl.textContent = '新春祝福正在送达';

    const names = await loadBlessers();
    const nameList = names.map(function (item) {
        return typeof item === 'string' ? item : item.name;
    }).filter(Boolean);

    const nameText = nameList.length ? nameList.join('、') : '亲爱的朋友们';
    const text = '祝愿以下人，' + BLESSINGS.join('、') + '：\n' + nameText;

    blessingEl.classList.add('is-visible');
    typeText(text);
}

function typeText(text) {
    clearInterval(typingTimer);
    let index = 0;
    blessingTextEl.innerHTML = '';
    const caret = document.createElement('span');
    caret.className = 'caret';
    blessingTextEl.appendChild(caret);
    typingTimer = setInterval(function () {
        if (index >= text.length) {
            clearInterval(typingTimer);
            setTimeout(function () {
                caret.remove();
            }, 1200);
            return;
        }
        caret.before(text.charAt(index));
        index += 1;
        if (index % 4 === 0) {
            launch();
        }
    }, 90);
}

let lastDateKey = '';
let readyNotified = false;

function tick() {
    const now = new Date();

    if (Date.now() > springTarget + 86400000) {
        springFestival = findNextSpringFestival(new Date());
        springTarget = springFestival.date.getTime();
    }

    const lunarDiff = renderCountdown(springTarget);

    const dateKey = dayKey(now);
    if (dateKey !== lastDateKey) {
        lastDateKey = dateKey;
        solarDateEl.textContent = formatSolar(now);
        lunarDateEl.textContent = formatLunar(toLunarParts(now));
    }
    lunarCaptionEl.textContent = lunarDiff > 0
        ? '距 ' + springFestival.year + ' 春节'
        : '农历新年已到，新春快乐';

    const eve = new Date(springFestival.date.getTime());
    eve.setDate(eve.getDate() - 1);
    eve.setHours(21, 0, 0, 0);

    const eveReady = now.getTime() >= eve.getTime() && lunarDiff > 0;
    const finalSeconds = lunarDiff > 0 && lunarDiff <= 50000;

    if (!readyNotified && (eveReady || finalSeconds)) {
        readyNotified = true;
        showToast('准备祝福啦！');
    }

    if (lunarDiff === 0) {
        const nine = new Date(springFestival.date.getTime());
        nine.setHours(21, 0, 0, 0);
        if (now.getTime() >= nine.getTime() && !ceremonyStarted) {
            startCeremony();
        }
    }
}

if (/[?&]preview=1/.test(window.location.search)) {
    window.setTimeout(startCeremony, 600);
}

frame();
autoLaunch();
tick();
setInterval(tick, 1000);