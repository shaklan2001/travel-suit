# Upsell

Route: `/upsell` (group Book). Source: Travel & Hospitality Suite BRD, Upsell.

## Screens

| Tab | Route | BRD screen |
|---|---|---|
| Overview | `/upsell` | KPIs, brief, alerts, agents, workflows |
| Offer preview | `/upsell/queue` | W-UP-03: pick a booking and touchpoint, see offers and suppressions; what-if toggles |
| Fulfilment queue | `/upsell/fulfilment` | W-UP-06: sold upsells due today and exceptions |
| Performance and experiments | `/upsell/performance` | W-UP-04 and W-UP-05, holdout |
| Catalogue and rules | `/upsell/catalogue` | W-UP-01 and W-UP-02, with pricing and timing calculators |

## Code

- `src/data/upsell-engine.ts`: rules, catalogue UO-01..18, touchpoints, eligibility, relevance, ranking, upgrade and bundle pricing, flight timing, weather.
- `src/data/upsell-desk.ts`: 8 bookings, conversation presets, 12 sales, performance, experiments, holdout.
- `src/features/upsell/`: OfferPreview, Fulfilment, Performance, CatalogueRules.

## Sample bookings

- GBX7K2QM Rohit Sharma, family, Goa 20–23 Oct: the BRD's family journey.
  - A − 3: upgrade INR 1,900 a night (INR 6,726 total), early check-in, transfer (rain +2).
  - Half board is in cool-off; the kids' club is already bought.
  - Arrival day: INR 1,200 a night. Departure eve: late checkout to 15:00 and a transfer (pickup 16:45).
  - In stay, "pool, raining" gets the spa at INR 7,080. Towels get no offer, a negative mood gets no offer, and a requester aged 16 gets no spa.
- GBA3N7RS Kavya Rao, anniversary, Gold tier: Romance bundle (Ocean Suite part, after the free sea-view upgrade). Dinner and upgrade are suppressed as in the bundle; half board is already included.
- GBB1T9KC Sameer Kulkarni, business, 1 night, arriving by car at 22:00: parking only. No consent, so standalone messages are not sent.
- GBP2D6MA Rahul Verma, Dubai package: outreach call reads a tour and a transfer; insurance goes to WhatsApp only.
- GBD5X1KA Arjun Menon: disruption case DC-2201 open, all offers suspended.
- GBK4C8AD Anil Deshpande, room 305: complaint REQ-4830 open; the upgrade target has only the protected room left.
- GBO2K6TA Meera Pillai: OTA contract blocks offers.
- GBP8L3VD Ananya Iyer: booking on request, not confirmed.

Calculator defaults sit on the AC values: INR 3,500 × 3 nights at 3 days out with 60% occupancy, bundle INR 8,600 vs INR 10,000 (rejected), landing 10:14 (offered), flight 19:30 domestic (pickup 16:45), rain 59%.

The performance figures, overview KPIs and counts are placeholders.
