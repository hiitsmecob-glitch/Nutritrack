
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteChild, getBarangays, getChild } from "../api.js";
import {
  ageText,
  formatDate,
  formatDateTime,
  fullName,
  isValidId
} from "../utils.js";
import {
  ErrorState,
  Loading,
  NotFound,
  Notice
} from "../components/Status.jsx";

export default function ChildDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [child, setChild] = useState(null);
  const [barangays, setBarangays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!isValidId(id)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const [c, b] = await Promise.all([
          getChild(id),
          getBarangays()
        ]);

        if (cancelled) return;

        setChild(c);
        setBarangays(b);
      } catch (err) {
        if (cancelled) return;

        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleDelete() {
    if (!window.confirm(`Delete ${fullName(child)}? This can't be undone.`)) {
      return;
    }

    try {
      await deleteChild(id);

      navigate("/", {
        state: {
          flash: `${fullName(child)} was deleted.`
        }
      });
    } catch (err) {
      setActionError(err.message);
    }
  }

  if (loading) return <Loading />;
  if (notFound) return <NotFound what="child record" />;
  if (error) return <ErrorState message={error} />;

  const barangay = barangays.find(
    (b) => String(b.barangay_id) === String(child.barangay_id)
  );

  const formattedChildId = `NT-${String(
    child.child_record_id
  ).padStart(4, "0")}`;

  const rows = [
    ["Child ID", formattedChildId],
    ["Birth date", formatDate(child.birth_date)],
    ["Age", ageText(child.birth_date)],
    ["Sex", child.sex],
    ["Barangay", barangay?.barangay_name],
    ["Address", child.address],
    ["Record created", formatDateTime(child.created_at)]
  ];

  return (
    <section>
      <Link to="/" className="back">
        ← Back to the list
      </Link>

      <h1>{fullName(child)}</h1>

      {location.state?.flash && (
        <Notice>{location.state.flash}</Notice>
      )}

      {actionError && (
        <Notice kind="error">{actionError}</Notice>
      )}

      <dl className="details">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>

      <div className="actions left">
        <Link
          to={`/children/${id}/edit`}
          className="btn primary"
        >
          Edit
        </Link>

        <button
          type="button"
          className="danger"
          onClick={handleDelete}
        >
          Delete
        </button>
      </div>
    </section>
  );
}
