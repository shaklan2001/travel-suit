Hi Vaskar, Abhas,

 

Kindly find complete scope we are working on email.

Project Scope – AI-Enabled Email Automation for Corporate Travel

1. Project Objective

The objective of this Proof of Concept (POC) is to demonstrate an AI-enabled, email-driven corporate travel assistant that can understand traveller requests received through email, identify the required action, interact with the TravelOne APIs to retrieve travel options, generate and communicate quotations, and prepare the required booking/ticketing payload.

The solution will use AI to interpret unstructured email conversations while ensuring that business rules, customer-specific requirements, duplicate requests, approvals, and changes are appropriately managed.

The POC will initially focus on Corporate Travel / CT-BT flight booking scenarios, with the architecture designed to support expansion to other travel and service-quality use cases.

2. In-Scope Capabilities

2.1 Email Intake and Understanding

The AI solution will:

Read and interpret incoming corporate travel emails.
Identify the traveller, requester, travel dates, origin, destination, trip type, number of passengers, preferred travel timings, cabin/class and other relevant requirements.
Understand unstructured requests and short responses such as "please proceed", "book the 7 PM option", or "please change the flight".
Identify whether an email represents:
A new travel request
A modification to an existing request
A confirmation/approval
A follow-up
A cancellation
An FYI/internal communication
A request requiring human intervention.
Extract relevant information from the complete email conversation rather than relying only on the latest email.
2.2 Email Classification and Decisioning

The solution will classify emails and determine the appropriate next action.

The AI will evaluate:

Sender and recipient context.
To/CC participation.
Existing conversation/request context.
Traveller identity.
Previous actions and responses.
Current status of the travel request.
Business rules and customer-specific policies.
The solution will avoid responding to emails that are identified as FYI, internal communications, duplicate messages or messages that do not require an AI action.

Where confidence is insufficient or the requested action is outside the defined business rules, the request will be routed for human intervention.

2.3 Conversation and Request Management

The solution will maintain a logical single request/case context across an email conversation.

It will address scenarios where:

Subject lines change.
Emails are forwarded.
Multiple people participate in the same conversation.
Customers send multiple follow-ups.
Partial confirmations are received.
Multiple email threads relate to the same travel requirement.
The solution will attempt to identify and associate related emails with the same travel request and prevent duplicate processing or parallel booking actions.

2.4 Travel Search Integration

The POC will integrate with the TravelOne UAT flight-search APIs provided by Thomas Cook/SOTC.

The solution will demonstrate the ability to:

Authenticate with the TravelOne environment.
Generate/use the required authentication token or supported authentication mechanism.
Retrieve the relevant traveller information where required.
Perform the required emulation/context setup.
Execute a flight search.
Receive and interpret the flight-search response.
Convert the API response into a customer-friendly quotation.
The integration will initially be limited to the APIs and UAT credentials/endpoints made available by the Thomas Cook/SOTC team.

2.5 Quotation Generation and Communication

Based on the search response, the AI solution will:

Identify relevant flight options.
Present flight details in an understandable format.
Generate a quotation response.
Communicate the quotation through email.
Maintain the relationship between the quotation and the underlying travel request.
The quotation format may be configured to support customer/business-specific requirements.

2.6 Customer-Specific Rules and Communication

The solution will support configurable business rules for different customers/business units, including, where provided:

Preferred airlines.
Cabin/class requirements.
Travel policy constraints.
Communication formats.
Approval requirements.
Customer-specific quotation formats.
Escalation rules.
The POC will demonstrate the concept using a defined set of sample business rules rather than attempting to implement every customer-specific policy.

2.7 Modification and Follow-Up Requests

The solution will demonstrate handling of common traveller responses after a quotation, such as:

"Please proceed."
"Please send options around 7 PM."
"Can you give me a cheaper option?"
"Change the departure time."
"Please provide another airline."
"I need to travel tomorrow instead."
The AI will identify the change, update the request context and trigger the appropriate downstream action.

2.8 Fare and Availability Revalidation

The solution will recognise that flight fares and availability can change between:

Initial search.
Quotation.
Customer confirmation.
Final ticketing.
Before the final booking/ticketing stage, the solution will support a revalidation step through the available TravelOne functionality.

If the fare or availability has changed, the AI will:

Identify the change.
Communicate the revised information to the traveller.
Seek the required confirmation/approval where applicable.
Avoid proceeding with an outdated quotation.
Actual fare-change handling, approval and downstream booking logic will remain governed by TravelOne/business processes.

2.9 Booking/Ticketing Payload

Once the traveller has confirmed the selected option and the applicable business conditions are satisfied, the solution will:

Prepare the required booking/ticketing payload.
Populate the payload using the information collected during the email conversation and travel search.
Validate that the required information is available.
Pass the payload to the agreed TravelOne API/interface, subject to availability and access to the required booking APIs.
The POC will focus on payload creation and integration readiness. Final ticketing execution will be subject to the TravelOne API, business rules, approvals and access provided by Thomas Cook/SOTC.

2.10 Exception Handling and Human-in-the-Loop

The solution will identify scenarios where automated processing should stop and a human should intervene.

Examples include:

Ambiguous traveller instructions.
Conflicting instructions within an email thread.
Insufficient traveller information.
Low AI confidence.
Unsupported travel requirements.
Fare changes requiring business approval.
API errors.
Authentication failures.
Booking/ticketing exceptions.
Requests outside configured business rules.
In such cases, the solution will not independently execute a potentially incorrect booking action and will instead initiate the agreed escalation process.

 

3. End-to-End POC Flow

The proposed POC flow will be:

Traveller Email → AI Email Understanding → Request/Conversation Identification → Intent & Data Extraction → Business Rule Validation → TravelOne Search → Flight Options → AI-Generated Quote → Traveller Response → Change/Confirmation Detection → Revalidation → Booking Payload → TravelOne API → Booking/Ticketing Process

Where required:

Exception → Human Review/Approval → Resume Process

4. Initial POC Scenario

The primary demonstration scenario will be a corporate traveller requesting a flight journey, for example:

Delhi → Mumbai
Economy class
Specified travel date
Preferred morning/evening timing
One or more travellers
The AI will interpret the email, perform the flight search, present available options, communicate the quotation, interpret the traveller's subsequent response and demonstrate the next step in the booking flow.

A second scenario will demonstrate a change request, such as the traveller subsequently requesting a different departure time or flight option.

A third scenario will demonstrate fare/availability change and revalidation before proceeding towards ticketing.

5. Out of Scope for Initial POC

The following are outside the initial POC scope unless separately agreed:

Full production deployment across all customers/business units.
Complete automation of every corporate travel policy.
Implementation of every possible airline/hotel/travel supplier API.
Development or modification of the TravelOne platform itself.
Changes to TravelOne's approval, fare-change or ticketing processes.
Replacement of existing TravelOne approval workflows.
Payment processing.
Refund processing.
Complex post-ticket servicing.
Complete hotel, visa, forex or other non-flight workflows.
Production-grade SLA, high availability and disaster recovery implementation.
Full-scale migration of historical email data.
Autonomous execution of high-risk or ambiguous booking actions without appropriate controls.
6. Responsibilities and Dependencies

Oracle / AI Solution Team

Oracle will be responsible for:

AI/email-agent solution design.
Email understanding and classification.
Conversation/request identification.
AI-driven decisioning within the agreed scope.
Integration with the provided APIs.
Flight-search orchestration.
Quotation generation.
Demonstration of modification and revalidation scenarios.
Booking/ticketing payload generation.
POC testing and demonstration.
Thomas Cook / SOTC / Business & IT Teams

Thomas Cook/SOTC will provide:

TravelOne UAT API endpoints.
Valid and functioning authentication credentials.
Search API access.
Traveller/emulation APIs where required.
Booking/ticketing API specifications and access, where included in the POC.
Sample business rules and customer-specific policies.
Approval requirements and decision criteria where applicable.
Sample email conversations/use cases.
Clarification of expected business outcomes.
UAT support and validation of the demonstrated process.
7. Key Assumptions

TravelOne UAT APIs will be available and stable during the POC.
Required API credentials and authentication mechanisms will be provided by Thomas Cook/SOTC.
API documentation and sample requests/responses will be made available.
Required booking/ticketing APIs will be provided if booking execution is included in the agreed POC.
Business rules required for the POC will be documented and agreed before configuration.
Final booking, approval and fare-change processing remains governed by the existing TravelOne/business process.
The AI solution will operate within the permissions and API capabilities provided to it.
8. POC Success Criteria

The POC will be considered successful when the solution can demonstrate:

Correct identification of a new travel request from an email.
Accurate extraction of key travel requirements.
Identification and linking of related email conversations.
Avoidance of duplicate/parallel processing.
Correct classification of customer responses and modifications.
Successful invocation of the TravelOne search API.
Generation of meaningful flight options and quotation.
Application of defined business/customer rules.
Detection and handling of fare/availability changes.
Appropriate human escalation for ambiguous or exceptional scenarios.
Generation of the required booking/ticketing payload.
Demonstration of the complete flow using representative CT-BT scenarios.
9. Future Scope

Following successful completion of the POC, the solution can be extended to:

Production deployment.
Additional corporate customers and business units.
Hotel and other travel products.
Complete booking and ticketing automation.
Post-booking servicing.
Cancellation and amendment workflows.
Approval orchestration.
Multi-channel traveller interaction.
Advanced analytics and service-quality monitoring.
Broader Service Quality and Foreign Exchange use cases.
10. Proposed Scope Boundary

The key principle for the POC is:

Oracle AI will provide the intelligence, email understanding, orchestration, communication, and payload generation, while TravelOne will remain the system of record and execution platform for travel search, approvals, fare changes and downstream booking/ticketing processes.

This boundary will allow the POC to demonstrate the value of AI-driven email automation without attempting to replace the existing TravelOne business processes.

 

 

 

 