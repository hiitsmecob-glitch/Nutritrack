import { Link, Route, Routes } from "react-router-dom";
import ChildrenPage from "./pages/ChildrenPage.jsx";
import ChildDetailPage from "./pages/ChildDetailPage.jsx";
import ChildFormPage from "./pages/ChildFormPage.jsx";
import { NotFound } from "./components/Status.jsx";

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="shell">
        <header className="topbar">
          <Link to="/" className="brand">NutriTrack</Link>
          <span className="muted">Child records</span>
        </header>
        <main id="main">
          <Routes>
            <Route path="/" element={<ChildrenPage />} />
            <Route path="/children/new" element={<ChildFormPage />} />
            <Route path="/children/:id" element={<ChildDetailPage />} />
            <Route path="/children/:id/edit" element={<ChildFormPage />} />
            <Route path="*" element={<NotFound what="page" />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
