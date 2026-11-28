import type { MarketBrief } from './market-briefs';

export const commonwealthBriefs: Record<string, MarketBrief> = {
  montreal: {
    headline: "Let a publisher try the game",
    context: "Montréal is home to independent game studios and La Guilde, Québec’s video game industry association.",
    scenario: "A publisher has a few minutes between meetings to try your game. Put the supported platform, controls and playable objective beside the build request. Keep the public trailer easy to share while your producer decides who receives a review copy.",
    source: {
      label: "Tourisme Montréal, video game development",
      url: "https://meet.mtl.org/en/why-montreal/key-economic-sectors/visual-effects-animation-and-video-games",
    },
    services: {
      website: {
        slug: 'landing-page-design',
        text: "Put a trailer, a short premise and the tested platforms on a pitch page with a separate route for build access.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send build requests to the producer. Carry the approved version into the playtest feedback form so notes reach the right release.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Draft a press kit with a screenshot set, a short premise and credits that a journalist can copy accurately.",
      },
      animation: {
        slug: 'promotional-videos',
        text: "Edit a trailer around footage from the current playable build. Add title cards that explain what the player actually controls.",
      },
    },
    checklist: [
      "Which build can a publisher try, and on which platform?",
      "What should the player accomplish in the opening minutes?",
      "Who approves review copies and clears footage for release?",
    ],
    question: "Can we pitch our Montréal game before the demo is public?",
    answer: "Yes. Use cleared footage on the public page and offer a review build by request. Tell the publisher which parts are playable and who to contact if they get stuck. A milestone date belongs in the pitch once the producer can confirm it.",
  },
  calgary: {
    headline: "Give a location scout a useful first look",
    context: "Film Friendly Calgary has a scouting process for city-owned buildings and public spaces. Private location owners can give scouts a similarly clear starting point for their own properties.",
    scenario: "A location manager needs to see whether a workshop suits an interior scene before arranging a recce. Show the room in daylight, the loading entrance and the usable floor space. Ask for proposed dates and crew size so the owner can decide whether a visit makes sense.",
    source: {
      label: "City of Calgary, location scouting",
      url: "https://www.calgary.ca/for-business/film-friendly/film-services/location-scouting.html",
    },
    services: {
      website: {
        slug: 'content-management',
        text: "Build editable location profiles with dated photographs, floor plans and access notes that the owner can keep current.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Send a recce request and its proposed shoot dates to the property contact. Let the owner confirm a viewing slot.",
      },
      marketing: {
        slug: 'seo',
        text: "Write location listings around the settings a scout needs, such as a working garage or a daylight studio, with photos to support the description.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Turn an approved floor plan into a short walkthrough showing how the entrance, main room and loading area connect.",
      },
    },
    checklist: [
      "Which rooms and exterior views can you show publicly?",
      "Which dates and crew details does the location owner need?",
      "Who can approve a recce and confirm the restrictions?",
    ],
    question: "Does a confirmed recce give the crew permission to film?",
    answer: "A recce confirms a visit to assess the space. Keep that acknowledgement distinct from the owner’s shoot agreement. Where a production also wants city property, direct the crew to Calgary’s Film Friendly team for that part of the request.",
  },
  ottawa: {
    headline: "Scope a photonics pilot run",
    context: "Ottawa is home to the National Research Council’s Canadian Photonics Fabrication Centre. Its work includes design refinement, fabrication and testing of compound semiconductor wafers.",
    scenario: "An engineering lead wants to know whether a supplier can take an optical component from prototype to a small production run. A capabilities page can describe the processes the supplier offers and the questions an engineer needs answered before reviewing drawings.",
    source: {
      label: "National Research Council Canada, Ottawa photonics fabrication centre",
      url: "https://www.canada.ca/en/national-research-council/news/2026/05/future-spin-off-of-the-nrcs-canadian-photonics-fabrication-centre.html",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Give prototype and pilot-production enquiries separate routes, each with the stages and capabilities the supplier can support.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Route the non-confidential enquiry by development stage and requested quantity. Have an engineering owner arrange the next review.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Publish a pilot-run preparation guide explaining what the team needs for an initial feasibility discussion.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Use an approved component outline to show where design review, fabrication and testing fit in the buyer’s timeline.",
      },
    },
    checklist: [
      "Which stage has the prototype reached?",
      "What quantity and deliverable does the buyer need from a pilot?",
      "Who can review a technical drawing through an approved channel?",
    ],
    question: "Should a first photonics enquiry ask for design files?",
    answer: "Start with the component family, development stage and intended run size. Those details can establish whether the request fits. An engineer can agree on confidentiality and a transfer method with the buyer before collecting designs.",
  },
  manchester: {
    headline: "Help a buyer brief a fabric test",
    context: "Textile testing specialist BTTG in Trafford Park lists a Martindale abrasion machine among its equipment. For a Manchester uniform buyer, an initial question might be how a fabric holds up to repeated rubbing.",
    scenario: "A buyer has two fabric swatches for the same uniform. A testing provider can explain which questions its lab can answer, request the material and intended use, then tell the buyer how much of each swatch to send. Put the sample reference on the quote and the return email.",
    source: {
      label: "BTTG, textile testing and equipment in Trafford Park",
      url: "https://www.bttg.co.uk/services/testing/textiles-testing/",
    },
    services: {
      website: {
        slug: 'wordpress-webflow',
        text: "Create editable lab service pages with the type of material accepted, what the test measures and how to request a quotation.",
      },
      automation: {
        slug: 'data-synchronization',
        text: "Carry the quotation reference into the sample intake record so the lab can match each swatch to the right request.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Build a buyer guide using everyday questions about rubbing, washing and wear. Let lab staff review each test description.",
      },
      animation: {
        slug: '2d-animation',
        text: "Illustrate how to label two samples for comparison, using the lab’s own pack and intake instructions.",
      },
    },
    checklist: [
      "What is the intended use of the fabric?",
      "What does the buyer need to compare across the swatches?",
      "Who confirms the test method and required sample size?",
    ],
    question: "Can a buyer request a fabric test without knowing the method?",
    answer: "Yes. Ask what decision the buyer needs to make and whether their customer has specified a method. Give the lab that context so it can review the request and confirm the sample size before anything is posted.",
  },
  birmingham: {
    headline: "Show how an heirloom could be remade",
    context: "Birmingham’s Jewellery Quarter brings workshops and contemporary jewellery shops into the same district. A buyer considering remodelling may care as much about keeping an original stone as choosing a new setting.",
    scenario: "Someone wants to reset a family stone in a ring they can wear every day. Show the jeweller’s own before-and-after examples, then ask which parts the customer hopes to preserve. The workshop can inspect the piece before advising on a setting or giving a price.",
    source: {
      label: "Birmingham Jewellery Quarter, jewellers and workshops",
      url: "https://www.thejewelleryquarter.org/jq-category/jewellery/",
    },
    services: {
      website: {
        slug: 'website-design',
        text: "Pair sketches with photos of finished pieces the owner has cleared for publication. Give remodelling enquiries a clear route to a consultation.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Record which sketch version the customer approved and notify the workshop when a requested change needs another review.",
      },
      marketing: {
        slug: 'seo',
        text: "Answer common searches about resetting a stone and reusing a band, with the workshop’s own examples and inspection process.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Show the proposed setting from the side and above. Include its measurements and label the image as a design preview.",
      },
    },
    checklist: [
      "Which parts of the original piece matter most to the wearer?",
      "Which photos and designs may the workshop share?",
      "Who checks feasibility before a design or price is agreed?",
    ],
    question: "Can we quote a remodelling commission from a photograph?",
    answer: "A photo can open the conversation and help a jeweller prepare for the appointment. Keep any estimate provisional until the workshop examines the piece and confirms the materials, setting and work needed.",
  },
  edinburgh: {
    headline: "Help audiences find a captioned performance",
    context: "The Edinburgh Festival Fringe Society publishes guidance for producers offering captioned performances. A visitor needs to know which specific date and time includes captions before choosing a ticket.",
    scenario: "A company has several performances in one venue and captions at one of them. Put the captioned date, the room’s step-free access information and a box-office contact beside the correct ticket link. A shared venue description can then change without overwriting the performance details.",
    source: {
      label: "Edinburgh Festival Fringe Society, captioning your show",
      url: "https://www.edfringe.com/for-artists-and-industry/artists-handbook/prepare-your-show/making-your-show-accessible/captioning/",
    },
    services: {
      website: {
        slug: 'ui-ux-design',
        text: "Let a visitor find the captioned date by keyboard and read its access notes before leaving for the ticketing site.",
      },
      automation: {
        slug: 'data-synchronization',
        text: "Carry a confirmed time or room change from the organiser’s schedule to the website editor and box-office team.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Give subscribers the exact performance date and ticket link when announcing a captioned show.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Create a captioned arrival guide from a venue-approved route. Offer the same directions as readable page text.",
      },
    },
    checklist: [
      "Which performances offer captions and who confirms them?",
      "What access details has the venue checked for this room?",
      "Who updates the listing and informs ticket holders after a change?",
    ],
    question: "What if only one performance of a show offers captions?",
    answer: "Attach the captioning information to the individual performance and repeat it beside that ticket link. Keep general venue access on the venue page as well. Give a box-office contact for anyone who needs to check a seat or route.",
  },
  melbourne: {
    headline: "Turn a coffee tasting into a café trial",
    context: "At the Melbourne International Coffee Expo’s Roasters Playground, roasters present coffees to café owners and buyers. A café that likes a blend at the stand may still want to try it on its own machine with its usual milk.",
    scenario: "Give the buyer a way to save the blend they tasted and request a trial for their café. Ask about the grinder, weekly volume and service style so the roaster can suggest the right sample and starting recipe.",
    source: {
      label: "Melbourne International Coffee Expo, Roasters Playground",
      url: "https://internationalcoffeeexpo.com/roasters-playground/",
    },
    services: {
      website: {
        slug: 'ecommerce-product-pages',
        text: "Place tasting notes and a wholesale trial request together, with a product reference that survives changes to the seasonal range.",
      },
      automation: {
        slug: 'ecommerce-automation',
        text: "Link a sample dispatch to the selected blend and café. Give the wholesale team a follow-up task once the buyer has had time to taste.",
      },
      marketing: {
        slug: 'email-marketing',
        text: "Send buyers who asked for a trial the blend notes and a short reply prompt about how it ran on their bar.",
      },
      animation: {
        slug: 'motion-graphics',
        text: "Animate a recipe card for the trial blend using the roaster’s starting dose, yield and tasting notes.",
      },
    },
    checklist: [
      "Which blend or sample did the buyer try?",
      "What machine and grinder will the café use?",
      "Who can adjust the trial and confirm supply terms?",
    ],
    question: "Can our retail shop and wholesale tasting form share a blend page?",
    answer: "Yes. Keep the bag size and retail checkout clear, then offer a café trial as a separate action. Pass the blend reference into the enquiry so the wholesale team knows which coffee the buyer tasted.",
  },
  brisbane: {
    headline: "Plan a school visit by class group",
    context: "Queensland Museum Kurilpa publishes a school visit guide for its Brisbane museum, including a group entrance and instructions for arrival. Headcounts, session times and meeting points make a difference to the teacher planning the day.",
    scenario: "A teacher is comparing two workshops for three classes. Put the year level, room capacity and available session times together so they can ask about a split visit. A coordinator can confirm space and send one itinerary to the school.",
    source: {
      label: "Queensland Museum Kurilpa, planning a school visit",
      url: "https://www.museum.qld.gov.au/kurilpa/plan-your-visit/visit-as-a-school/plan-your-school-visit",
    },
    services: {
      website: {
        slug: 'content-management',
        text: "Build editable workshop pages with year level, group size and duration. Let the teacher start an enquiry from the workshop they chose.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Collect class counts and preferred dates, then route oversize groups to a coordinator for a possible split timetable.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Create a teacher planning sheet with learning goals, the meeting point and what the school needs to bring.",
      },
      animation: {
        slug: '2d-animation',
        text: "Illustrate the route from the group entrance to the meeting point using directions the venue has verified.",
      },
    },
    checklist: [
      "How many classes, students and adults will attend?",
      "Which workshop and timetable suit the year level?",
      "Who can confirm a split group and send the final itinerary?",
    ],
    question: "Can a school request two sessions without entering every student’s name?",
    answer: "Yes. Headcounts by class, year level and one school contact can support an initial enquiry. The venue can confirm capacity and follow up directly with the school for anything else needed to arrange the visit.",
  },
  perth: {
    headline: "Define what a field trial should prove",
    context: "The Australian Automation and Robotics Precinct north of Perth provides space to trial technologies away from a customer’s operating site. A buyer can use a controlled demonstration to decide whether a longer evaluation is worthwhile.",
    scenario: "A supplier wants to demonstrate a sensor that estimates stockpile volume. Show the buyer a sample report alongside the independent measurement it can be compared with. Before arranging a trial, agree who supplies that reference and what difference the buyer would consider material.",
    source: {
      label: "Australian Automation and Robotics Precinct, test facilities",
      url: "https://www.theaarp.com.au/",
    },
    services: {
      website: {
        slug: 'landing-page-design',
        text: "Put a labelled sample report, the test conditions and a trial enquiry on one page for the buyer’s technical reviewer.",
      },
      automation: {
        slug: 'business-process-automation',
        text: "Route a trial request, its proposed comparison method and its reviewer to the applications engineer.",
      },
      marketing: {
        slug: 'content-strategy',
        text: "Prepare a buyer’s trial brief describing the observation period, reference measurement and decisions the exercise can support.",
      },
      animation: {
        slug: '3d-product-animation',
        text: "Show the demonstration geometry with a model stockpile and a labelled example output the supplier has approved.",
      },
    },
    checklist: [
      "What real decision should the field trial inform?",
      "Which independent measurement will the buyer compare it with?",
      "Who signs off on the test conditions and reviews the results?",
    ],
    question: "How can we explain a field trial before sharing customer data?",
    answer: "Use a model site and a labelled sample report to show the comparison. Put expected outputs and open questions in the trial brief. Real measurements and performance claims can follow an agreed test and the owner’s approval.",
  },
};
