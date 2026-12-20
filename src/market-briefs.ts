import { commonwealthBriefs } from './briefs-commonwealth';
import { gccSeaBriefs } from './briefs-gcc-sea';

type ServiceKey = 'website' | 'automation' | 'marketing' | 'animation';

export type MarketBrief = {
  headline: string;
  context: string;
  scenario: string;
  source: { label: string; url: string };
  services: Record<ServiceKey, { slug: string; text: string; relatedSlug?: string }>;
  checklist: [string, string, string];
  question: string;
  answer: string;
};

export const marketBriefs: Record<string, MarketBrief> = {
  ...commonwealthBriefs,
  ...gccSeaBriefs,
  'toronto': {
    headline: "Make a financial product easier to explain",
    context: "Toronto is home to the Toronto Stock Exchange and the headquarters of major banks and insurers.",
    scenario: "What happens when two records disagree? A finance software team could show buyers a sample reconciliation on its website, then use the same example in an explainer and a sales demo.",
    source: {
      label: "City of Toronto, financial services",
      url: "https://www.toronto.ca/business-economy/industry-sector-support/financial-services/",
    },
    services: {
      website: {
        slug: 'landing-page-design',
        text: "Show a representative payment or reconciliation step with sample figures. Place the demo request beside it and tell the buyer who will reply.",
        relatedSlug: 'website-design',
      },
      automation: {
        slug: 'business-process-automation',
        text: "Route an enquiry by product line and give the account owner the question the buyer asked.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Turn recurring questions about setup, imports and reconciliation into articles a buyer can share internally.",
      },
      animation: {
        slug: 'animated-explainer-videos',
        text: "Follow one sample transaction from import to exception review. Agree on the terminology with your product owner before animation.",
      },
    },
    checklist: [
      "One audience and the action you want them to take",
      "Approved sample figures and the person who reviews product claims",
      "Current page URLs, enquiry fields and the team that should receive a test request",
    ],
    question: "What should a Toronto financial services website redesign brief include?",
    answer: "Start with one audience and one next step, such as helping a finance team understand a payments product and request a demo. Ask the agency how it will use sample data, keep important URLs working and confirm enquiries reach the right owner. Agree on who approves the copy and which checks must pass before launch.",
  },
  'new-york': {
    headline: "Help a specifier choose a finish",
    context: "Brooklyn Navy Yard’s directory lists furniture makers, woodworkers and metal fabricators.",
    scenario: "If you make furniture for architects, an installation photograph can draw someone in. Show the available finishes and dimensions beside it so the architect can specify a piece, request a swatch or send drawings for a quote.",
    source: {
      label: "Brooklyn Navy Yard, business directory",
      url: "https://www.brooklynnavyyard.org/meet-our-businesses/",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Pair installation photographs with dimensions, available finishes and a sample request on the same page.",
        relatedSlug: 'website-design',
      },
      automation: {
        slug: 'customer-support-workflows',
        text: "Send finish samples to the sales desk and drawings for a custom build to the estimator, carrying the product reference with each.",
      },
      marketing: {
        slug: 'seo',
        text: "Organize collection pages around the material, finish and use a designer is looking for. Use those terms in product names and links.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Show how a modular piece fits together or how a finish catches the light, using approved drawings and swatches.",
      },
    },
    checklist: [
      "A representative piece with dimensions",
      "Finish names and sample options",
      "The details your estimator needs to price a job",
    ],
    question: "Should a trade catalog offer checkout or a quote request?",
    answer: "Use checkout for a standard item with a fixed price and delivery terms. A custom size or finish usually needs a quote. Keep both choices on the item page so the buyer can send the exact configuration.",
  },
  'san-francisco': {
    headline: "Give software evaluators a working example",
    context: "San Francisco’s technology industry includes startups launching their first product and established software companies.",
    scenario: "For a developer tool, build the first visit around an integration someone can try. Let the engineer inspect a sample input and output, and give their manager a short demo they can take to a purchasing meeting.",
    source: {
      label: "San Francisco Center for Economic Development, technology",
      url: "https://www.sfcentered.org/industries/tech",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Put a sample request, the expected result and a link to the relevant documentation within one path.",
      },
      automation: {
        slug: 'data-synchronization',
        text: "Pass an agreed trial milestone to the account record so sales can see what the evaluator has already tried.",
      },
      marketing: {
        slug: 'conversion-optimization',
        text: "Track visits from documentation to trial setup to first successful run. Test a change at the step where evaluators stop.",
      },
      animation: {
        slug: 'saas-product-videos',
        text: "Record a supported workflow in a clean workspace. Show the input, setup and output a technical buyer would want to reproduce.",
      },
    },
    checklist: [
      "One supported integration and sample input",
      "The first action that makes a trial useful",
      "A clean workspace for the walkthrough",
    ],
    question: "Can a product demo work for both engineers and budget owners?",
    answer: "Open with the finished task and why it matters. Let an engineer continue to the setup, sample data and expected output. A manager can share the short overview while the evaluator keeps the technical reference.",
  },
  'los-angeles': {
    headline: "Get the reel to the right producer",
    context: "Film, television, streaming and advertising are all part of Los Angeles County’s entertainment industry.",
    scenario: "A producer scouting a director for a commercial may already have a treatment and shoot dates. Let them find the right reel by genre, see exactly what the director contributed and ask about the dates from that page.",
    source: {
      label: "Los Angeles County Economic Development Corporation, entertainment",
      url: "https://laedc.org/entertainment/",
    },
    services: {
      website: {
        slug: 'content-management',
        text: "Give each director a reel, credits and a contact link. Let staff update the roster as rights and availability change.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send the selected director, project type and shoot window with the enquiry so a producer can check the right calendar.",
      },
      marketing: {
        slug: 'paid-social',
        text: "Build short campaign variants around one director or genre and send each audience straight to the matching portfolio.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Design a title system that keeps director credits and the contact line legible across a widescreen reel and vertical edits.",
      },
    },
    checklist: [
      "A reel with approved public clips and credits",
      "The director or genre a buyer should find",
      "Who handles enquiries and date holds",
    ],
    question: "What if some footage is cleared only for private pitches?",
    answer: "For the public site, supply the clips and credits your team has cleared for that use. Keep pitch-only material on your existing private review service and tell the producer where to request access.",
  },
  'austin': {
    headline: "Help engineers choose an evaluation kit",
    context: "Austin has a long-established semiconductor industry alongside software and advanced manufacturing.",
    scenario: "An engineer evaluating a board may rule a model in or out on connector type, power requirements or physical fit. Give them those details before asking for contact information, then carry the selected revision into the sample request.",
    source: {
      label: "Austin Chamber of Commerce, Austin’s technology industries",
      url: "https://www.austinchamber.com/blog/state-of-tech-2026",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Put compatibility, kit contents and the current datasheet beside the request form for each board.",
      },
      automation: {
        slug: 'data-synchronization',
        text: "Carry the board revision and intended application from the form to the sales queue for engineering review.",
      },
      marketing: {
        slug: 'google-ads-ppc',
        text: "Match each paid search ad to the relevant application. Send someone looking for an evaluation board straight to its model or comparison page.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Use a CAD export to show connector access, board orientation and assembly order in a product animation.",
      },
    },
    checklist: [
      "The current board revision and datasheet",
      "Kit contents and compatibility limits",
      "Who approves a sample request",
    ],
    question: "Can we start an animation before the hardware design is final?",
    answer: "An approved outline and physical dimensions can support a storyboard. Agree which revision will appear in the final render before building close-ups. Keep specifications that change often in the editable product page.",
  },
  'washington-dc': {
    headline: "Help delegates find their conference sessions",
    context: "Washington, DC is home to education associations and hosts education meetings and conventions.",
    scenario: "For an annual meeting, a delegate may want to compare workshops while an exhibitor wants booth details and a deadline. Give each visitor the information and registration link for their role before asking them to fill out a form.",
    source: {
      label: "Destination DC, education meetings and conventions",
      url: "https://washington.org/meetings/education-meetings-conventions-washington-dc",
    },
    services: {
      website: {
        slug: 'wordpress-webflow',
        text: "Use editable speaker and session pages so a room change can appear wherever the session is listed.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send registration questions to attendee services and exhibit requests to the sponsorship lead, with the event name attached.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Give people who opted into program updates a session announcement. Send exhibitors the prospectus they requested.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Animate the event identity and session titles. Supply a captioned version for the delegate site and a silent version for venue screens.",
      },
    },
    checklist: [
      "Program outline and registration links",
      "Audience types and sponsorship options",
      "The person who can approve last-minute agenda edits",
    ],
    question: "Does a conference website need to replace our registration platform?",
    answer: "The existing registration platform can keep handling ticket types and payments. The event site can explain the program and send each visitor to the right registration page. Check a delegate and an exhibitor journey before launch.",
  },
  'chicago': {
    headline: "Help wholesale buyers find the right pack",
    context: "Chicagoland’s food manufacturers work alongside ingredient suppliers, co-packers and packaging firms.",
    scenario: "If you sell packaged goods to distributors, show how an item ships as well as how it looks on a shelf. A buyer building an assortment can check the case size, download the matching sell sheet and request a tasting sample.",
    source: {
      label: "World Business Chicago, food and beverage manufacturing",
      url: "https://www.worldbusinesschicago.com/research-products/food-amp-beverage-manufacturing",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Group items by line and pack size. Give each sell sheet an obvious home next to the matching item.",
      },
      automation: {
        slug: 'ecommerce-automation',
        text: "Record the requested SKU, shipping address and sales territory so the sample desk and account owner can follow the same request.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Build a buyer email around the products they sampled, with links to the right case specifications and ordering contact.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Show a retail pack and its shelf-ready case opening. Use approved pack artwork so a buyer sees the version on offer.",
      },
    },
    checklist: [
      "Representative SKUs and their case configurations",
      "Current sell sheets and pack artwork",
      "How sample requests reach each sales territory",
    ],
    question: "How should we handle products that come in several case sizes?",
    answer: "Give each orderable case its own identifier. Show units per case alongside unit size and let the buyer select that combination before sending a sample request. Reuse the same identifiers on the sell sheet.",
  },
  'boston': {
    headline: "Show what a research instrument measures",
    context: "Boston’s Longwood Medical Area brings researchers, students and hospital teams together. Research, development and manufacturing are all part of the city’s life sciences industry.",
    scenario: "For a research instrument launch, a scientist may want to inspect sample output while the lab manager needs dimensions and a purchasing contact. Put both on the same product page and give the team a way to request a specific demonstration.",
    source: {
      label: "City of Boston, healthcare and life sciences",
      url: "https://www.boston.gov/government/cabinets/economic-opportunity-and-inclusion/healthcare-and-life-sciences",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Link an approved sample output, a comparison of models and installation requirements to the same instrument.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send the model, requested demonstration and unanswered technical question to the appropriate product specialist.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Plan searchable pages for the questions scientists raise at demonstrations. Have the product specialist review the language and example figures.",
      },
      animation: {
        slug: 'product-demo-videos',
        text: "Show instrument size, its user controls and a representative output using footage and captions reviewed by the product team.",
      },
    },
    checklist: [
      "One instrument and its current specification sheet",
      "An approved sample output or interface capture",
      "The scientist or product lead who reviews accuracy",
    ],
    question: "What materials should we send for a research instrument video?",
    answer: "Send product photos, a current specification sheet and an output example approved for public use. Mark which controls the viewer needs to see and ask the product specialist to review the storyboard for accuracy.",
  },
  seattle: {
    headline: 'Get a vessel repair estimate',
    context: 'Seattle’s Fishermen’s Terminal and Terminal 91 host vessels from the North Pacific fishing fleet. Between trips, a crew may have only a short window to arrange a repair.',
    scenario: 'A deck pump needs attention before the next sailing. Give the operator a way to send a nameplate photo and the dates the vessel will be in port. A service manager can check compatibility and decide whether to inspect the pump on board.',
    source: {
      label: 'Port of Seattle | Fishing and commercial moorage',
      url: 'https://www.portseattle.org/maritime/fishing-commercial-moorage',
    },
    services: {
      website: {
        slug: 'website-design',
        text: 'Publish the makes you service and let operators attach a nameplate photo to their repair enquiry.',
      },
      automation: {
        slug: 'business-process-automation',
        text: 'Send the vessel name, equipment type and available port dates to the service desk for review.',
      },
      marketing: {
        slug: 'seo',
        text: 'Build search pages around equipment your shop actually repairs, including the names operators use for it.',
      },
      animation: {
        slug: '2d-animation',
        text: 'Illustrate where to find a pump’s model plate so the shop receives a readable identification photo.',
      },
    },
    checklist: [
      'A list of equipment makes and service limits',
      'A redacted repair request with a photo',
      'The person who checks the vessel’s port window',
    ],
    question: 'Can operators send an enquiry if they only know their next port date?',
    answer: 'Yes. Make the arrival date and contact method the starting fields. Let the operator add the equipment details later, and have a service manager confirm availability before anyone treats the request as booked.',
  },
  dallas: {
    headline: 'Specify a fixture after the showroom visit',
    context: 'The Dallas Market Center campus includes showrooms for lighting, furniture and textiles. For a designer choosing a fixture, the trade-show visit is only the beginning of the purchase.',
    scenario: 'A designer photographs a pendant in the showroom. A QR code beside it can open that exact size and finish, with a specification sheet for the architect and a sample request for the sales rep.',
    source: {
      label: 'Dallas Market Center | Showroom campus',
      url: 'https://www.dallasmarketcenter.com/explore-our-campus/',
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: 'Give each fixture a shareable page with finish options, dimensions, a spec sheet and a sample request.',
      },
      automation: {
        slug: 'business-process-automation',
        text: 'Route sample requests by retailer territory and keep the requested finish attached to the rep’s task.',
      },
      marketing: {
        slug: 'email-marketing',
        text: 'Give opted-in market visitors a follow-up email with links to the fixtures they asked about.',
      },
      animation: {
        slug: '3d-product-animation',
        text: 'Show how a pendant looks in profile and from below so a designer can compare proportions.',
      },
    },
    checklist: [
      'One fixture with its available finishes and dimensions',
      'A current specification sheet a buyer can share',
      'Your sales territories and sample approval rules',
    ],
    question: 'Can buyers share a fixture page without seeing trade pricing?',
    answer: 'Yes. Specifications, finishes and product images can be public. Keep account pricing in your trade system or behind an approved buyer sign-in, and link both views to the same fixture reference.',
  },
  houston: {
    headline: 'Quote an oversized freight shipment',
    context: 'Port Houston handles breakbulk and project cargo, including heavy equipment. The measurements for a piece of machinery can change once it is crated for transport.',
    scenario: 'A shipper asks about moving a crated machine. Ask for packed dimensions, gross weight and the two endpoints, with space to mark a measurement as provisional. That gives the estimator a specific question to follow up.',
    source: {
      label: 'Port Houston | Breakbulk and project cargo',
      url: 'https://porthouston.com/infrastructure/facilities-capabilities/multi-purpose-breakbulk-project-cargo/',
    },
    services: {
      website: {
        slug: 'website-design',
        text: 'Build a quote request with explicit units for packed length, width, height and gross weight.',
      },
      automation: {
        slug: 'business-process-automation',
        text: 'Send incomplete requests back for the missing measurement and route complete ones to the project cargo desk.',
      },
      marketing: {
        slug: 'content-strategy',
        text: 'Publish a plain-language packing-list guide that links a shipper to the correct quote form.',
      },
      animation: {
        slug: 'animated-explainer-videos',
        text: 'Animate the difference between equipment dimensions and packed dimensions using one approved crate drawing.',
      },
    },
    checklist: [
      'A sample request for a non-standard load',
      'The measurements estimators need before quoting',
      'Who checks missing documents or unusual cargo',
    ],
    question: 'Should a project cargo form produce an instant price?',
    answer: 'For a non-standard load, collect the details and return a reference number. Keep the price and route subject to an estimator’s review, particularly when the packing dimensions or handling requirements are provisional.',
  },
  denver: {
    headline: 'Help shoppers choose the right pack',
    context: 'Denver’s Outside Days festival gives visitors a chance to try outdoor gear in person. Someone who tries on a pack at a demo may want to find that exact model and fit when they shop from home.',
    scenario: 'An outdoor brand can start with one pack line. Show how to measure a torso, compare two sizes at the boundary and adjust the pack after it arrives. Give the buyer a route to a person when either size could work.',
    source: {
      label: 'Outside Days | Outdoor gear experiences',
      url: 'https://outsidedays.outsideonline.com/experiences',
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: 'Put the torso chart beside the size selector and link the model a visitor tried directly to its product page.',
      },
      automation: {
        slug: 'customer-support-workflows',
        text: 'Carry the pack model and chosen size into a fit-support request so the buyer can skip repeating them.',
      },
      marketing: {
        slug: 'conversion-optimization',
        text: 'Measure where people open the fit guide or leave the size selector before changing the layout.',
      },
      animation: {
        slug: '2d-animation',
        text: 'Animate a side view of the pack as its straps are adjusted, using the maker’s instructions and on-screen labels.',
      },
    },
    checklist: [
      'The size chart for one pack family',
      'Photos of the measuring points and adjustment straps',
      'The team member who handles borderline fit questions',
    ],
    question: 'What should happen when a shopper falls between two pack sizes?',
    answer: 'Show how the manufacturer measures its size ranges and what changes between the two packs. Add an option to ask for help with both sizes already identified, so a fitter can review the choice.',
  },
  miami: {
    headline: 'Confirm a florist’s order before pickup',
    context: 'Miami International Airport lists cut flowers and plants among its major cargo imports. A florist buying for a wedding needs to know which blooms a local wholesaler can reserve for a specific date.',
    scenario: 'Show the named variety, bunch size and requested pickup date together. If the exact shade is unavailable, give the wholesaler a way to propose a substitute and let the florist approve it before the order is packed.',
    source: {
      label: 'Miami International Airport | Cargo service development',
      url: 'https://www.miami-airport.com/home-cargo.asp',
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: 'Organise stems by variety and colour, show the bunch size, and collect the florist’s required date.',
      },
      automation: {
        slug: 'inventory-automation',
        text: 'Mark availability lists with their last update and send low-stock enquiries to a buyer for confirmation.',
      },
      marketing: {
        slug: 'email-marketing',
        text: 'Send opted-in florists a seasonal list that links to current availability for each featured variety.',
      },
      animation: {
        slug: 'motion-graphics',
        text: 'Show the enquiry, hold and collection steps in a short captioned guide for new trade buyers.',
      },
    },
    checklist: [
      'A sample availability list with variety and bunch size',
      'Your policy for holds and colour substitutions',
      'The desk that confirms a collection window',
    ],
    question: 'Can we use the catalogue if our stock numbers change during the day?',
    answer: 'Yes. Show when the availability list was updated and let staff confirm the quantity against the needed-by date. Make it clear which action asks for a hold and which action confirms the sale.',
  },
  sheridan: {
    headline: 'Take a made-to-measure belt commission',
    context: 'Sheridan has a tradition of saddle making and floral leather carving. For a buyer outside the workshop, close-up examples can explain differences in tooling and finish that are hard to describe over the phone.',
    scenario: 'A buyer wants a hand-tooled belt as a gift. Show examples of the maker’s own work and ask for the current belt measurement, initials and preferred pattern. The maker can then confirm the design, price and lead time.',
    source: {
      label: 'Sheridan County Travel and Tourism | Leather carving in Sheridan',
      url: 'https://www.sheridanwyoming.org/the-culture-of-craft-how-leather-carving-became-a-part-of-sheridan-wyomings-identity/',
    },
    services: {
      website: {
        slug: 'shopify-development',
        text: 'Separate ready-to-ship pieces from custom work and give each commission a measurement guide.',
      },
      automation: {
        slug: 'business-process-automation',
        text: 'Keep measurements, initials and the approved sketch with the order and flag changes for the maker.',
      },
      marketing: {
        slug: 'content-strategy',
        text: 'Build a care and ordering guide from the questions buyers ask about tooling, finish and wear.',
      },
      animation: {
        slug: '2d-animation',
        text: 'Illustrate exactly which two points to measure on an existing belt while leaving room for a maker’s advice.',
      },
    },
    checklist: [
      'Photographs of pieces the maker can reproduce',
      'The measurement method used in the workshop',
      'Which options require a drawing and price approval',
    ],
    question: 'Can we keep selling stock while the commission book is full?',
    answer: 'Yes. Keep checkout open for pieces on the shelf. Switch the custom enquiry to a waiting list with an indicative review date, then let the maker confirm a slot before accepting a deposit.',
  },
  dubai: {
    headline: 'Follow up on a fragrance sample',
    context: 'Beautyworld Dubai brings together fragrance brands, manufacturers, buyers and distributors. A buyer returning from the show with a bag of samples may remember the scent more readily than the name of the sales rep.',
    scenario: 'Print a QR code for each fragrance on its sample card. The page can identify the scent and packaging options, then ask whether the buyer wants a trade price, another sample or a distributor conversation.',
    source: {
      label: 'Beautyworld Dubai | fragrance and trade exhibitors',
      url: 'https://beautyworld-dubai.ae.messefrankfurt.com/dubai/en.html',
    },
    services: {
      website: {
        slug: 'landing-page-design',
        text: 'Give each fragrance sample a mobile page with collection notes, available bottle sizes and a trade enquiry.',
        relatedSlug: 'website-design',
      },
      automation: {
        slug: 'whatsapp-automation',
        text: 'Keep the sample code and the buyer’s reply language with the CRM enquiry so the distributor rep can pick up the conversation.',
        relatedSlug: 'business-process-automation',
      },
      marketing: {
        slug: 'email-marketing',
        text: 'Send buyers who request details a product sheet for the scent they sampled, with the named sales contact.',
      },
      animation: {
        slug: '3d-product-animation',
        text: 'Turn approved packaging artwork into a silent booth loop showing the bottle sizes and gift sets in the collection.',
      },
    },
    checklist: [
      'The fragrance range and approved trade sheets',
      'Approved Arabic and English replies and a reviewer for each',
      'A CRM test queue and a named owner for distributor and quote requests',
    ],
    question: 'How do you test Arabic and English WhatsApp enquiries before connecting a Dubai sales team?',
    answer: 'Start with one sample-card enquiry. Ask for a reply language, keep the fragrance code and buyer request when they switch languages, and create one CRM task if the message arrives twice. A named rep takes over price and distributor questions. Check the account, templates and escalation path before connecting the live number.',
  },
  london: {
    headline: 'Walk a merchant through a refund',
    context: 'Grow London identifies payments as part of the city’s fintech sector. For a merchant considering payment software, seeing how a refund appears in a settlement report can matter more than a long list of platform features.',
    scenario: 'Show a finance lead what happens when a shopper requests a partial refund. A sample checkout, refund and settlement record can tell one coherent story. Give the merchant a way to ask about the exception that matters to their team.',
    source: {
      label: 'Grow London | Fintech in London',
      url: 'https://www.grow.london/fintech-london',
    },
    services: {
      website: {
        slug: 'landing-page-design',
        text: 'Build a merchant demo page around the actual checkout, refund and reconciliation screens your team approves.',
      },
      automation: {
        slug: 'business-process-automation',
        text: 'Route a demo request to a product specialist using the merchant’s payment channels and accounting software.',
      },
      marketing: {
        slug: 'content-strategy',
        text: 'Turn recurring merchant integration questions into searchable product notes with reviewed answers.',
      },
      animation: {
        slug: 'saas-product-videos',
        text: 'Animate a fictional refund through the product and highlight the matching line in the settlement report.',
      },
    },
    checklist: [
      'A fictional transaction and settlement report',
      'Approved wording for fees and settlement timings',
      'The product specialist who reviews integration questions',
    ],
    question: 'Do we need customer transactions to build the demo?',
    answer: 'No. Use fictional merchants, amounts and transaction references that reconcile across every screen. Have the product owner check the example and approve any statement about fees, availability or timing.',
  },
  sydney: {
    headline: 'Register overseas delegates for a workshop',
    context: 'Business Events Sydney publishes practical information for associations hosting conferences with international delegates. For a participant comparing workshops from abroad, the time zone and what each pass covers are part of the purchase decision.',
    scenario: 'A delegate chooses a pass from another time zone. Keep the local start time, venue and workshop eligibility beside the registration link. If the workshop fills, the delegate should be able to join its waiting list without buying a second pass.',
    source: {
      label: 'Business Events Sydney | Conference planning',
      url: 'https://www.besydney.com.au/association-conferences/plan-your-conference/',
    },
    services: {
      website: {
        slug: 'wordpress-webflow',
        text: 'Publish a programme with session times, venue details and a clear route from each workshop to registration.',
        relatedSlug: 'website-design',
      },
      automation: {
        slug: 'data-synchronization',
        text: 'Connect approved registration and session systems so capacity changes reach the programme editor.',
      },
      marketing: {
        slug: 'email-marketing',
        text: 'Send registered delegates a useful arrival guide and a distinct update if their booked session changes.',
      },
      animation: {
        slug: 'motion-graphics',
        text: 'Create a captioned venue orientation from the organiser’s approved floor plan and arrival instructions.',
      },
    },
    checklist: [
      'The pass types and what each includes',
      'Session times in Sydney and the registration limits',
      'The person who approves room or programme changes',
    ],
    question: 'Can overseas guests add a session without converting Sydney time by hand?',
    answer: 'Yes. Label the public programme in Sydney time and offer a calendar entry using the session date and Australia/Sydney time zone. Preview it in another time zone and test what recipients see if a room or start time changes.',
  },
  vancouver: {
    headline: 'Show who did what in each shot',
    context: 'Metro Vancouver is home to film, animation, gaming and visual effects companies. A reel can show a finished shot beautifully while leaving a producer unsure which part the studio actually delivered or who can quote a similar brief.',
    scenario: 'A producer needs a team for a creature sequence. A short breakdown can identify modelling, animation and compositing contributions shot by shot. A bid form can ask for the approximate shot count and delivery window without requiring confidential footage.',
    source: {
      label: 'Invest Vancouver | Digital media and entertainment',
      url: 'https://investvancouver.ca/industries/digital-media/Pages/default.aspx',
    },
    services: {
      website: {
        slug: 'content-management',
        text: 'Build an editable reel library with discipline filters and approved credits beside every project.',
      },
      automation: {
        slug: 'business-process-automation',
        text: 'Route bid enquiries by discipline and delivery window, with a producer reviewing the request before files are shared.',
      },
      marketing: {
        slug: 'seo',
        text: 'Create searchable discipline pages using public work samples and the services the studio actually offers.',
      },
      animation: {
        slug: 'motion-graphics',
        text: 'Add timed credit overlays to approved breakdowns so producers can see what the team contributed.',
      },
    },
    checklist: [
      'Clips you have permission to show',
      'Approved credits and the studio’s role on each shot',
      'The producer who receives bid requests',
    ],
    question: 'How can we show our capabilities if some shots are under embargo?',
    answer: 'Feature cleared material and describe the disciplines the team can discuss publicly. An original test shot can demonstrate the technique if it is clearly labelled as studio work. Keep restricted footage out of the public reel.',
  },
};
