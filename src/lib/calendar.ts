// Real dates. A date is always a text like "2026-12-29", as in SQL,
// so we can compare two dates with < and >.
export const WORKDAYS = 5; // working days we look back, today included
export const WEEKS_AHEAD = 8;

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const toText = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(date: string, count: number) {
  const result = toDate(date);
  result.setUTCDate(result.getUTCDate() + count);
  return toText(result);
}

const yearOf = (date: string) => Number(date.slice(0, 4));

// Easter Sunday, with the usual formula for the Gregorian calendar.
function easter(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor((8 * b + 13) / 25);
  const e = (19 * a + b - Math.floor(b / 4) - d + 15) % 30;
  const f = Math.floor((a + 11 * e) / 319);
  const g = (2 * (b % 4) + 2 * Math.floor(c / 4) - (c % 4) - e + f + 32) % 7;
  const month = Math.floor((e - f + g + 90) / 25);
  const day = (e - f + g + month + 19) % 32;
  return toText(new Date(Date.UTC(year, month - 1, day)));
}

// Public holidays in Brandenburg, where the invented factory stands.
const fixedHolidays = ["01-01", "05-01", "10-03", "10-31", "12-25", "12-26"];
// Good Friday, Easter Monday, Ascension Day, Whit Monday
const daysAfterEaster = [-2, 1, 39, 50];

export function isWorkday(date: string) {
  const weekday = toDate(date).getUTCDay();
  if (weekday === 0 || weekday === 6) return false;
  if (fixedHolidays.includes(date.slice(5))) return false;
  const sunday = easter(yearOf(date));
  return !daysAfterEaster.some((count) => addDays(sunday, count) === date);
}

// The working day a number of working days later, or earlier if negative.
export function moveWorkdays(date: string, count: number) {
  const step = count < 0 ? -1 : 1;
  let left = Math.abs(count);
  let result = date;
  while (left > 0) {
    result = addDays(result, step);
    if (isWorkday(result)) left--;
  }
  return result;
}

export const mondayOf = (date: string) =>
  addDays(date, -((toDate(date).getUTCDay() + 6) % 7));

// The working days from Monday to Friday, without public holidays.
export const workdaysOfWeek = (monday: string) =>
  [0, 1, 2, 3, 4].map((day) => addDays(monday, day)).filter(isWorkday);

export function countWorkdays(from: string, to: string) {
  let count = 0;
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (isWorkday(date)) count++;
  }
  return count;
}

// The share of the year that is over, from 0 to 1.
export function shareOfYear(date: string) {
  const start = toDate(`${yearOf(date)}-01-01`).getTime();
  return (toDate(date).getTime() - start) / (365 * 24 * 60 * 60 * 1000);
}

// How we write dates: "Tue 29 Dec", "Tue 29", "Tue", "29 December".
const writer = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  });
  return (date: string) => format.format(toDate(date)).replace(",", "");
};
const monthName = writer({ month: "short" });
export const weekdayName = writer({ weekday: "short" });
export const longDate = writer({ day: "numeric", month: "long" });
const dayNumber = (date: string) => Number(date.slice(8));
export const shortDate = (date: string) =>
  `${dayNumber(date)} ${monthName(date).slice(0, 3)}`;
export const dayText = (date: string) =>
  `${weekdayName(date)} ${shortDate(date)}`;
export const dayWithoutMonth = (date: string) =>
  `${weekdayName(date)} ${dayNumber(date)}`;
export const rangeText = (dates: string[]) =>
  `${dayText(dates[0])} to ${dayText(dates[dates.length - 1])}`;

// Everything the pages need to know about time.
export function createCalendar(date: string) {
  // On a weekend or holiday we show the last working day.
  const closed = !isWorkday(date);
  const today = closed ? moveWorkdays(date, -1) : date;
  const nextMonday = addDays(mondayOf(date), 7);
  const weeks = Array.from({ length: WEEKS_AHEAD }, (_, week) =>
    addDays(nextMonday, week * 7),
  );
  const later: string[] = [];
  const end = addDays(weeks[WEEKS_AHEAD - 1], 6);
  for (let day = addDays(today, 1); day <= end; day = addDays(day, 1)) {
    if (isWorkday(day)) later.push(day);
  }
  return {
    today,
    closed,
    // The last five working days. The last one is today.
    days: Array.from({ length: WORKDAYS }, (_, day) =>
      moveWorkdays(today, day - WORKDAYS + 1),
    ),
    later, // all working days that come, up to the end of the last week
    weeks, // the Mondays of the next weeks
    requestWeek: weeks[1], // most vacation requests are for this week
  };
}
export type Calendar = ReturnType<typeof createCalendar>;
