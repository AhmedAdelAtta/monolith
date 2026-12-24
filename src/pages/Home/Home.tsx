import { useOutletContext } from "react-router-dom";

import type { LayoutContext } from "../../components/layout/MainLayout";

import Hero from "./components/Hero/Hero";
import Manifesto from "./components/Manifesto/Manifesto";
import SelectedWorks from "./components/SelectedWorks/SelectedWorks";
import Philosophy from "./components/Philosophy/Philosophy";
import StudioPreview from "./components/StudioPreview/StudioPreview";
import ContactCTA from "./components/ContactCTA/ContactCTA";

export default function Home() {
  const { ready } = useOutletContext<LayoutContext>();

  return (
    <>
      <Hero ready={ready} />
      <Manifesto />
      <SelectedWorks />
      <Philosophy />
      <StudioPreview />
      <ContactCTA />
    </>
  );
}
