import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer";
import RouteRecovery from "./components/RouteRecovery";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import Search from "./pages/Search";
import Reviews from "./pages/Reviews";
import Anime from "./pages/Anime";
import Trailers from "./pages/Trailers";
import Title from "./pages/Title";
import Watch from "./pages/Watch";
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
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <RouteRecovery key={loc.pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Browse kind="movie" />} />
          <Route path="/tv" element={<Browse kind="tv" />} />
          <Route path="/anime" element={<Anime />} />
          <Route path="/trailers" element={<Trailers />} />
          <Route path="/search" element={<Search />} />
          <Route path="/title/:kind/:id/reviews" element={<Reviews />} />
          <Route path="/title/:kind/:id" element={<Title key={loc.pathname} />} />
          <Route path="/watch/:kind/:id" element={<Watch key={loc.pathname + loc.search} />} />
          <Route path="/watch/:kind/:id/:season/:episode" element={<Watch key={loc.pathname + loc.search} />} />
          <Route path="/person/:id" element={<Person />} />
          <Route path="/library" element={<Library />} />
          <Route path="*" element={<section className="empty"><h1>Page not found</h1><p>Find a title through search or return to the catalogue.</p><Link className="btn" to="/">Back to Home</Link> <Link className="btn ghost" to="/movies">Browse movies</Link> <Link className="btn ghost" to="/search">Search</Link></section>} />
        </Routes>
        </RouteRecovery>
      </main>
      <Footer />
    </>
  );
}
