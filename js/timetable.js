/**
 * js/timetable.js
 * Phase 5: CSE-Cybersecurity (CY) timetable sync for CY-3A, CY-3B, CY-5A, CY-7A.
 * Uses the locked 55-minute bell schedule (09:20–16:50, Monday–Friday),
 * Demo Time Simulator, break detection, and "Locate on Map" jump.
 */

const TIMETABLE_URL = 'data/timetables.json';
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function getCurrentDayAndMinutes() {
  const now = new Date();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return {
    day: dayNames[now.getDay()],
    minutes: now.getHours() * 60 + now.getMinutes(),
    label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
  };
}

/**
 * Resolve current class, break status, or next upcoming class for a section.
 */
function resolveCurrentAndNext(section, bellSchedule, day, minutes) {
  const daySlots = (section.slots || [])
    .filter((s) => s.day === day)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

  const activeBreak = bellSchedule.find(
    (b) => b.type === 'break' && minutes >= toMinutes(b.start) && minutes < toMinutes(b.end)
  );

  const currentClass = daySlots.find(
    (s) => minutes >= toMinutes(s.start) && minutes < toMinutes(s.end)
  );

  const nextClass = daySlots.find((s) => toMinutes(s.start) > minutes) || null;

  return { currentClass, activeBreak, nextClass, daySlots };
}

/**
 * Initialize the Timetable view.
 * @param {object} options
 * @param {(target: {blockCode: string, floorId: string, roomId: string}) => void} options.onLocate
 */
export async function initTimetable({ onLocate } = {}) {
  const sectionSelect = document.getElementById('tt-section');
  const simToggle = document.getElementById('tt-sim-toggle');
  const simControls = document.getElementById('tt-sim-controls');
  const daySelect = document.getElementById('tt-sim-day');
  const timeSelect = document.getElementById('tt-sim-time');
  const statusCard = document.getElementById('tt-status-card');
  const gridWrap = document.getElementById('tt-grid-wrap');

  if (!sectionSelect || !statusCard || !gridWrap) return;

  let data = null;
  try {
    const res = await fetch(TIMETABLE_URL);
    if (!res.ok) throw new Error(`Failed to load ${TIMETABLE_URL} (${res.status})`);
    data = await res.json();
  } catch (err) {
    statusCard.innerHTML = `<p class="tt-empty">Could not load <code>${TIMETABLE_URL}</code>.</p>`;
    console.error('[timetable]', err);
    return;
  }

  const bellSchedule = data.bellSchedule || [];
  const sections = data.sections || [];

  // Populate section dropdown
  sectionSelect.innerHTML = sections
    .map((sec) => `<option value="${sec.id}">${sec.label} (${sec.id})</option>`)
    .join('');

  // Populate day dropdown
  if (daySelect) {
    daySelect.innerHTML = WEEKDAYS.map((d) => `<option value="${d}">${d}</option>`).join('');
  }

  // Populate time simulator dropdown with exact bell schedule start times
  if (timeSelect) {
    timeSelect.innerHTML = bellSchedule
      .map((slot) => {
        const prefix = slot.type === 'break' ? `${slot.label}: ` : `${slot.label}: `;
        return `<option value="${slot.start}">${slot.start} — ${prefix}${slot.start}–${slot.end}</option>`;
      })
      .join('');
  }

  function getActiveClock() {
    if (simToggle?.checked) {
      const simDay = daySelect?.value || 'Monday';
      const simTime = timeSelect?.value || '09:20';
      return {
        day: simDay,
        minutes: toMinutes(simTime),
        label: simTime,
        simulated: true,
      };
    }
    return { ...getCurrentDayAndMinutes(), simulated: false };
  }

  function render() {
    const section = sections.find((s) => s.id === sectionSelect.value) || sections[0];
    if (!section) return;

    const clock = getActiveClock();
    const { currentClass, activeBreak, nextClass } = resolveCurrentAndNext(
      section,
      bellSchedule,
      clock.day,
      clock.minutes
    );

    const targetSlot = currentClass || nextClass;

    // Render Current / Next Class Card
    let badgeText = 'No More Classes';
    let badgeClass = 'is-offline';
    let heading = 'No class scheduled right now';
    let metaLine = `${clock.day} · ${clock.label}${clock.simulated ? ' (Demo Time)' : ''}`;

    if (currentClass) {
      badgeText = 'Current Class';
      badgeClass = 'is-live';
      heading = currentClass.subject;
      metaLine = `${currentClass.start}–${currentClass.end} · ${currentClass.blockCode} / ${currentClass.room} · ${currentClass.faculty}`;
    } else if (activeBreak) {
      badgeText = activeBreak.label;
      badgeClass = 'is-demo';
      heading = nextClass ? `Next: ${nextClass.subject}` : `${activeBreak.label} (${activeBreak.start}–${activeBreak.end})`;
      metaLine = nextClass
        ? `${activeBreak.start}–${activeBreak.end} break · Upcoming at ${nextClass.start} in ${nextClass.blockCode} / ${nextClass.room}`
        : `${activeBreak.start}–${activeBreak.end} · No remaining classes today`;
    } else if (nextClass) {
      badgeText = 'Next Class';
      badgeClass = 'is-demo';
      heading = nextClass.subject;
      metaLine = `Starts at ${nextClass.start} · ${nextClass.blockCode} / ${nextClass.room} · ${nextClass.faculty}`;
    }

    statusCard.innerHTML = `
      <div class="tt-status-top">
        <span class="live-status-pill ${badgeClass}">${badgeText}</span>
        <span class="tt-clock">${clock.day} · ${clock.label}${clock.simulated ? ' · Simulated' : ''}</span>
      </div>
      <h3 class="tt-status-title">${heading}</h3>
      <p class="tt-status-meta">${metaLine}</p>
      ${
        targetSlot
          ? `<button type="button" class="btn-primary tt-locate-btn" id="tt-locate-btn">
               Locate on Map (${targetSlot.blockCode} · ${targetSlot.room})
             </button>`
          : ''
      }
    `;

    statusCard.querySelector('#tt-locate-btn')?.addEventListener('click', () => {
      if (typeof onLocate === 'function' && targetSlot) {
        onLocate({
          blockCode: targetSlot.blockCode,
          floorId: targetSlot.floorId,
          roomId: targetSlot.room,
        });
      }
    });

    // Build slot lookup for weekly grid
    const slotMap = new Map();
    (section.slots || []).forEach((slot) => {
      slotMap.set(`${slot.day}|${slot.start}`, slot);
    });

    const headerCells = WEEKDAYS.map((day) => {
      const isToday = day === clock.day;
      return `<th class="${isToday ? 'is-today' : ''}">${day.slice(0, 3)}</th>`;
    }).join('');

    const rows = bellSchedule
      .map((bell) => {
        if (bell.type === 'break') {
          const isActiveBreak = activeBreak && activeBreak.id === bell.id;
          return `
            <tr class="tt-break-row ${isActiveBreak ? 'is-active-break' : ''}">
              <td class="tt-time-cell"><strong>${bell.label}</strong><span>${bell.start}–${bell.end}</span></td>
              <td colspan="5" class="tt-break-cell">${bell.label} (${bell.start}–${bell.end})</td>
            </tr>`;
        }

        const cells = WEEKDAYS.map((day) => {
          const slot = slotMap.get(`${day}|${bell.start}`);
          const isCurrent =
            currentClass && currentClass.day === day && currentClass.start === bell.start;
          const isNext =
            !currentClass && nextClass && nextClass.day === day && nextClass.start === bell.start;
          const cellClass = isCurrent ? 'is-current' : isNext ? 'is-next' : '';

          if (!slot) {
            return `<td class="tt-cell tt-cell-empty ${cellClass}">—</td>`;
          }

          return `
            <td class="tt-cell ${cellClass}">
              <div class="tt-subject">${slot.subject.replace(' (Placeholder)', '')}</div>
              <div class="tt-room">${slot.blockCode} · ${slot.room}</div>
            </td>`;
        }).join('');

        return `
          <tr>
            <td class="tt-time-cell"><strong>${bell.label}</strong><span>${bell.start}–${bell.end}</span></td>
            ${cells}
          </tr>`;
      })
      .join('');

    gridWrap.innerHTML = `
      <table class="tt-table" aria-label="${section.label} weekly schedule">
        <thead>
          <tr>
            <th class="tt-time-head">Time</th>
            ${headerCells}
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  }

  simToggle?.addEventListener('change', () => {
    if (simControls) {
      simControls.hidden = !simToggle.checked;
    }
    render();
  });

  sectionSelect.addEventListener('change', render);
  daySelect?.addEventListener('change', render);
  timeSelect?.addEventListener('change', render);

  render();
}
