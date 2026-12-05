
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createChild,
  getBarangays,
  getChild,
  updateChild,
} from "../api.js";
import { fullName, isValidId, toInputDate } from "../utils.js";
import ChildForm from "../components/ChildForm.jsx";
import { ErrorState, Loading, NotFound } from "../components/Status.jsx";

const BLANK = {
  first_name: "",
  middle_name: "",
  last_name: "",
  birth_date: "",
  sex: "",
  barangay_id: "",
  address: "",
};

export default function ChildFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();

  const [barangays, setBarangays] = useState([]);
  const [initial, setInitial] = useState(BLANK);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editing && !isValidId(id)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadData() {
      try {
        const [barangayData, childData] = await Promise.all([
          getBarangays(),
          editing ? getChild(id) : Promise.resolve(null),
        ]);

        if (cancelled) return;

        setBarangays(barangayData);

        if (childData) {
          setInitial({
            first_name: childData.first_name ?? "",
            middle_name: childData.middle_name ?? "",
            last_name: childData.last_name ?? "",
            birth_date: toInputDate(childData.birth_date),
            sex:
              childData.sex === "M"
                ? "Male"
                : childData.sex === "F"
                  ? "Female"
                  : childData.sex ?? "",
            barangay_id:
              childData.barangay_id != null
                ? String(childData.barangay_id)
                : "",
            address: childData.address ?? "",
          });
        }
      } catch (err) {
        if (cancelled) return;

        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || "Failed to load child information.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [id, editing]);

  async function handleSubmit(payload) {
    if (editing) {
      await updateChild(id, payload);

      navigate(`/children/${id}`, {
        state: { flash: "Changes saved." },
      });
    } else {
      const created = await createChild(payload);

      navigate("/", {
        state: { flash: `${fullName(created)} was added.` },
      });
    }
  }

  if (loading) return <Loading />;
  if (notFound) return <NotFound what="child record" />;
  if (error) return <ErrorState message={error} />;

  return (
    <section>
      <h1>{editing ? "Edit child" : "Add child"}</h1>

      <ChildForm
        initial={initial}
        barangays={barangays}
        submitLabel={editing ? "Save changes" : "Add child"}
        cancelTo={editing ? `/children/${id}` : "/"}
        onSubmit={handleSubmit}
      />
    </section>
  );
}
