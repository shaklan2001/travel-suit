import type { Metadata } from "next";
import { VibriumForgePage } from "../../features/forge/VibriumForgePage";

export const metadata: Metadata = {
  title: "Vibrium Forge · Coming soon | Vibrium Travel Suite",
  description:
    "Vibrium Forge turns a process brief into agents and a deployed agentic workflow. Coming soon in Travel Suite.",
};

export default function ForgeRoute() {
  return <VibriumForgePage />;
}
