import { Component, ReactNode } from "react";
import { Link } from "react-router-dom";

export default class RouteRecovery extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="page empty" aria-labelledby="route-error">
      <h1 id="route-error">This page couldn’t load</h1>
      <p>Try loading this view again or return to the catalogue.</p>
      <div className="title-actions recovery-actions">
        <button className="btn" onClick={() => this.setState({ failed: false })}>Try again</button>
        <button className="btn ghost" onClick={() => window.location.reload()}>Reload page</button>
        <Link className="btn ghost" to="/">Home</Link>
      </div>
    </section>;
  }
}
