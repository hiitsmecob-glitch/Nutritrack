
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  SEX_OPTIONS,
  NAME_MAX,
  ADDRESS_MAX,
} from "../constants.js";
import {
  NAME_EXTENSIONS,
  todayISO,
  validateChild,
} from "../utils.js";
import { Notice } from "./Status.jsx";

export default function ChildForm({
  initial,
  barangays,
  submitLabel,
  cancelTo,
  onSubmit,
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const change = (name) => (e) => {
    setValues((previous) => ({
      ...previous,
      [name]: e.target.value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));
  };

  const field = (name) => ({
    id: name,
    name,
    value: values[name] ?? "",
    onChange: change(name),
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name]
      ? `${name}-error`
      : undefined,
  });

  const fieldError = (name) =>
    errors[name] ? (
      <p className="field-error" id={`${name}-error`}>
        {errors[name]}
      </p>
    ) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError(null);

    const found = validateChild(values);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(first)?.focus();
      return;
    }

    setSaving(true);

    try {
      const payload = {
        barangay_id: values.barangay_id,
        first_name: values.first_name.trim(),
        middle_name: values.middle_name.trim(),
        last_name: values.last_name.trim(),

        // Optional name extension
        name_extension: values.name_extension?.trim() || null,

        birth_date: values.birth_date,

        sex:
          values.sex === "Male"
            ? "M"
            : values.sex === "Female"
              ? "F"
              : values.sex,

        address: values.address.trim(),
      };

      await onSubmit(payload);
    } catch (err) {
      setFormError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <Notice kind="error">
          {formError.message || "Failed to save child record."}

          {formError.errors?.length > 0 && (
            <ul>
              {formError.errors.map((message, index) => (
                <li key={index}>{message}</li>
              ))}
            </ul>
          )}
        </Notice>
      )}

      <div className="row">
        <label>
          <span>First name *</span>
          <input
            type="text"
            maxLength={NAME_MAX}
            autoComplete="off"
            required
            {...field("first_name")}
          />
          {fieldError("first_name")}
        </label>

        <label>
          <span>Middle name</span>
          <input
            type="text"
            maxLength={NAME_MAX}
            autoComplete="off"
            {...field("middle_name")}
          />
          {fieldError("middle_name")}
        </label>

        <label>
          <span>Last name *</span>
          <input
            type="text"
            maxLength={NAME_MAX}
            autoComplete="off"
            required
            {...field("last_name")}
          />
          {fieldError("last_name")}
        </label>
      </div>

      {/* NAME EXTENSION */}
      <div className="row">
        <label>
          <span>Name Extension (Optional)</span>
          <select {...field("name_extension")}>
            <option value="">None</option>

            {NAME_EXTENSIONS.map((extension) => (
              <option key={extension} value={extension}>
                {extension}
              </option>
            ))}
          </select>

          {fieldError("name_extension")}
        </label>
      </div>

      <div className="row">
        <label>
          <span>Birth date *</span>
          <input
            type="date"
            max={todayISO()}
            required
            {...field("birth_date")}
          />
          {fieldError("birth_date")}
        </label>

        <label>
          <span>Sex *</span>
          <select required {...field("sex")}>
            <option value="" disabled>
              Select sex
            </option>

            {SEX_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {fieldError("sex")}
        </label>

        <label>
          <span>Barangay *</span>
          <select required {...field("barangay_id")}>
            <option value="" disabled>
              Select barangay
            </option>

            {barangays.map((barangay) => (
              <option
                key={barangay.barangay_id}
                value={String(barangay.barangay_id)}
              >
                {barangay.barangay_name}
              </option>
            ))}
          </select>
          {fieldError("barangay_id")}
        </label>
      </div>

      <label>
        <span>Address *</span>
        <textarea
          rows={3}
          maxLength={ADDRESS_MAX}
          required
          {...field("address")}
        />
        {fieldError("address")}
      </label>

      <div className="actions left">
        <button
          type="submit"
          className="primary"
          disabled={saving}
        >
          {saving ? "Saving..." : submitLabel}
        </button>

        <Link to={cancelTo} className="btn">
          Cancel
        </Link>
      </div>
    </form>
  );
}
