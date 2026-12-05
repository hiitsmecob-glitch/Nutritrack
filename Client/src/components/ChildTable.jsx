
import { Link } from "react-router-dom";
import { fullName, ageText } from "../utils.js";

function ChildRow({ child, onDelete }) {
  const id = child.child_record_id;

  return (
    <tr>
      <td data-label="Child ID">
        {`NT-${String(child.child_record_id).padStart(4, "0")}`}
      </td>

      <td data-label="Name">
        <Link to={`/children/${id}`} className="name-link">
          {fullName(child)}
        </Link>
      </td>

      <td data-label="Age">
        {ageText(child.birth_date)}
      </td>

      <td data-label="Sex">
        {child.sex ?? "—"}
      </td>

      <td data-label="Barangay">
        {child.barangay_name ?? "—"}
      </td>

      <td className="actions">
        <Link to={`/children/${id}/edit`} className="btn">
          Edit
        </Link>

        <button
          type="button"
          className="danger"
          onClick={() => onDelete(child)}
        >
          Delete
        </button>
      </td>
    </tr>
  );
}

export default function ChildTable({ rows, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Child ID</th>
            <th>Name</th>
            <th>Age</th>
            <th>Sex</th>
            <th>Barangay</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((c) => (
            <ChildRow
              key={c.child_record_id}
              child={c}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
