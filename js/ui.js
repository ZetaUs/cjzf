const lDaysEl = document.getElementById('lDays');
const lHoursEl = document.getElementById('lHours');
const lMinutesEl = document.getElementById('lMinutes');
const lSecondsEl = document.getElementById('lSeconds');
const solarDateEl = document.getElementById('solarDate');
const lunarDateEl = document.getElementById('lunarDate');
const lunarCaptionEl = document.getElementById('lunarCaption');
const subtitleEl = document.querySelector('.subtitle');
const hintEl = document.getElementById('hint');
const stageEl = document.querySelector('.stage');
const toastEl = document.getElementById('toast');
const modalEl = document.getElementById('modal');
const modalTitleEl = document.getElementById('modalTitle');
const modalTextEl = document.getElementById('modalText');
const modalFieldEl = document.getElementById('modalField');
const modalInputEl = document.getElementById('modalInput');
const modalConfirmEl = document.getElementById('modalConfirm');
const modalCancelEl = document.getElementById('modalCancel');
const blessingEl = document.getElementById('blessing');
const blessingTextEl = document.getElementById('blessingText');

let toastTimer = 0;

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toastEl.classList.remove('is-visible');
    }, 3200);
}

let modalHandler = null;

function openModal(options) {
    modalTitleEl.textContent = options.title;
    modalTextEl.textContent = options.text;
    modalFieldEl.classList.toggle('is-visible', Boolean(options.input));
    modalInputEl.value = '';
    modalConfirmEl.textContent = options.confirmText || '确定';
    modalHandler = options.onConfirm || null;
    modalEl.classList.add('is-open');
    if (options.input) {
        setTimeout(function () {
            modalInputEl.focus();
        }, 120);
    }
}

function closeModal() {
    modalEl.classList.remove('is-open');
    modalHandler = null;
}

modalCancelEl.addEventListener('click', closeModal);
modalEl.addEventListener('click', function (event) {
    if (event.target === modalEl) {
        closeModal();
    }
});
modalConfirmEl.addEventListener('click', function () {
    if (!modalHandler) {
        closeModal();
        return;
    }
    modalHandler(modalInputEl.value.trim());
});
modalInputEl.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
        modalConfirmEl.click();
    }
});
