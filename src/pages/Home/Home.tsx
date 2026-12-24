import { useOutletContext } from "react-router-dom";
import type { LayoutContext } from "../../components/layout/MainLayout";
import Hero from "./components/Hero/Hero";

export default function Home() {
  const { ready } = useOutletContext<LayoutContext>();

  return (
    <>
      <Hero ready={ready} />

      <section className="container section-spacing">
        <p className="technical-label">02 / The Monolith Principle</p>

        <h2 className="section-heading">
          Architecture
          <br />
          beyond form.
        </h2>
      </section>
    </>
  );
}
