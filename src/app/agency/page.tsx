import type { Metadata } from "next";
import { TravelAgencyPage } from "../../features/agency/TravelAgencyPage";

export const metadata: Metadata = {
  title: "Travel agents · Coming soon | Vibrium Travel Suite",
  description: "Onboard partner travel agents for enquiries and package share. Coming soon.",
};

export default function AgencyRoute() {
  return <TravelAgencyPage />;
}
