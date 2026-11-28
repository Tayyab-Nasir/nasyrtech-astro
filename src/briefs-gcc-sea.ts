import type { MarketBrief } from './market-briefs';

export const gccSeaBriefs: Record<string, MarketBrief> = {
  'riyadh': {
    headline: "Take a book rights enquiry",
    context: "The business zone at Riyadh International Book Fair brings together publishers, literary agents and translators to discuss rights.",
    scenario: "A visiting editor remembers a cover but needs to know whether the Arabic translation rights are available for a particular territory. A title page could show the correct edition and send the language, territory and format to the person who handles rights.",
    source: {
      label: "Saudi Press Agency, rights trading at Riyadh International Book Fair",
      url: "https://www.spa.gov.sa/N2416559",
    },
    services: {
      website: {
        slug: 'content-management',
        text: "Give each title its own page with a cover, synopsis, sample and rights contact. Let an editor filter the catalog by genre and original language.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send the title identifier, requested language and territory to the rights manager. Leave availability and terms for that person to confirm.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Send editors who requested a list a short selection in their genre, linking each cover to its title record.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Make a captioned book preview from cleared cover artwork and a short excerpt. End on the exact edition and rights contact.",
      },
    },
    checklist: [
      "A title list with edition identifiers",
      "Sample pages cleared for public sharing",
      "Who can confirm rights for each language and territory",
    ],
    question: "What if a title’s translation rights change during the fair?",
    answer: "Link the stand’s QR code to an editable title page. Put the contact for current availability there, and keep the specific rights already discussed in the editor’s enquiry record.",
  },
  'jeddah': {
    headline: "Help visitors choose a walking route",
    context: "Historic Jeddah contains traditional souks and distinctive tower houses with wooden roshan.",
    scenario: "A family choosing a guided walk might have an afternoon free and a stroller with them. A tour page can show the route length, places to rest and a meeting-point photo so they can decide which walk to enquire about.",
    source: {
      label: "UNESCO, Historic Jeddah",
      url: "https://whc.unesco.org/en/list/1361/",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Give each walk a route summary, starting point, duration and any steps or narrow passages your guide has checked in person.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Pass the walk, preferred date, group size and any access questions to the guide who can confirm a place.",
      },
      marketing: {
        slug: 'seo',
        text: "Write separate pages for genuinely different routes, with useful search details such as the market visited and where the walk begins.",
      },
      animation: {
        slug: '2d-animation',
        text: "Animate the approach from a well-known landmark to the meeting point, then hold on a real photo of the entrance.",
      },
    },
    checklist: [
      "A route the guide has recently walked",
      "Meeting-point and entrance photographs",
      "Group limits and who confirms departures",
    ],
    question: "How do we keep a walking-tour page useful when the route changes?",
    answer: "Put detours, meeting times and temporary access changes in editable text. Keep the more durable route introduction in the animation, and show an update date beside the current directions.",
  },
  'doha': {
    headline: "Give a curator a loan-ready object record",
    context: "Design Doha’s biennial brings exhibitions, commissions and design objects into venues across the city, including Msheireb Downtown Doha.",
    scenario: "A curator looking at a sculptural seat needs to know its dimensions, materials and installation footprint before proposing it for a show. A gallery could send one object record to the curator and the exhibition installer.",
    source: {
      label: "Design Doha, the biennial programme",
      url: "https://designdoha.org.qa/en/biennial/",
    },
    services: {
      website: {
        slug: 'content-management',
        text: "Publish an object sheet with the maker’s credit, dimensions, weight, installation photographs and a loan contact.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Attach the selected work, venue, proposed dates and installation questions to a loan request for the registrar.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Give curators who asked for a preview a short, illustrated selection with a direct link to each object sheet.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Show how the piece occupies a room using the artist’s approved dimensions. Label a proposed installation as a visualisation.",
      },
    },
    checklist: [
      "An object record approved by the maker",
      "Reference images and dimensions",
      "The registrar who can discuss the requested dates",
    ],
    question: "Can we publish the object before a loan is agreed?",
    answer: "An object page can invite an enquiry and show material approved for public viewing. Keep loan availability, handling instructions and agreements with the registrar until the venue and dates are known.",
  },
  'kuwait-city': {
    headline: "Choose the right weaving class",
    context: "Sadu House in Kuwait City presents Kuwait’s Bedouin weaving heritage through textiles and an account of how the craft is practised.",
    scenario: "A textile teacher offering introductory classes could show the piece a beginner will finish and how much loom time the session includes. That helps someone choose between a first lesson and a class that assumes they can already set up a loom.",
    source: {
      label: "Al Sadu Society, Sadu House museum",
      url: "https://alsadu.org.kw/museum/",
    },
    services: {
      website: {
        slug: 'wordpress-webflow',
        text: "Create an editable class page with a photo of the finished piece, materials provided, session language and required experience.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Keep a separate waitlist for each class. When a place opens, let staff offer it to the next interested participant.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Send a materials list to enrolled makers and the next beginner dates to people who asked to hear about them.",
      },
      animation: {
        slug: '2d-animation',
        text: "Use the instructor’s own sample to illustrate how a plain arrangement of threads becomes the class project. Credit the maker.",
      },
    },
    checklist: [
      "A sample made in the beginner class",
      "Class size, language and materials included",
      "Who manages places and the waitlist",
    ],
    question: "Should someone on a workshop waitlist receive a booking confirmation?",
    answer: "Send a waitlist acknowledgement naming the class and explaining how a place will be offered. Only send the booking details once the participant accepts an available seat.",
  },
  'manama': {
    headline: "Reserve the right piece for a viewing",
    context: "Manama Souq is a centre for gold craftsmanship, with shops selling necklaces, bracelets and rings.",
    scenario: "A buyer choosing earrings to accompany a necklace might compare the finish and fastening online, then ask to see two pairs together. An appointment request should reach the shop with both references, the preferred day and the buyer’s question.",
    source: {
      label: "Bahrain Tourism, Manama Souq",
      url: "https://www.bahrain.com/en/manama-souq",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Show each pair at scale, with its finish, fastening and a reference the buyer can bring into the shop.",
      },
      automation: {
        slug: 'inventory-automation',
        text: "Check the requested references against the shop’s stock record and ask staff to confirm the viewing before sending a time.",
      },
      marketing: {
        slug: 'paid-social',
        text: "Link each collection advert to the actual pieces featured and a request to view them together.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Create a slow product turn from supplied geometry or approved photographs to reveal the side profile and fastening.",
      },
    },
    checklist: [
      "References for a small collection",
      "Photographs showing scale, finish and clasps",
      "How the shop confirms holds and viewing times",
    ],
    question: "Can a viewing request hold jewellery across two branches?",
    answer: "First confirm which branch has each piece and whether transfers are available. Show the requested references on the confirmation and let a member of staff agree where and when the buyer can see both.",
  },
  'muscat': {
    headline: "Give a group organiser a clear ticket request",
    context: "Royal Opera House Muscat distinguishes single-ticket purchases from group sales and publishes separate guidance for attendees.",
    scenario: "A school arranging a performance visit may need adjacent seats and a coach drop-off point before approving the trip. An arts presenter could collect the group’s requirements in one request for the box office.",
    source: {
      label: "Royal Opera House Muscat, ticket and visitor questions",
      url: "https://www.rohmuscat.org.om/en/faq",
    },
    services: {
      website: {
        slug: 'wordpress-webflow',
        text: "List the performance, running time, interval and access contact on an event page, with the group enquiry beside individual tickets.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send the date, numbers of pupils and adults, and seating questions to the box office as one group request.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Send teachers who asked about a school programme a list of suitable dates and the details needed for a group quote.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Make a captioned arrival guide showing the group entrance, meeting point and route to the auditorium.",
      },
    },
    checklist: [
      "A representative event listing",
      "The box office’s group request fields",
      "Current entrance and drop-off information",
    ],
    question: "Can schools request seats before they know the final headcount?",
    answer: "Ask for an estimated range and the date the organiser expects final numbers. The box office can then explain when seats can be held, the deadline for confirmation and who needs to approve changes.",
  },
  'abu-dhabi': {
    headline: "Help someone choose an experience as a gift",
    context: "Yas Marina Circuit on Yas Island in Abu Dhabi offers experiences for drivers and passengers.",
    scenario: "Someone buying a gift may know the recipient loves cars without knowing which date they can attend. An experience operator could compare passenger rides, driving sessions and its own voucher terms before asking the buyer to choose.",
    source: {
      label: "Yas Island, Yas Marina Circuit experiences",
      url: "https://www.yasisland.com/en/things-to-do/get-active/yas-marina-circuit",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Present who takes the wheel, what the experience includes and whether the purchaser or recipient chooses the session date.",
      },
      automation: {
        slug: 'ecommerce-automation',
        text: "Connect the gift order to the correct voucher and send redemption instructions to the address the purchaser selects.",
      },
      marketing: {
        slug: 'google-ads-ppc',
        text: "Match gift searches to a voucher page and date-specific searches to the session calendar.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Preview the visit from arrival through check-in and the activity. Mark which moments belong to the passenger and driver options.",
      },
    },
    checklist: [
      "The experiences that can be purchased as gifts",
      "Current redemption terms and booking platform",
      "The delivery choices for a surprise gift",
    ],
    question: "What happens if the recipient chooses a different experience?",
    answer: "Put the operator’s exchange rules beside the voucher purchase. If changes require approval, pass the order reference and requested session to the team that handles exchanges before changing the booking.",
  },
  'singapore': {
    headline: "Compare a component exchange with a repair",
    context: "Singapore’s Seletar Aerospace Park brings together aircraft maintenance, repair and overhaul businesses alongside manufacturers and training providers.",
    scenario: "An airline purchasing team may need to compare an exchange unit with sending its own component away for repair. A supplier’s site could collect the part reference and required date, then send the enquiry to someone who can check stock and terms.",
    source: {
      label: "JTC, Seletar Aerospace Park",
      url: "https://www.jtc.gov.sg/find-land/jtc-key-estates/seletar-aerospace-park/",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Give each supported component family an enquiry page with separate choices for repair, exchange and outright purchase.",
      },
      automation: {
        slug: 'inventory-automation',
        text: "Attach the requested part number and date to a stock check. Flag an uncertain match for a specialist before anyone quotes.",
      },
      marketing: {
        slug: 'seo',
        text: "Build pages around the component families the supplier actually supports, with links between related exchange and repair options.",
      },
      animation: {
        slug: 'animated-explainer-videos',
        text: "Use a two-part timeline to explain when an exchange unit ships and when the buyer returns the original under the agreed terms.",
      },
    },
    checklist: [
      "A component family with current sales references",
      "Which items the team sells, repairs or exchanges",
      "Who reviews availability and documents before quoting",
    ],
    question: "Should a parts website show an exchange unit as immediately available?",
    answer: "Only show availability that the supplier can keep current. Where condition, documentation or a reservation still needs checking, offer a stock enquiry and give the purchasing team a written confirmation.",
  },
  'kuala-lumpur': {
    headline: "Turn a runway look into an order",
    context: "Kuala Lumpur Fashion Week showcases Malaysian designers. Tourism Malaysia documented a runway collection presented with Suria KLCC at the opening of the 2025 edition.",
    scenario: "A shopper who saved a runway photograph might want the jacket, but not the matching trousers. A designer could label each look by number, link its pieces separately and explain which sizes are in stock or available to preorder.",
    source: {
      label: "Tourism Malaysia, the Kuala Lumpur Fashion Week opening collection",
      url: "https://www.tourism.gov.my/news/trade/view/sofia-iman-and-suria-klcc-open-kuala-lumpur-fashion-week-2025-with-a-spectacular-ode-to-malaysian-heritage",
    },
    services: {
      website: {
        slug: 'shopify-development',
        text: "Connect every numbered look to its individual pieces, size chart, fabric notes and delivery window.",
      },
      automation: {
        slug: 'inventory-automation',
        text: "Keep immediate stock separate from preorder quantities. Flag a size when its allocation is full so the team can close that option.",
      },
      marketing: {
        slug: 'paid-social',
        text: "Use look-specific creative and send each advert to the garments in the photograph, with the preorder date visible.",
      },
      animation: {
        slug: 'social-video-ads',
        text: "Cut a vertical sequence from approved runway footage, then hold on a clean view of the individual pieces and their look number.",
      },
    },
    checklist: [
      "A look list with individual garment identifiers",
      "Release quantities and preorder dates by size",
      "Approved footage and product photography",
    ],
    question: "How should we present a look when only one piece is ready to ship?",
    answer: "Show availability and dispatch dates against each garment. Before checkout, explain whether a mixed order ships together or separately so the buyer can choose with the full timeline in view.",
  },
  'george-town': {
    headline: "Choose a room in a heritage shophouse",
    context: "George Town World Heritage Incorporated describes how the city’s traditional shophouses developed long floor plans, often with airwells between roof sections.",
    scenario: "A traveller looking at a guesthouse photo may not be able to tell which room faces the street or how many stairs lead to it. Room-specific photos and a simple floor plan can answer that question before the guest opens the booking engine.",
    source: {
      label: "George Town World Heritage Incorporated, shophouse architecture",
      url: "https://gtwhi.com.my/our-work/shophouses/",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Show room position, floor, access and window outlook on each listing. Link that precise room type to the property’s booking system.",
      },
      automation: {
        slug: 'customer-support-workflows',
        text: "Send questions about stairs, luggage or room layout to the host with the room reference and proposed dates.",
      },
      marketing: {
        slug: 'seo',
        text: "Write pages that answer real guest searches, such as courtyard rooms or ground-floor stays, using features the host has checked.",
      },
      animation: {
        slug: '2d-animation',
        text: "Trace the walk from the entrance to a sample room on a measured plan, marking stairs and turns as they occur.",
      },
    },
    checklist: [
      "A current plan with room names and entrances",
      "Photos taken inside each offered room type",
      "The booking-engine link for each room category",
    ],
    question: "Can the site promise a particular room from its photograph?",
    answer: "Only make that promise if the reservation system assigns that exact room. If guests reserve a category, label the photograph as an example and explain which features everyone booking that category can expect.",
  },
  'jakarta': {
    headline: "Approve a gift before ordering the full run",
    context: "Jakarta hosts INACRAFT, a handicraft trade fair connecting makers and small businesses with domestic and international buyers.",
    scenario: "A company ordering handmade gifts for several offices may need to approve a sample before confirming the full batch. A maker could show which finishes vary by hand and give the buyer one place to approve the artwork, packaging and delivery split.",
    source: {
      label: "Ministry of Tourism of Indonesia, INACRAFT in Jakarta",
      url: "https://www.indonesia.travel/id/en/events/event-detail/inacraft-2026",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Separate the base product from optional engraving, gift packaging and delivery to multiple offices. Show a sample of the natural variation.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Record which sample and artwork version the buyer approved. Send that version and the quantities for each destination to the order team.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Build a corporate gifting guide around sample approvals, personalisation options and the information needed to quote a multi-office order.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Preview the gift box opening and where the buyer’s artwork will appear before producing a physical sample.",
      },
    },
    checklist: [
      "A gift item with customisation options",
      "A sample approval and production timeline",
      "The fields needed for a multi-address quotation",
    ],
    question: "When should a custom gift quotation become a production order?",
    answer: "Agree which physical sample or artwork version the buyer is approving, then confirm quantities, destinations and delivery dates. Record those decisions together so the workshop and buyer refer to the same order.",
  },
  'manila': {
    headline: "Define a customer support pilot",
    context: "Metro Manila is home to contact centres offering support across multiple channels. The Customer Xperience Association of the Philippines documents one such operation in Pasig.",
    scenario: "A retailer considering after-hours support might want to trial email first and keep refunds with its own team. A provider could show those boundaries in a sample pilot, then ask for the buyer’s operating hours, channels and escalation contact.",
    source: {
      label: "Customer Xperience Association of the Philippines, a Metro Manila support centre",
      url: "https://cxap.ph/knowledge/archive/datamatics-inaugurates-a-digital-enabled-omni-channel-customer-support-centre-in-the-philippines",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Build a service page that lets buyers compare channels, coverage hours and the responsibilities each team would retain.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Route the pilot enquiry to a service lead with the expected ticket mix, time zone and escalation choices attached.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Publish a sample handover checklist a prospective buyer can use to prepare for a scoping call.",
      },
      animation: {
        slug: 'animated-explainer-videos',
        text: "Follow a fictional support request through first response, escalation and closure. Show where the buyer’s team takes ownership.",
      },
    },
    checklist: [
      "One support channel and a sample ticket type",
      "Requested hours and time zone",
      "Decisions the provider must refer to the client",
    ],
    question: "Can a buyer scope a pilot without sharing customer conversations?",
    answer: "Yes. Start with a fictional ticket, approximate volumes and the decisions agents can make. That is enough to draft a pilot workflow and identify what the teams need to agree before handling real requests.",
  },
  'bangkok': {
    headline: "Request a trial with the buyer’s own pack",
    context: "ProPak Asia brings processing and packaging suppliers to the Bangkok metropolitan area. Exhibitors show machinery for operations such as packing and cartoning.",
    scenario: "A buyer comparing a machine for a small sachet and a larger pouch needs to know which pack to test. An equipment supplier could show supported formats and collect the sample dimensions before its applications team schedules a demonstration.",
    source: {
      label: "ProPak Asia, processing and packaging exhibition",
      url: "https://www.propakasia.com/ppka/2026/en/",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Give each machine a page listing supported formats, footprint and changeover options, with a link to request a sample trial.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Attach the pack dimensions, material and requested run to the enquiry so the applications team can decide what samples to request.",
      },
      marketing: {
        slug: 'google-ads-ppc',
        text: "Match search ads to specific pack formats and machines. Send a pouch-sealing search to the relevant machine family.",
      },
      animation: {
        slug: 'product-demo-videos',
        text: "Show the sample entering the machine and the finished pack leaving it. Identify the material and format used in the filmed trial.",
      },
    },
    checklist: [
      "A machine model and its supported formats",
      "Pack dimensions and a product photograph",
      "Who reviews samples and confirms the trial plan",
    ],
    question: "Should a machine video promise the same output for every pack?",
    answer: "Name the format and conditions used for the recorded run. Invite buyers with a different material or pack size to request a trial so the applications team can check results on their own sample.",
  },
  'ho-chi-minh-city': {
    headline: "Keep a fabric swatch tied to its order",
    context: "SaigonTex and SaigonFabric bring textile, garment and accessories exhibitors to Ho Chi Minh City.",
    scenario: "A designer might shortlist several similar fabrics but approve only one weight and shade after seeing the swatches. A supplier can keep that choice attached to the original request so the eventual order references the exact sample the designer handled.",
    source: {
      label: "Vietnam Chamber of Commerce and Industry, SaigonTex in Ho Chi Minh City",
      url: "https://vcci.com.vn/event-vcci/saigontex-2025-trien-lam-cong-nghiep-det-may-hang-dau-viet-nam",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Publish fabric composition, weight, width and available colour references on one page with a swatch request.",
      },
      automation: {
        slug: 'data-synchronization',
        text: "Carry the swatch code and shade reference from the sampling log into the quotation. Mark replacements as new samples for approval.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Send a collection preview to buyers who opted in, grouping swatches by end use and linking directly to the exact fabric.",
      },
      animation: {
        slug: 'product-demo-videos',
        text: "Film two labelled swatches under the same light and show them hanging and moving so buyers can compare how they drape.",
      },
    },
    checklist: [
      "Fabric references, specifications and sample shades",
      "How the sampling team records replacements",
      "The point where a buyer approves a bulk quote",
    ],
    question: "What if the approved shade is unavailable for the bulk order?",
    answer: "Keep the original approval on record. Send the buyer the proposed replacement with a new reference and physical swatch, then update the quotation only after they approve that substitute.",
  },
};
