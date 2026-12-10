import { MissingProcess, ProcessFrame } from "../../components/layout/ProcessFrame";
import { getProcess } from "../../data/book";
import { CorporateQueue } from "../corporate/CorporateQueue";
import { DomesticQueue } from "../domestic/DomesticQueue";
import { ForexQueue } from "../forex/ForexQueue";
import { AuditQueue } from "../audit/AuditQueue";
import { ReservationDesk } from "../hotels/ReservationDesk";
import { BookingDesk } from "../booking/BookingDesk";
import { ArrivalsBoard } from "../prearrival/ArrivalsBoard";
import { LiveBoard } from "../concierge/LiveBoard";
import { CaseWorkspace } from "../disruption/CaseWorkspace";
import { OfferPreview } from "../upsell/OfferPreview";
import { Guest360 } from "../loyalty/Guest360";
import { TripPlanner } from "../planner/TripPlanner";

interface QueuePageProps {
  processId: string;
}

export function QueuePage({ processId }: QueuePageProps) {
  const processModule = getProcess(processId);

  if (!processModule) {
    return <MissingProcess />;
  }

  return (
    <ProcessFrame processModule={processModule}>
      {processModule.queueKind === "corporate" ? <CorporateQueue /> : null}
      {processModule.queueKind === "forex" ? <ForexQueue /> : null}
      {processModule.queueKind === "audit" ? <AuditQueue cases={processModule.cases} /> : null}
      {processModule.queueKind === "domestic" ? <DomesticQueue /> : null}
      {processModule.queueKind === "planner" ? <TripPlanner /> : null}
      {processModule.queueKind === "reservations" ? <ReservationDesk /> : null}
      {processModule.queueKind === "booking" ? <BookingDesk /> : null}
      {processModule.queueKind === "prearrival" ? <ArrivalsBoard /> : null}
      {processModule.queueKind === "concierge" ? <LiveBoard /> : null}
      {processModule.queueKind === "disruption" ? <CaseWorkspace /> : null}
      {processModule.queueKind === "upsell" ? <OfferPreview /> : null}
      {processModule.queueKind === "loyalty" ? <Guest360 /> : null}
    </ProcessFrame>
  );
}

