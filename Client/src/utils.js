import { SEX_OPTIONS, NAME_MAX, ADDRESS_MAX } from "./constants.js";

export const isValidId = (id) => /^[1-9]\d*$/.test(String(id));

export const fullName = (c) =>
  [c.first_name, c.middle_name, c.last_name].filter(Boolean).join(" ");

// Dates from the API may look like "2021-03-05" or "2021-03-05T00:00:00.000Z".
// We only trust the date part and never convert time zones.
function parseDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}

const isRealDate = ({ y, m, d }) => {
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

export function toInputDate(value) {
  const p = parseDate(value);
  return p ? String(value).slice(0, 10) : "";
}

export function todayISO() {
  const n = new Date();
  const pad = (x) => String(x).padStart(2, "0");
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

export function formatDate(value) {
  const p = parseDate(value);
  if (!p || !isRealDate(p)) return "—";
  return new Date(p.y, p.m - 1, p.d).toLocaleDateString("en-PH", {
    year: "numeric", month: "long", day: "numeric",
  });
}

export function formatDateTime(value) {
  const d = new Date(value);
  return isNaN(d) ? "—" : d.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export function ageText(value) {
  const p = parseDate(value);
  if (!p || !isRealDate(p)) return "—";
  const now = new Date();
  let months = (now.getFullYear() - p.y) * 12 + (now.getMonth() + 1 - p.m);
  if (now.getDate() < p.d) months -= 1;
  if (months < 0) return "—";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} mo`;
  return rest ? `${years} yr ${rest} mo` : `${years} yr`;
}

// Same rules your server should enforce (FR7 / SR3).
export function validateChild(v) {
  const errors = {};
  const t = (s) => String(s ?? "").trim();

  const checkName = (field, label, required) => {
    const value = t(v[field]);
    if (required && !value) errors[field] = `${label} is required.`;
    else if (value.length > NAME_MAX) errors[field] = `${label} must be ${NAME_MAX} characters or fewer.`;
  };
  checkName("first_name", "First name", true);
  checkName("middle_name", "Middle name", false);
  checkName("last_name", "Last name", true);

  if (!v.birth_date) {
    errors.birth_date = "Birth date is required.";
  } else {
    const p = parseDate(v.birth_date);
    if (!p || !isRealDate(p)) errors.birth_date = "Enter a valid date.";
    else if (v.birth_date > todayISO()) errors.birth_date = "Birth date can't be in the future.";
  }

  if (!v.sex) errors.sex = "Select a sex.";
  else if (!SEX_OPTIONS.includes(v.sex)) errors.sex = "Select one of the listed options.";

  if (!v.barangay_id) errors.barangay_id = "Select a barangay.";

  if (!t(v.address)) errors.address = "Address is required.";
  else if (t(v.address).length > ADDRESS_MAX) errors.address = `Address must be ${ADDRESS_MAX} characters or fewer.`;

  return errors;
}
