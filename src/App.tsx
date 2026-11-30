import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import Footer from "./components/Footer";
import RouteRecovery from "./components/RouteRecovery";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import Search from "./pages/Search";
import Anime from "./pages/Anime";
import Title from "./pages/Title";
import Watch from "./pages/Watch";
import Person from "./pages/Person";
import Library from "./pages/Library";
import NotFound from "./pages/NotFound";
import Brand from "./pages/Brand";
import Franchises from "./pages/Franchises";
import { Privacy, Terms } from "./pages/Legal";

function RouteProgress() {
  const { pathname } = useLocation();
  return <div key={pathname} className="route-progress" aria-hidden="true" />;
}

function ReviewsRedirect() {
  const { kind, id } = useParams();
  return <Navigate to={`/title/${kind}/${id}`} replace />;
}

export default function App() {
  const loc = useLocation();
  useEffect(() => { document.documentElement.dataset.theme = "dark"; }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <RouteProgress />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <RouteRecovery key={loc.pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Browse kind="movie" />} />
          <Route path="/tv" element={<Browse kind="tv" />} />
          <Route path="/anime" element={<Anime />} />
          <Route path="/search" element={<Search />} />
          <Route path="/title/:kind/:id/reviews" element={<ReviewsRedirect />} />
          <Route path="/title/:kind/:id" element={<Title key={loc.pathname} />} />
          <Route path="/watch/:kind/:id" element={<Watch key={loc.pathname + loc.search} />} />
          <Route path="/watch/:kind/:id/:season/:episode" element={<Watch key={loc.pathname + loc.search} />} />
          <Route path="/person/:id" element={<Person />} />
          <Route path="/franchises" element={<Franchises />} />
          <Route path="/brand/:group/:id" element={<Brand />} />
          <Route path="/library" element={<Library />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </RouteRecovery>
      </main>
      <Footer />
    </>
  );
}
