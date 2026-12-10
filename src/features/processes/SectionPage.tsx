import { redirect } from "next/navigation";
import { MissingProcess, ProcessFrame } from "../../components/layout/ProcessFrame";
import { getProcess } from "../../data/book";
import { QuoteDesk } from "../planner/QuoteDesk";
import { TripDocuments } from "../planner/TripDocuments";
import { WidgetStudio } from "../planner/WidgetStudio";
import { BookingRules } from "../booking/BookingRules";
import { Conversations } from "../concierge/Conversations";
import { IntentLibrary } from "../concierge/IntentLibrary";
import { KnowledgeBase } from "../concierge/KnowledgeBase";
import { RoutingEscalation } from "../concierge/RoutingEscalation";
import { DisruptionBoard } from "../disruption/DisruptionBoard";
import { DisruptionRules } from "../disruption/DisruptionRules";
import { RefundsCare } from "../disruption/RefundsCare";
import { CatalogueRules } from "../upsell/CatalogueRules";
import { Fulfilment } from "../upsell/Fulfilment";
import { Performance } from "../upsell/Performance";
import { TriggersPolicy } from "../loyalty/TriggersPolicy";
import { ProgrammeService } from "../loyalty/ProgrammeService";
import { SegmentsPerformance } from "../loyalty/SegmentsPerformance";
import { PackageReadiness } from "../prearrival/PackageReadiness";
import { PreArrivalRules } from "../prearrival/PreArrivalRules";
import { VerificationReview } from "../prearrival/VerificationReview";
import { ConciergeOutreach } from "../booking/ConciergeOutreach";

interface SectionPageProps {
  processId: string;
  section: string;
}

/** A module's extra workspace tabs. Only the sections a module lists in extraTabs resolve. */
export function SectionPage({ processId, section }: SectionPageProps) {
  // The funnel moved onto the overview; keep old links working.
  if (processId === "planner" && section === "funnel") {
    redirect("/planner");
  }
  const processModule = getProcess(processId);
  if (!processModule || !processModule.extraTabs?.some((tab) => tab.slug === section)) {
    return <MissingProcess />;
  }

  return (
    <ProcessFrame processModule={processModule}>
      {processId === "planner" && section === "widget" ? <WidgetStudio /> : null}
      {processId === "planner" && section === "desk" ? <QuoteDesk /> : null}
      {processId === "planner" && section === "documents" ? <TripDocuments /> : null}
      {processId === "booking" && section === "outreach" ? <ConciergeOutreach /> : null}
      {processId === "booking" && section === "rules" ? <BookingRules /> : null}
      {processId === "prearrival" && section === "review" ? <VerificationReview /> : null}
      {processId === "prearrival" && section === "packages" ? <PackageReadiness /> : null}
      {processId === "prearrival" && section === "rules" ? <PreArrivalRules /> : null}
      {processId === "concierge" && section === "conversations" ? <Conversations /> : null}
      {processId === "concierge" && section === "intents" ? <IntentLibrary /> : null}
      {processId === "concierge" && section === "knowledge" ? <KnowledgeBase /> : null}
      {processId === "concierge" && section === "routing" ? <RoutingEscalation /> : null}
      {processId === "disruption" && section === "events" ? <DisruptionBoard /> : null}
      {processId === "disruption" && section === "refunds" ? <RefundsCare /> : null}
      {processId === "disruption" && section === "rules" ? <DisruptionRules /> : null}
      {processId === "upsell" && section === "fulfilment" ? <Fulfilment /> : null}
      {processId === "upsell" && section === "performance" ? <Performance /> : null}
      {processId === "upsell" && section === "catalogue" ? <CatalogueRules /> : null}
      {processId === "loyalty" && section === "triggers" ? <TriggersPolicy /> : null}
      {processId === "loyalty" && section === "programme" ? <ProgrammeService /> : null}
      {processId === "loyalty" && section === "performance" ? <SegmentsPerformance /> : null}
    </ProcessFrame>
  );
}
