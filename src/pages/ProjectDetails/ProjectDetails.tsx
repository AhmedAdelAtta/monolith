import { useParams } from "react-router-dom";

export default function ProjectDetails() {
  const { slug } = useParams();

  return (
    <section className="container section-spacing">
      <p className="technical-label">Project case study</p>

      <h1 className="section-heading">{slug?.replace(/-/g, " ")}</h1>
    </section>
  );
}
