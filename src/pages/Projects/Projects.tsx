import { Link } from "react-router-dom";

export default function Projects() {
  return (
    <section className="container section-spacing">
      <p className="technical-label">02 / Project archive</p>

      <h1 className="display-heading">Selected works.</h1>

      <Link to="/projects/the-void">Explore The Void</Link>
    </section>
  );
}
