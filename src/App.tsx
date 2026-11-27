import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import Search from "./pages/Search";
import Title from "./pages/Title";
import Person from "./pages/Person";
import Library from "./pages/Library";
import { prefs } from "./lib/store";

export default function App() {
  const { theme } = prefs.use();
  const loc = useLocation();
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Browse kind="movie" />} />
          <Route path="/tv" element={<Browse kind="tv" />} />
          <Route path="/search" element={<Search />} />
          <Route path="/title/:kind/:id" element={<Title />} />
          <Route path="/person/:id" element={<Person />} />
          <Route path="/library" element={<Library />} />
          <Route path="*" element={<p className="empty">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
