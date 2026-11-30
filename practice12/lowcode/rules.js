export default {
  // fictional booking 10:00-11:00 (minutes after midnight); shown in the table
  bookings: [{ start: 600, end: 660 }],

  check: (startText, durationText, blocked) => {
    const NOW = 540; // fixed "current time" 09:00
    const MAX_DURATION = 120;
    const BOOKINGS = [{ start: 600, end: 660 }]; // same data as `bookings` above
    const toClock = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    const bad = (code, message) => ({ available: false, code: code, message: message });

    const m = /^(?:(24):(00)|([01]?\d|2[0-3]):([0-5]\d))$/.exec(String(startText).trim());
    const dText = String(durationText).trim();
    if (!m || !/^-?\d+$/.test(dText)) {
      return bad("INVALID_INPUT", "Invalid: enter the start as HH:MM and the duration as a whole number of minutes.");
    }
    const start = m[1] === "24" ? 1440 : Number(m[3]) * 60 + Number(m[4]);
    const duration = Number(dText);
    const end = start + duration;

    // Same rule order as the code-based engine: blocked, range, order, past, too long, overlap.
    if (blocked) return bad("BLOCKED", "Unavailable: the room is blocked.");
    if (end > 1440) return bad("INVALID_DURATION", "Invalid: the booking must end by 24:00.");
    if (duration < 1) return bad("INVALID_DURATION", "Invalid: duration must be between 1 and " + MAX_DURATION + " minutes.");
    if (start <= NOW) return bad("PAST_START", "Invalid: the start time must be after the current time (" + toClock(NOW) + ").");
    if (duration > MAX_DURATION) return bad("INVALID_DURATION", "Invalid: duration must be between 1 and " + MAX_DURATION + " minutes.");
    for (let i = 0; i < BOOKINGS.length; i++) {
      const b = BOOKINGS[i];
      if (b.start < end && start < b.end) {
        return bad("OVERLAP", "Unavailable: it overlaps the existing booking " + toClock(b.start) + "-" + toClock(b.end) + ".");
      }
    }
    return { available: true, code: "AVAILABLE", message: "Available: the room is free from " + toClock(start) + " to " + toClock(end) + "." };
  },

  // Self-test: runs the same 14 cases through check() and returns rows for a Table widget.
  // This runs the script inside the platform's JS engine; it is NOT a click-through test of the widgets.
  runAll: () => {
    const cases = [
      ["T1", "valid free interval", "12:00", "60", false, "AVAILABLE"],
      ["T2", "overlap with 10:00-11:00", "10:30", "60", false, "OVERLAP"],
      ["T3", "blocked room", "12:00", "60", true, "BLOCKED"],
      ["T4", "duration 0", "12:00", "0", false, "INVALID_DURATION"],
      ["T5", "duration 121", "12:00", "121", false, "INVALID_DURATION"],
      ["T6", "past start 08:00", "08:00", "30", false, "PAST_START"],
      ["T7", "adjacent interval 11:00", "11:00", "60", false, "AVAILABLE"],
      ["T9", "boundary: duration 120", "12:00", "120", false, "AVAILABLE"],
      ["T10", "boundary: start equals now 09:00", "09:00", "30", false, "PAST_START"],
      ["T11", "boundary: start just after now 09:01", "09:01", "30", false, "AVAILABLE"],
      ["T12", "invalid text input", "abc", "30", false, "INVALID_INPUT"],
      ["T13", "negative duration", "12:00", "-5", false, "INVALID_DURATION"],
    ];
    const rows = cases.map((c) => {
      const r = JSObject1.check(c[2], c[3], c[4]);
      return { id: c[0], test: c[1], expected: c[5], observed: r.code, result: r.code === c[5] ? "PASS" : "FAIL" };
    });
    const before = JSON.stringify(JSObject1.bookings);
    const first = JSObject1.check("10:30", "60", false).code;
    JSObject1.check("12:00", "60", false);
    const again = JSObject1.check("10:30", "60", false).code;
    rows.push({ id: "T8", test: "bookings unchanged after checks", expected: "unchanged", observed: JSON.stringify(JSObject1.bookings) === before ? "unchanged" : "changed", result: JSON.stringify(JSObject1.bookings) === before ? "PASS" : "FAIL" });
    rows.push({ id: "T14", test: "repeated operation gives same result", expected: "OVERLAP twice", observed: first + " then " + again, result: first === "OVERLAP" && again === "OVERLAP" ? "PASS" : "FAIL" });
    return rows;
  },
};
