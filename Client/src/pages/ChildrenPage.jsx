
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { deleteChild, getChildren } from "../api.js";
import { fullName } from "../utils.js";
import SearchFilters from "../components/SearchFilters.jsx";
import ChildTable from "../components/ChildTable.jsx";
import { ErrorState, Loading, Notice } from "../components/Status.jsx";

export default function ChildrenPage() {
  const location = useLocation();
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(
    location.state?.flash ? { kind: "success", text: location.state.flash } : null
  );

  const [search, setSearch] = useState("");
  const [zone, setZone] = useState("");
  const [sex, setSex] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const c = await getChildren();
      setChildren(c);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();

    return children.filter((c) => {
      const address = c.address || "";
      const zoneMatch = address.match(/(?:zone|purok)\s*(\d+)/i);
      const childZone = zoneMatch ? zoneMatch[1] : "";

      if (zone && childZone !== zone) return false;

      if (sex && c.sex !== (sex === "Male" ? "M" : "F")) return false;

      if (!q) return true;

      const haystack = [
        fullName(c),
        c.child_id,
        c.address,
        c.barangay_name
      ].filter(Boolean).join(" ").toLowerCase();

      return haystack.includes(q);
    });
  }, [children, search, zone, sex]);

  async function handleDelete(child) {
    if (!window.confirm(`Delete ${fullName(child)}? This can't be undone.`)) return;

    try {
      await deleteChild(child.child_record_id);
      setChildren((prev) =>
        prev.filter((c) => c.child_record_id !== child.child_record_id)
      );
      setNotice({ kind: "success", text: `${fullName(child)} was deleted.` });
    } catch (err) {
      setNotice({ kind: "error", text: err.message });
    }
  }

  function clearFilters() {
    setSearch("");
    setZone("");
    setSex("");
  }

  return (
    <section>
      <div className="page-head">
        <h1>Children</h1>
        <Link to="/children/new" className="btn primary">Add child</Link>
      </div>

      {notice && (
        <Notice kind={notice.kind} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {loading && <Loading />}
      {loadError && <ErrorState message={loadError} onRetry={load} />}

      {!loading && !loadError && (
        <>
          <SearchFilters
            search={search}
            onSearch={setSearch}
            zone={zone}
            onZone={setZone}
            sex={sex}
            onSex={setSex}
            onClear={clearFilters}
          />

          <p className="muted count" aria-live="polite">
            {visible.length} of {children.length} {children.length === 1 ? "child" : "children"}
          </p>

          {children.length === 0 ? (
            <p className="empty">No records yet. Use “Add child” to create the first one.</p>
          ) : visible.length === 0 ? (
            <p className="empty">No results match your search or filters.</p>
          ) : (
            <ChildTable rows={visible} onDelete={handleDelete} />
          )}
        </>
      )}
    </section>
  );
}
