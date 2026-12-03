(function() {
    "use strict";

    // TARGET: November 11, 2027 (00:00:00)
    // Note: JS months are 0-indexed, so 10 = November
    const TARGET_DATE = new Date(2027, 10, 11, 0, 0, 0);

    // DOM elements
    const monthsEl  = document.getElementById('months');
    const daysEl    = document.getElementById('days');
    const hoursEl   = document.getElementById('hours');
    const minutesEl = document.getElementById('minutes');
    const secondsEl = document.getElementById('seconds');

    const tickSound = document.getElementById('tickSound');
    const doomCard  = document.querySelector('.doom-card');
    const separators = document.querySelectorAll('.separator');
    const allNumbers = [monthsEl, daysEl, hoursEl, minutesEl, secondsEl].filter(Boolean);

    function pad(num) {
        return String(num).padStart(2, '0');
    }

    function playTick() {
        if (!tickSound) return;
        try {
            tickSound.currentTime = 0;
            tickSound.volume = 0.2;
            tickSound.play().catch(() => {});
        } catch (e) {}
    }

    let audioUnlocked = false;
    document.addEventListener('click', function unlockAudio() {
        if (!audioUnlocked) {
            playTick();
            audioUnlocked = true;
        }
    }, { once: true });

    // ---------- GLITCH HELPERS ----------
    function glitchNumber(el) {
        if (!el) return;
        el.setAttribute('data-text', el.textContent);
        el.classList.add('glitch', 'glitch-flash');
        setTimeout(() => {
            el.classList.remove('glitch', 'glitch-flash');
        }, 300);
    }

    function glitchLabel(labelEl) {
        if (!labelEl) return;
        labelEl.classList.add('glitch-label');
        setTimeout(() => labelEl.classList.remove('glitch-label'), 200);
    }

    function glitchSeparators() {
        separators.forEach(sep => {
            sep.classList.add('glitch-sep');
            setTimeout(() => sep.classList.remove('glitch-sep'), 200);
        });
    }

    function glitchScreen() {
        if (!doomCard) return;
        doomCard.classList.add('glitch-screen');
        setTimeout(() => doomCard.classList.remove('glitch-screen'), 200);
    }

    function randomGlitch() {
        if (!allNumbers.length) return;
        const idx = Math.floor(Math.random() * allNumbers.length);
        const numEl = allNumbers[idx];
        glitchNumber(numEl);

        const labelEl = numEl?.parentElement?.querySelector('.label');
        glitchLabel(labelEl);
    }

    function scheduleGlitch() {
        const delay = 1500 + Math.random() * 4000;
        setTimeout(() => {
            randomGlitch();
            if (Math.random() < 0.3) {
                glitchScreen();
                glitchSeparators();
            }
            scheduleGlitch();
        }, delay);
    }

    // ---------- CALENDAR BREAKDOWN ----------
    function getCalendarBreakdown(from, to) {
        let months = 0;
        let cursor = new Date(from.getTime());

        // Safe month-add that clamps the day to avoid rollover bugs
        while (true) {
            const next = new Date(cursor.getTime());
            const targetMonth = next.getMonth() + 1;
            next.setDate(1);
            next.setMonth(targetMonth);
            const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
            next.setDate(Math.min(cursor.getDate(), daysInMonth));
            next.setHours(cursor.getHours(), cursor.getMinutes(), cursor.getSeconds(), cursor.getMilliseconds());

            if (next <= to) {
                months++;
                cursor = next;
            } else {
                break;
            }
        }

        let remaining = to.getTime() - cursor.getTime();

        const MS_PER_SECOND = 1000;
        const MS_PER_MINUTE = 60 * MS_PER_SECOND;
        const MS_PER_HOUR   = 60 * MS_PER_MINUTE;
        const MS_PER_DAY    = 24 * MS_PER_HOUR;

        const days = Math.floor(remaining / MS_PER_DAY);
        remaining -= days * MS_PER_DAY;

        const hours = Math.floor(remaining / MS_PER_HOUR);
        remaining -= hours * MS_PER_HOUR;

        const minutes = Math.floor(remaining / MS_PER_MINUTE);
        remaining -= minutes * MS_PER_MINUTE;

        const seconds = Math.floor(remaining / MS_PER_SECOND);

        return { months, days, hours, minutes, seconds };
    }

    let previousSeconds = -1;
    let intervalId = null;

    function updateCountdown() {
        const now = new Date();
        const diff = TARGET_DATE.getTime() - now.getTime();

        if (diff <= 0) {
            [monthsEl, daysEl, hoursEl, minutesEl, secondsEl].forEach(el => {
                if (el) el.textContent = '00';
            });
            if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
            return;
        }

        const { months, days, hours, minutes, seconds } =
            getCalendarBreakdown(now, TARGET_DATE);

        if (monthsEl)  monthsEl.textContent  = pad(months);
        if (daysEl)    daysEl.textContent    = pad(days);
        if (hoursEl)   hoursEl.textContent   = pad(hours);
        if (minutesEl) minutesEl.textContent = pad(minutes);
        if (secondsEl) secondsEl.textContent = pad(seconds);

        // Tick sound on second change
        if (seconds !== previousSeconds) {
            playTick();
            previousSeconds = seconds;

            if (seconds % 5 === 0 && secondsEl) {
                glitchNumber(secondsEl);
            }
        }
    }

    updateCountdown();
    intervalId = setInterval(updateCountdown, 1000);

    // Pause updates when tab is hidden, resume when visible (saves CPU/battery)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (intervalId) { clearInterval(intervalId); intervalId = null; }
        } else {
            updateCountdown();
            if (!intervalId) intervalId = setInterval(updateCountdown, 1000);
        }
    });

    scheduleGlitch();
})();
