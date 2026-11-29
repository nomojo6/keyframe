import { Link } from "react-router-dom";
import { Mark, Tagline } from "../components/Logo";

export default function NotFound() {
  return <section className="page not-found" aria-labelledby="not-found-heading">
    <span className="not-found-mark"><Mark size={72} /></span>
    <h1 id="not-found-heading">Page not found</h1>
    <Tagline />
    <p className="sub">Find a title through search or head back to the catalogue.</p>
    <div className="title-actions">
      <Link className="btn" to="/">Back to Home</Link>
      <Link className="btn ghost" to="/movies">Browse movies</Link>
      <Link className="btn ghost" to="/search">Search</Link>
    </div>
  </section>;
}
