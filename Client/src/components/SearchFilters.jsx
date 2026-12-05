
import { SEX_OPTIONS } from "../constants.js";

export default function SearchFilters({
  search, onSearch, zone, onZone, sex, onSex, onClear,
}) {
  const active = search || zone || sex;

  return (
    <div className="filters">
      <label className="grow">
        <span className="sr-only">Search children</span>
        <input
          type="search"
          placeholder="Search by name, child ID, address or zone"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </label>

      <label>
        <span className="sr-only">Filter by zone</span>
        <select value={zone} onChange={(e) => onZone(e.target.value)}>
          <option value="">All zones</option>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={String(n)}>Zone {n}</option>
          ))}
        </select>
      </label>

      <label>
        <span className="sr-only">Filter by sex</span>
        <select value={sex} onChange={(e) => onSex(e.target.value)}>
          <option value="">All sexes</option>
          {SEX_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      {active && (
        <button type="button" onClick={onClear}>Clear</button>
      )}
    </div>
  );
}
