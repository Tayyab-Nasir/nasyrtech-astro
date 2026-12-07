type CaseStudyDetail = {
  headline: string;
  opening: string;
  direction: string;
  application: string;
  takeaway: string;
  workflowHeading: string;
  workflow: { title: string; copy: string }[];
  technologyHeading: string;
  technology: string;
  industry: { heading: string; copy: string };
  source?: { href: string; label: string };
  evidence?: { heading: string; copy: string };
};

export const caseStudyDetails: Partial<Record<string, CaseStudyDetail>> = {
  wildkard: {
    headline: 'WildKard, a Shopify storefront for weekly streetwear drops',
    opening: 'You arrive on eight letters filled with streetwear photography. Scroll and those letters give way to the first pieces in the drop. WildKard explores how a storefront can open like a campaign and still let someone find the right hoodie, pick a size and see what’s in the bag.',
    direction: 'We used clothing photography and bold colour to give each piece a distinct frame. The opening sets the mood. As soon as the clothes come into view, the shopper can open a piece or go straight to the catalog.',
    application: 'The live demo ties three ways of shopping to the same catalog. Browse the opening carousel, tap an outfit in the lookbook or filter the collection by product type. Each route leads to the same size and colour choices.',
    workflowHeading: 'Follow a piece from the drop to the bag',
    workflow: [
      {
        title: 'Meet the drop as you scroll',
        copy: 'The wordmark opens into a row of product cards. Continue to the cobalt Everyday Hoodie, then use the thumbnail strip to switch to another piece.',
      },
      {
        title: 'Pick a piece from a look',
        copy: 'Tap the hotspot in the laundromat photograph to find the Heavy Crewneck in Chalk. The lookbook brings the outfit and the product choice together in one step.',
      },
      {
        title: 'Review the selected variant',
        copy: 'Choose Cobalt and size L for the Everyday Hoodie, then add it to the bag. The bag shows the selected variant and lets you change the quantity before opening the order summary.',
      },
    ],
    technologyHeading: 'From browser demo to Shopify theme',
    technology: 'GSAP and Lenis connect the opening and gallery to scroll. The interactive demo runs on Netlify. The Shopify Liquid theme includes dedicated product and collection pages, editable review sections and a bag that hands off to Shopify Checkout on a configured store.',
    industry: {
      heading: 'Designed for recurring drops',
      copy: 'A new drop needs an editorial image, but shoppers also need to compare colours and sizes quickly. Keeping the story, gallery and filters connected to one catalog gives the brand room to change the campaign without rebuilding the shopping flow.',
    },
    takeaway: 'Let the campaign introduce the clothes. Keep the path to the bag clear.',
  },
  "bookiewookie": {
    headline: "BookieWookie, from manuscript to a readable edition",
    opening: "Tess finds a paper moth in the first chapter of The Lantern Library. Change it to a beetle. Now open the book you would send to an editor. Which creature is on the page? That small test gets to the heart of BookieWookie. A writer can fix a sentence in seconds. The hard part is knowing which version the next reader will see.",
    direction: "We designed the demo around a late correction. The writer has one chapter, one byline and one edition in front of them. The cover and the typeset page sit beside the controls, so a change to the byline shows up where the reader will actually encounter it. Writing, design and proofing all draw on the same edition.",
    application: "The author can start with our fictional chapter or bring a short manuscript of their own. The handoff is a file they can open on an e-reader or print for someone who prefers a pencil. Their words stay in the browser tab while they work.",
    workflowHeading: "Follow one edit into the reader’s copy",
    workflow: [
      {
        title: "Make the late correction",
        copy: "In the manuscript step, change the creature in the opening paragraph or replace the chapter with a plain-text file. The proof sets the new text in paragraphs as you edit. Changing the author’s name updates the byline on the facing cover."
      },
      {
        title: "Give the chapter a different reading pace",
        copy: "Choose Library green for the cover, then switch from Classic to Large type. The title treatment changes on one side of the proof. On the other, the same words take up more space between lines. The writer can judge both choices on an actual passage."
      },
      {
        title: "Put the proof in another pair of hands",
        copy: "Download the EPUB and use its contents page to find the chapter you just edited. A reader can resize that text in a compatible reading app. For an editor marking up paper, the print command starts the cover on its own page and follows it with the revised chapter."
      }
    ],
    technologyHeading: "How the same edit reaches two formats",
    technology: "The full author workspace uses Next.js and React, Tiptap for manuscript editing, Supabase PostgreSQL for project records and Python services for document processing. We built a smaller Astro studio for the public demo. At download, fflate packages the title page, chapter, contents, styles and book metadata into an EPUB. The print stylesheet lays out the current edition for paper or PDF. Both outputs read the title, author and manuscript directly from the open editor.",
    industry: {
      heading: "When an editor asks for one last change",
      copy: "For an independent author, the practical test is whether the proof they email contains the correction they just made. For a small press, the same working edition can supply a reflowable reading copy for the author and a print proof for a copy editor. Both people can check the wording in the format they will actually use."
    },
    takeaway: "Open the exported chapter. The beetle should be there."
  },
  "forme": {
    headline: "FORME and the small print on a silver bottle",
    opening: "Put the silver pump beside the chalk-white jar. They look like part of the same skincare range before you can read either label. Now imagine seeing them as thumbnails on a phone. What survives when you can no longer see the grain of the stone or the finish on the cap?",
    direction: "For this self-initiated study we gave the name a fixed place on each pack and let the containers do some of the identifying. The wide spacing in FORME is especially visible on the carton. On the narrow pump the same five letters have to hold together in much less space.",
    application: "The campaign image shows the family at once. A product page has a different job. Someone looking for the pump needs to recognise its silhouette, then read enough about the product to choose it. The storefront direction carries that order from the physical pack to the screen.",
    workflowHeading: "Reading the range at three distances",
    workflow: [
      {
        title: "Across the shelf",
        copy: "The upright bottles and low cream jar give the range a recognisable outline. Silver, white and the small black wordmark tie the shapes together. The jar can look related to the pump without sharing its proportions."
      },
      {
        title: "With the pack in hand",
        copy: "On the box, the broad face leaves space around the name. On the bottle, the lettering crosses a curved, reflective surface. The composition puts light along the metal while keeping the type in a quiet area where it can still be read."
      },
      {
        title: "On a phone",
        copy: "The blue fabric and rough travertine give the campaign picture depth at full size. At thumbnail size, the difference between the tall pump and the short jar does more work. That distinction is worth keeping when the range becomes a row of product images."
      }
    ],
    technologyHeading: "Building the mark and the material study",
    technology: "The wordmark is a vector artwork supplied in SVG, so its proportions carry from a large identity panel to a small digital label. The campaign mockup explores brushed metal, matte packaging, water and directional light. Responsive WebP images carry that detail into the online case study. The packaging and storefront are design studies.",
    industry: {
      heading: "When a skincare customer comes back for the same jar",
      copy: "A repeat buyer may remember the squat white jar more readily than the name printed on it. Keeping its shape and label visible online gives them a way to recognise it. For a brand extending a range, the same exercise reveals where two packs look too similar and need clearer product or variant information."
    },
    takeaway: "A customer can remember the jar before they remember its name."
  },
  "nasyrtech": {
    headline: "What happens after someone likes a piece of our work?",
    opening: "Someone lands on a NasyrTech case study through a shared link. They like what they see and want something similar. They may never visit our homepage. The question for our own studio site was how far that single page could carry them towards a useful conversation.",
    direction: "The circuit-shaped N introduces the studio, then gives way to the work. We saved the fuller motion treatment for places where a visitor is exploring. At the point where someone needs a service, a scope or a price, a readable label and a direct link do the work.",
    application: "Take brand strategy. A reader can move from an identity project to the branding service, compare the package scopes and choose Focused. The enquiry opens with that selection already filled in. The next thing the visitor writes can be about their business.",
    workflowHeading: "Following a brief back to the studio",
    workflow: [
      {
        title: "Start with the work that earned the visit",
        copy: "A case page pairs its project with the disciplines involved. Someone exploring the FORME packaging, for example, can follow the branding link at the end of the story. They can enter the service catalogue from the example that brought them here."
      },
      {
        title: "Turn an interest into a specific scope",
        copy: "The pricing catalogue separates brand strategy from the other branding services. Focused, Complete and Connected expose their scopes and prices side by side. The visitor can decide how much help they want while the alternatives are still visible."
      },
      {
        title: "Carry the choice into the enquiry",
        copy: "The package link passes the service and plan to the enquiry form. When a visitor submits, the studio receives their project context alongside the contact details. The person answering can pick up at the point where the visitor made a choice."
      }
    ],
    technologyHeading: "Where Astro ends and the enquiry begins",
    technology: "Astro generates the public pages as HTML, including their service links. React handles selected interactive controls. GSAP and Lenis run motion and scrolling, while Three.js renders the dimensional scenes. A Cloudflare Worker handles form submissions, with D1 storing the enquiry. That lets a public case page be read as a document and a submitted brief be handled as a record.",
    industry: {
      heading: "When the first page is a referral",
      copy: "For a studio selling several disciplines, a referral often points to one piece of work. Connecting that example to a named scope helps the prospective client explain what they want. Receiving the service and plan with the enquiry also gives whoever replies a better opening question than asking which part of the site they saw."
    },
    takeaway: "The package a visitor chooses reaches the person answering the enquiry."
  },
  "orbit": {
    headline: "How do you sell the Traverse Pack to two different shoppers?",
    opening: "The Traverse Pack sits twice in the opening image. One is a bag on a stone plinth, big enough to see the buckles. The other is a product on a laptop screen, where someone has to decide whether to open it. ORBIT starts in the space between those two views.",
    direction: "We built this independent retail concept around a single lead product. Sand-coloured fabric, outdoor photography and a blue collection button set the tone. A plain Shop link in the header gives someone who already knows what they want a shorter route.",
    application: "The concept works as a merchandising brief. A seasonal feature can lead with one recognisable object. The category strip beneath it gives the rest of the catalogue a place on the same page, even when the campaign belongs to a single pack.",
    workflowHeading: "Following the pack through the storefront",
    workflow: [
      {
        title: "Spot the object",
        copy: "The opening gives the backpack enough room to see its top flap, front straps and pockets. Its name sits beside it. A visitor can connect the headline to something they might actually carry."
      },
      {
        title: "Choose how to browse",
        copy: "The blue collection button picks up the editorial story. Directly underneath, the Packs, Accessories and Everyday tiles offer a different decision. Someone shopping for a bottle can go to Accessories while a visitor drawn to the landscape can stay with the collection."
      },
      {
        title: "Find your bearings again",
        copy: "The ORBIT wordmark, shop navigation and bag icon stay distinct from the feature artwork. Those familiar positions are the part of the design a retailer can carry forward when it changes its lead product or replaces the seasonal photograph."
      }
    ],
    technologyHeading: "How the storefront concept was made",
    technology: "The design combines a vector wordmark with responsive interface studies. The hierarchy has a large campaign headline, a smaller product name and a compact category row. The website presents the mockup as a set of WebP image sizes. The shopping journey is a design proposal, with checkout and inventory outside its scope.",
    industry: {
      heading: "A homepage a merchandiser can change with the season",
      copy: "Outdoor and lifestyle retailers need space for photography, but a returning customer may have arrived just to replace an accessory. The two routes let a merchandising team tell a new collection story while giving repeat visitors familiar category names to look for."
    },
    takeaway: "The campaign can change while a returning shopper still knows where to look."
  },
  "pulse": {
    headline: "PULSE and the ten minutes left for movement",
    opening: "The day’s walk is ticked off. Mobility is still open, with ten minutes beside it. On the next phone, a ring shows 8,420 steps. Both screens describe the same sort of day, but only one answers the question someone has before their next meeting. What can I fit in now?",
    direction: "For this wellbeing concept we separated choosing an activity from looking back at one. A duration belongs beside the activity, where it changes a decision. The daily total belongs on the overview, where someone has time to make sense of it.",
    application: "The three phone mockups follow a person from the invitation to get started, through a daily overview, to a plan they can read item by item. The walk has a route and a completion mark. Mobility has a duration and an empty circle. That small visual difference tells the reader what is still available.",
    workflowHeading: "Reading a day in PULSE",
    workflow: [
      {
        title: "See what has already happened",
        copy: "The overview centres the step total and makes the selected day visible in the week above it. The date gives the number a time frame. A person returning tomorrow can recognise the same view without having to learn a new chart."
      },
      {
        title: "Open the walk in context",
        copy: "The route view puts a line on the map and lists the walk’s distance, time and elevation together. The tick beside Morning Walk in Today’s Plan connects the completed activity to a particular item in the day."
      },
      {
        title: "Pick something that fits",
        copy: "Below the walk, Mobility takes ten minutes and Mindful Moment takes five. Showing duration on the list lets someone with a short break make a choice before opening another screen. The design study ends at that choice."
      }
    ],
    technologyHeading: "Designing the states behind the screens",
    technology: "The mobile interface study uses a progress ring for a total, a plotted line for a route and check marks for completion. Each answers a different question about activity. The screens use illustrative data. Live sensor readings, route tracking and session storage would belong to a working app.",
    industry: {
      heading: "Where a short break changes the design brief",
      copy: "For a wellbeing product team, the useful test is whether a person with ten free minutes can find an activity they can finish. Showing durations and completed items together helps that person plan around the day they actually have. The separate activity view lets someone interested in their walk go into more detail."
    },
    takeaway: "Ten minutes is enough information to choose the next activity."
  },
  "gap": {
    headline: "Gap, from a summer reel to a fitting room",
    opening: "Mary asks her phone for shoes, jewellery and a purse to go with a dinner-party outfit. A few minutes later she is in a Banana Republic fitting room, asking for another colour. She never has to describe the outfit twice. NasyrTech’s film for Gap Inc., The Future of Commerce, follows the work it would take to make that feel ordinary.",
    direction: "We told the story from both sides of the fitting-room door. Mary knows what she wants to wear. Cindy, the store associate, needs to know which pieces to find and when to have them ready. Giving Cindy her own scenes lets the audience see what happens between a shopper tapping her screen and someone greeting her by name.",
    application: "For Gap, NasyrTech designed and developed Gap.com, created the social posts and paid campaign creative, and ran paid media advertising. A post has to make the outfit legible in a moving feed. The storefront has room to show the fabric, the fit and where to shop the collection. In The Future of Commerce, we took a longer view and used a Banana Republic shopping trip to imagine what happens after someone follows a look into a store.",
    workflowHeading: "What happens to the outfit Mary saves",
    workflow: [
      {
        title: "A summer reel gives Mary something to try",
        copy: "Mary follows a look from a reel to a Banana Republic page with influencer and customer imagery. The pastel trousers and floral top are there, with her size already selected. She checks a summary of reviews from people with a similar build. Only then does she ask the voice assistant for accessories. By the time she asks to try everything in store, we know what is in her bag and why."
      },
      {
        title: "Cindy has a rail to fill before Mary arrives",
        copy: "The film cuts to Cindy on the shop floor. A notification gives her Mary’s try-on time. An RFID store map helps her locate the clothes, and Mary’s fit preferences help her choose a few more pieces for the fitting room. We move between an illustrated clothing rail, Cindy’s phone and a close view of the map. The viewer can see what the radio tag does for Cindy as she gathers the order."
      },
      {
        title: "The fitting-room tablet earns its place",
        copy: "Cindy meets Mary with the clothes ready. Inside, the tablet recognises Mary’s $33 in rewards. When she wants another colour, she can request it from the room. Her final choices update the bag at checkout. Later, Mary posts a photo review of her own. The woman who needed someone else’s opinion on fit now has something to offer the next shopper."
      },
      {
        title: "Give the campaign a destination on Gap.com",
        copy: "On the storefront pictured below, the green knit is knotted over the model’s shoulders in one crop and carried over his arm in the other. The first shows the ribbing up close. The second shows how the layers look worn together. That pairing gives the campaign room to tell a clothing story. Search, the bag and the department links stay above it, within reach of the customer who came looking for jeans."
      }
    ],
    technologyHeading: "How we built the storefront and animated the shopping trip",
    technology: "We built Gap.com’s storefront with Next.js and React, using Tailwind CSS for responsive layouts. Akamai helps deliver the photography. Optimizely supports testing variations, and New Relic supports performance monitoring. The film needed a different kind of precision. We paired illustrated characters with enlarged phone and tablet screens, timed the taps to the narration and cut to the other person when a decision changed hands. That cut explains what connects the two screens.",
    industry: {
      heading: "Where the story helps a retail team",
      copy: "A merchandiser, a store manager and an e-commerce designer can all watch the same fitting-room scene and ask different questions. Is the outfit recognisable from the campaign? Can the associate actually locate the right size? Does the bag reflect what the customer kept? Following one outfit makes those questions specific enough for the teams to answer together."
    },
    takeaway: "By the time Mary opens the fitting-room door, Cindy already knows which outfit she came for."
  },
  "microsoft-onenote": {
    headline: "Microsoft OneNote, a bicycle build across two screens",
    opening: "There is a small pink “700 × 23” beside a bicycle wheel. On the same page, someone has ticked off the tyre, left the pedal unchecked and drawn an arrow to the saddle. When the wheel turns up on a phone later in the film, those marks are still beside it. That moment does most of the explaining in our one-minute film for Microsoft OneNote.",
    direction: "We wanted a first-time user to know what to do with an empty page. A bicycle in pieces gave us a subject that needed a checklist, a picture and handwritten measurements all at once. The viewer has a reason to look closely at the page before we pull back to show where it belongs.",
    application: "The film starts one step earlier, with the sort of thought you might lose before you open a notebook. A shopping reminder calls for guanciale and Pecorino Romano. Beside it sits an idea for a carbonara birthday dinner. When both notes turn yellow, you can spot the connection across the screen. Much later, a birthday-dinner page brings that small idea back.",
    workflowHeading: "Inside Amanda’s notebook",
    workflow: [
      {
        title: "Let a scrap of paper behave like paper",
        copy: "Letters and coloured shapes drift into view and gather into the purple OneNote mark. A sticky note tips towards us, its corner lifting clear of its shadow. Two smaller notes change colour together while a quotation stays purple. We give the colour change a beat of its own so the audience can see what grouping did."
      },
      {
        title: "Stay close enough to read the build list",
        copy: "The view settles over the bike in pieces. A purple pointer checks parts off the Build List. Pink ink marks the tyre size, and an orange line points from the frame to a handwritten note. Someone standing in a bike shop could use that one page to check which part they still need and which size to ask for."
      },
      {
        title: "Pull back until the filing system makes sense",
        copy: "Build List becomes one entry beside Training Plan and Best Biking Routes. A little farther out, Biking sits alongside Recipes and Goals in Amanda’s Notebook. Opening Inspiration reveals Quotes and Podcasts. The order of those shots matters. The audience has already used a page before it has to learn the difference between a page, a section and a notebook."
      },
      {
        title: "Put the same wheel on the phone",
        copy: "A tall phone screen slides alongside the wider page. The bike is cropped to fit, but the pink tyre size is plainly visible on both. After that reveal, the film turns to a product launch, a birthday dinner and a family photoshoot. Those last projects give viewers a chance to picture what they would put in their own notebook."
      }
    ],
    technologyHeading: "How we combined 2D interface animation and 3D motion",
    technology: "We used light, shadow and shallow focus to give the floating letters, curled paper and purple blocks depth. For the software demonstration, the animation follows the pointer, the check marks and the strokes of digital ink. We hold the camera close while there is something to read. The wider 3D composition returns when two devices need to share the frame. The narration introduces cross-device access just as the marked wheel comes back into view.",
    industry: {
      heading: "What a trainer can do with this minute of film",
      copy: "A trainer introducing OneNote can pause on the bike and ask a new user where they would write the tyre size. Then they can ask where next weekend’s route belongs. One answer needs an arrow on a picture. The other needs its own page. It gives someone learning the software a practical way to decide how much organisation their work calls for."
    },
    takeaway: "The pink mark beside the wheel is how you know the work came with you."
  },
  "beautyline": {
    headline: "Beautyline, from the number on the bottle to checkout",
    opening: "There are two Lalisse Anti-Spot serums on Beautyline’s shelf. Both bottles hold 10 ml. If you are standing at the bathroom sink in Melbourne with an almost-empty No.1, searching for “Lalisse serum” only gets you halfway. You still have to recognise the right bottle, check what is in it and decide whether it is worth having one sent from Sydney.",
    direction: "NasyrTech’s U.S.-based team built Beautyline’s Australian storefront around what a shopper remembers when they come back for a refill. Someone replacing a bottle might remember the maker. Someone trying a serum for the first time may know only where it fits in their routine. The homepage offers six departments alongside a way to shop by brand. A regular can go straight to Lalisse while a newcomer can start in Skin Care & Beauty.",
    application: "For the Sydney retailer, the design work continued past the catalogue. A product card needs enough detail to distinguish two similar formulas on a phone. A product page has room for the carton, the ingredient list and the directions. At checkout the question changes again. The shopper already knows which serum they want. Now they need to know what it will cost to get it home.",
    workflowHeading: "Following one bottle through Beautyline",
    workflow: [
      {
        title: "Find the small difference on the shelf",
        copy: "Choose Lalisse from the homepage’s brand carousel. In the collection, No.1 and No.2 each have a photograph, a price and a product name that includes the number and size. With the old bottle in hand, you can choose No.1 right there. Opening each result just to find its number would be a lot to ask on a small screen."
      },
      {
        title: "Turn the bottle around",
        copy: "On the No.1 page, the photograph shows the bottle beside its carton. The online equivalent of turning that carton over is opening the longer description. The ingredient list includes apricot seed extract and powdered pearl extract, followed by the maker’s directions. Someone comparing formulas can read the label in their own time, then return to the quantity control on the same page."
      },
      {
        title: "Check what one bottle means in the basket",
        copy: "The Australian store listed the No.1 at AUD 23.99 for 10 ml when we checked. In the basket, the full name, bottle size and quantity stay together. You can glance from the label on the old bottle to the item you are about to order and catch a mix-up before paying."
      },
      {
        title: "Open the summary before paying",
        copy: "Expand the order summary and the No.1 is there again, with postage on its own line. For a refill heading from Sydney to Melbourne, Beautyline’s delivery guide estimates three to five business days with standard shipping or one to three with express. The shopper can weigh the delivery charge against how much serum is left in the bottle."
      }
    ],
    technologyHeading: "How we built the Shopify storefront",
    technology: "We used Shopify collections to organise the range and a custom Beautyline theme to present it. The Liquid product template brings the selected item’s title, images and purchase form onto the page. CSS sets the layout, and Shopify’s image CDN supplies different image sizes for different screens. JavaScript sends the selected variant and quantity to Shopify’s Ajax Cart API. Shopify Checkout then uses that basket to show the order summary and delivery options for the destination.",
    industry: {
      heading: "Why the details matter at a beauty counter",
      copy: "A shopper replenishing a favourite needs the number on the bottle. A shopper comparing an unfamiliar formula needs its ingredients. A shopper in Melbourne who is down to the last few drops may care most about when the parcel will arrive. Putting each detail where the question comes up lets all three people use the same catalogue. It also lets the retailer maintain one product record wherever that bottle appears."
    },
    takeaway: "At checkout you can still see exactly which bottle you picked, and what it costs to bring it home.",
    source: {
      href: "https://beautyline.com.au/products/lalisse-anti-spot-skin-serum-no-1-10ml",
      label: "Explore the 10 ml serum on Beautyline"
    }
  },
  "tesla-cybertruck": {
    headline: "Cybertruck 3D and the question a light bar cannot answer",
    opening: "A strip of light appears before the truck does. As the visitor scrolls, the angle changes and the shape of the Cybertruck emerges. The reveal earns a closer look. A visitor picturing a load of equipment in the bed, though, still needs to see the opening, the space and the specifications.",
    direction: "The showcase uses motion while the shape of the vehicle is the subject. A different kind of scene takes over when the question becomes practical. One image shows the rear open and a ramp lowered onto rock. It says more about loading the bed than another turn of the camera could.",
    application: "The published Framer concept lets a visitor follow the full sequence or jump to Capability, Powershare, Specs and The Vault. The same page serves both the person exploring the design and the person looking up a particular feature.",
    workflowHeading: "Follow the bodywork, then look inside",
    workflow: [
      {
        title: "See the outline emerge",
        copy: "The front light bar provides a fixed reference in the dark opening. Moving through the scroll sequence changes the view of the model and gives the angular panels a sense of depth."
      },
      {
        title: "Inspect a task",
        copy: "The cargo chapter shifts attention to the bed, its cover and how it can be used. Inside the cabin, separate panels describe seat and wheel adjustment, access height and the touchscreens. Each feature has somewhere to be examined."
      },
      {
        title: "Check a condition before drawing a conclusion",
        copy: "The Powershare section explains that backing up a home requires compatible equipment and installation. Specifications and FAQs let a visitor revisit that detail directly after seeing the visual introduction."
      }
    ],
    technologyHeading: "How the scroll, film and product chapters fit together",
    technology: "Framer provides the responsive page and navigation. The opening combines vehicle modelling, changing camera angles and scroll-driven motion. Footage and still images carry later scenes, while specifications and FAQs remain readable as page text. Each medium handles the part of the product it can explain most clearly.",
    industry: {
      heading: "Where it helps shoppers comparing complex products",
      copy: "A shopper can get a sense of scale from the ramp image, then go straight to the cargo dimensions. Someone interested in backup power can find the installation condition. The visual sequence gives both visitors a reason to explore, and the written chapters give each a detail they can take into a buying conversation."
    },
    takeaway: "The light bar shows the shape. The open bed shows how someone might use it."
  },
  "cdrc": {
    headline: "How a room in London leads to an enquiry at CDRC",
    opening: "A yellow sofa draws the eye in a photograph of a London residence. If a prospective client forwards that room to a partner, the image can start a conversation. It cannot tell them who designed the space, whether the practice works on whole homes, or how to commission one. The website gives that conversation somewhere to go.",
    direction: "Canadian Design Resource Center supplied the architecture, interiors and imagery. NasyrTech built the identity and website around them. The emblem, warm palette and editorial type carry from the cinematic opening into quieter project pages where a visitor can spend time with the rooms.",
    application: "CDRC can send a client directly to the London residence, the Dubai residence or the City Business Center. Someone arriving on one of those project URLs can explore the practice’s expertise, read how a commission progresses and contact the studio.",
    workflowHeading: "Following a room back to its practice",
    workflow: [
      {
        title: "Open the residence",
        copy: "Selected Work introduces each project with its name and location. A visit can start with a particular interior and continue on a standalone project page, which also makes the reference easy to share."
      },
      {
        title: "Work out which service fits",
        copy: "The expertise section distinguishes architecture, interiors and turnkey delivery. A homeowner considering a single room and a developer bringing a full building to the practice have different questions to ask."
      },
      {
        title: "See what a commission involves",
        copy: "The process takes the visitor from an initial conversation through spatial planning, materials and contractors to handover. By the time they reach the enquiry link, they have a project and a stage of work they can name."
      }
    ],
    technologyHeading: "Publishing each project as a shareable page",
    technology: "Next.js exports the site as static pages served by Netlify. Individual project URLs, descriptive titles and internal links give people and crawlers direct routes to the work. The opening film pairs the studio’s supplied footage with its animated mark. Visitors can turn motion off and keep exploring.",
    industry: {
      heading: "Where it helps an architecture practice",
      copy: "A referral rarely arrives with a complete brief. Sending the page for a specific residence gives a prospective client and the practice something concrete to discuss, down to whether the next conversation concerns materials, floor planning or coordination through construction."
    },
    takeaway: "One shared photograph can give a client and an architect a place to start."
  },
  "fastestvpn": {
    headline: "FastestVPN and the moment the screen says Connected",
    opening: "On the phone screen in the gallery, Chicago sits above a blue power button. One small word, Connected, tells the user whether the VPN is active. Reaching that point begins on a website that offers apps for many devices. A download for the wrong platform would end the journey before the button ever appeared.",
    direction: "We treated the download page and the first connection as parts of the same task. The website has space to explain compatible devices and show the app. Once inside the client, connection state and location deserve the most attention. Protocol choices can wait until someone needs them.",
    application: "The product supports two useful starting points. A person who simply wants a connection can let the app choose a server. Someone who needs a particular location can choose it deliberately and check the result on screen.",
    workflowHeading: "From choosing a device to choosing a server",
    workflow: [
      {
        title: "Get the correct client",
        copy: "The site presents downloads by platform. FastestVPN’s Windows guide takes the user through the installer and account sign-in before asking them to choose a server."
      },
      {
        title: "Let the app pick, or choose a city",
        copy: "Smart Connect chooses a server for the user. In the Windows client, All Locations offers a second route. Expand a country, select a location and wait for the connection state to change."
      },
      {
        title: "Read the result",
        copy: "The published mobile screen puts the connected city and status together beside the main control. A user can distinguish the server they meant to select from the connection the app is actually reporting."
      }
    ],
    technologyHeading: "Where VPN protocols belong in the interface",
    technology: "On Windows, FastestVPN supports WireGuard, OpenVPN and IKEv2. Automatic protocol selection lets a person connect without comparing transports. The settings give someone troubleshooting a connection a way to disconnect, turn off automatic selection and try another supported protocol.",
    industry: {
      heading: "Where it helps customers and support staff",
      copy: "A customer has something precise to report when asking for help. The platform, the selected location and the visible connection state each narrow down what happened. The same information that reassures a new user gives a support agent a sensible place to start."
    },
    takeaway: "A city name and a connection state answer two different questions.",
    source: {
      href: "https://support.fastestvpn.com/tutorials/windows/app/",
      label: "FastestVPN’s Windows app guide"
    }
  },
  "zoox": {
    headline: "Zoox and the rider waiting at the kerb",
    opening: "A robotaxi has arrived at a busy pickup point. If there are two Zoox vehicles nearby, which one is yours? There is no driver at the window to ask. That ordinary moment explains why the website story and the details on a rider’s phone have to agree.",
    direction: "The website gives a first-time rider time to learn where the service operates and what boarding looks like. The phone has a different job. Once a ride is requested, the pickup point, arrival state and the identity of the assigned vehicle need to be within reach.",
    application: "The published app screens follow that handoff. A map and trip card support the request. The arrival screen marks the vehicle on the map and offers the control for opening the doors. One screen helps the passenger plan, the other helps them recognise when they can act.",
    workflowHeading: "Finding the ride and getting aboard",
    workflow: [
      {
        title: "Check the service area",
        copy: "Where to Ride lets a visitor establish whether the service is an option for the journey. How to Ride introduces the process before a first-time passenger has to make a decision at the kerb."
      },
      {
        title: "Make the request",
        copy: "In locations supporting app-based requests, a passenger chooses a destination and waits for a match. The app provides an estimated wait and an arrival update. Those are different pieces of information for somebody deciding whether to stay put."
      },
      {
        title: "Identify the assigned vehicle",
        copy: "Zoox documents a light and sound feature for recognising a matched vehicle in a crowded pickup area. The arrival screen and boarding instructions carry the passenger through the final few metres to the door."
      }
    ],
    technologyHeading: "The rider-facing technology",
    technology: "The web experience links riders to the service information and mobile downloads. The iOS and Android apps present mapping, ride matching updates and vehicle identification. For a matched ride, Zoox’s FindMyZoox feature associates a light and sound cue with that particular robotaxi. The project story concerns these passenger interfaces.",
    industry: {
      heading: "Where it helps people travelling alone",
      copy: "Being told that a vehicle is nearby still leaves a decision to make. A passenger can compare the map, arrival message and identifying cue before boarding. Mobility teams can evaluate the whole pickup by asking a first-time rider to explain where they would wait and how they would recognise their ride."
    },
    takeaway: "At pickup, the passenger needs to recognise one particular vehicle.",
    source: {
      href: "https://zoox.com/support",
      label: "Zoox’s guide to pickup and rider support"
    }
  },
  "boddle": {
    headline: "Boddle and the child who needs to hear the question",
    opening: "Four baseball bats sit beside the letters A to D. A child may know which is longest before they can comfortably read the question. In Boddle’s lesson, a speaker control sits beside the answers. The child can hear the words and look straight back at the same four bats.",
    direction: "We started with what the child needs to recognise in a single glance. A bright world can invite them in. Once play begins, the picture has to show what they can do next, how they know it counted and where they can find help.",
    application: "Two screens show how that decision works in practice. The burger activity makes an ordered task visible one ingredient at a time. The geometry lesson gives the learner a visual comparison and a way to hear the prompt. They are separate activities with different demands on the same player.",
    workflowHeading: "Two moments inside the game",
    workflow: [
      {
        title: "Finish a burger in order",
        copy: "Two green check marks show which ingredients have already been added. An arrow points to the cheese. The child can recover their place by looking at the burger, even with a timer and coin counter on screen."
      },
      {
        title: "Compare the four bats",
        copy: "In the separate lesson, the letters identify the bats while their lengths provide the evidence for an answer. A short instructional video is visible on the question screen, so help stays close to the task."
      },
      {
        title: "Listen, then choose",
        copy: "A learner can use the audio control, look back at the relevant bat and choose an answer. Hearing the question leaves the mathematical comparison for the child to make."
      }
    ],
    technologyHeading: "Game feedback and learning support",
    technology: "Boddle runs its 3D learning game in the browser and on mobile. Text-to-speech can read questions, instructions and feedback. Its adaptive learning system adjusts question difficulty in response to performance, while teachers can also assign material to particular learners. A visual cue tells the child what to do now. Adaptation affects what they encounter over time.",
    industry: {
      heading: "Where it helps a mixed-ability classroom",
      copy: "A teacher can set a comparison exercise for pupils who read at different speeds. The learner who needs the spoken prompt still works with the lengths of the same four bats. For an education team, that is a concrete distinction between support with reading and the skill the exercise is meant to practise."
    },
    takeaway: "A child can listen to the question and still solve the comparison themselves.",
    source: {
      href: "https://www.boddlelearning.com/accessibility-statement",
      label: "Boddle’s accessibility and learning features"
    }
  },
  "cobra-kai": {
    headline: "Cobra Kai and the arcade hidden behind a campaign link",
    opening: "A coin slot and a blinking start prompt greet the visitor, although there is no cabinet and no coin to insert. The Strike Back borrowed the ritual of an arcade to put a Cobra Kai fan in the dojo. A key press turns someone who came for a trailer into a player.",
    direction: "The visual direction takes its cue from the rivalry in the show. The start screen carries the red and yellow lettering into a dojo where black and white uniforms distinguish the sides. The campaign page keeps the trailer close for people who would rather watch.",
    application: "The experience accompanied the third season. The playable fight, trailer and downloadable game-track ringtone each offered a different way to spend time with the campaign. The production credits appear on the original campaign page alongside the trailer and game.",
    workflowHeading: "From the campaign page to the dojo",
    workflow: [
      {
        title: "Choose how to enter",
        copy: "Play Game and Watch Trailer sit on the campaign page. Choosing play brings up the arcade title screen and a prompt to begin. The page’s terms describe an experience that requires no registration."
      },
      {
        title: "Step onto the mat",
        copy: "Character selection turns recognition of a fighter into a choice. In the dojo artwork, the fighters face one another across the mat, with stacked training pads and a punching bag placing the action inside a working gym."
      },
      {
        title: "Go back to the series",
        copy: "The surrounding page offers the season trailer after the interactive experience. Someone arriving for the game has a path back to the show, and a visitor who only wanted the trailer can reach it without playing."
      }
    ],
    technologyHeading: "How a Unity game runs inside a web page",
    technology: "The campaign page loads Unity’s WebGL player into a dedicated part of the page. The published build manifest identifies Unity 2019.4, WebAssembly code and a separate game data file. Amazon S3 serves the web build. The trailer and language controls sit in the surrounding page, outside the game canvas.",
    industry: {
      heading: "Where it helps an entertainment campaign",
      copy: "A fan can spend a few minutes doing something recognisable from the series. Someone with less time can watch the trailer. Giving those two visitors separate entry points keeps a game download from becoming the price of seeing the campaign."
    },
    takeaway: "A fan can go straight to the trailer or step onto the mat."
  },
  "whatsapp-workflow": {
    headline: "A WhatsApp enquiry, from first message to handoff",
    opening: "“I need a website for my new business.” That is the entire first message in this demonstration. An account manager can recognise a project enquiry straight away. They still have too little information to quote it. We built the story around what the team should do in the space between those two facts.",
    direction: "We made the first reply a question. The example asks what the website should help people do. That gives the visitor an easy way to explain the work and gives the person taking over something more useful than a lead labelled “website”. The point at which someone might promise price, scope or delivery belongs to a person.",
    application: "A studio can walk its intake team through the five stages before connecting a business number. The operator can inspect the wording a visitor would see, the interpretation behind it and the discovery task proposed for the next person.",
    workflowHeading: "A website enquiry reaches the discovery desk",
    workflow: [
      {
        title: "Read the message as the visitor wrote it",
        copy: "The first panel keeps the visitor’s short sentence intact. The next panel classifies the request as a website project needing discovery. That label gives it a destination while leaving the unanswered questions open."
      },
      {
        title: "Ask for the one missing detail",
        copy: "The sample draft asks what the website should help people do. A site for taking table bookings and one for selling clothing could both start with the same incoming message. The answer to this question would give the account manager a reason to take a different next step."
      },
      {
        title: "Hand the conversation to someone who can scope it",
        copy: "A human review stage sits before the proposed CRM task. The reviewer checks scope and commitments. The final panel pairs the enquiry with a discovery task so the account manager has the reason for the conversation when they pick it up."
      }
    ],
    technologyHeading: "How we made the handoff inspectable",
    technology: "An Astro page renders a React component with five predefined message states. A small browser script switches the active stage and updates the sample message, its explanation and the selected button. An accompanying Remotion film uses the same five beats. The proposed WhatsApp Business and CRM connections are represented by the example on screen. All of the interactions use synthetic data.",
    industry: {
      heading: "Where the first reply matters to a service business",
      copy: "A studio owner or support lead can sit with the person who answers the inbox and review the handoff line by line. In this example, the visitor gets a question they can answer without writing a brief. The account manager gets a discovery task that explains why the visitor got in touch. The team can agree which promises require a human before putting an automated reply in front of a customer."
    },
    takeaway: "The handoff carries the customer’s question into the discovery call."
  },
  "email-outreach": {
    headline: "An outreach draft, from research to a reviewed reply",
    opening: "A website refresh is a reason to start a conversation. It is also the kind of vague observation that can make a recipient delete an email after the first line. In NasyrTech’s outreach study, the person reviewing the draft has to decide whether there is anything worth sending. The example gives them one specific idea to judge.",
    direction: "The sample brief narrows the subject to the path from a homepage to an enquiry. That observation travels with the draft into approval. We also wrote the end of the conversation into the concept. If someone replies with interest, a person needs to pick it up while the original reason for writing is still clear.",
    application: "The interactive example works as a desk exercise for a sales lead and the colleague who will handle replies. They can read the proposed opening, check its relevance, tone and permissions, then trace what happens to an interested response after an approved draft reaches the sample queue.",
    workflowHeading: "Follow the homepage observation into a conversation",
    workflow: [
      {
        title: "Give the draft something concrete to say",
        copy: "The first panel introduces a fictional business and its website refresh. The draft offers to discuss the route from the homepage to an enquiry. That gives the reviewer a claim they can check against the brief."
      },
      {
        title: "Make a decision before scheduling",
        copy: "The approval stage asks a person to review relevance, tone and permission to make contact. The following panel shows where an approved message would sit in a queue. Moving between the panels lets a reviewer inspect what would leave the business before a sending service is connected."
      },
      {
        title: "Give an interested reply a destination",
        copy: "The final example takes an interested reply into a discovery conversation. The person following up can return to the original question of how the recipient’s website turns a visit into an enquiry. That is a more useful starting point for a call than a label that simply says someone replied."
      }
    ],
    technologyHeading: "How the review sequence works",
    technology: "The Astro case page renders the five stages from a React component. Each stage has a label, sample text and an explanation. Browser-side TypeScript updates those fields and the active control together when the reader advances or replays the example. Drafting, scheduling and reply classification are simulated. A live campaign would also need a permissioned contact source, sending and opt-out handling.",
    industry: {
      heading: "A rehearsal for sales and partnership teams",
      copy: "The sample lets a team test two different responsibilities with the same piece of work. A reviewer can decide whether the homepage observation warrants contact. The person handling replies can see what an interested recipient expects to discuss. Those decisions are useful to settle before a team connects its mailbox or scales its outreach."
    },
    takeaway: "The colleague taking the call needs to know what the first email offered."
  },
  "animation-cashopera": {
    headline: "CashOpera and the cash left in a traveller’s pocket",
    opening: "At the end of a trip, a handful of foreign notes can sit in a drawer for years. At the other end of the same airport, someone who has just landed could use those notes for a taxi. Those travellers explain the idea behind CashOpera’s 61-second film. The app’s purpose is to help them find each other.",
    direction: "The illustration puts us beside the fuselage of an airliner. A row of blue windows and a flash of yellow are enough to place us at an airport. That setting does some storytelling of its own. People travelling in opposite directions have a reason to want opposite currencies.",
    application: "For a prospective user, the practical question is who hands over the money. CashOpera matches travellers who have cash to exchange. They arrange the time and airport through the app and exchange the notes in person.",
    workflowHeading: "What happens to the money after the flight?",
    workflow: [
      {
        title: "Start with what is in the wallet",
        copy: "The traveller who has finished a trip knows the currency and amount left over. Those are the two numbers another traveller needs before either person can judge whether meeting is worth the detour."
      },
      {
        title: "Find a traveller going the other way",
        copy: "In CashOpera’s published workflow, someone can browse exchange offers or create one with an amount, currency, flight and airport. Place and timing narrow the search to people who could actually meet."
      },
      {
        title: "Take the exchange off the screen",
        copy: "The agreed airport meeting point is where the notes change hands. A traveller can rate the exchange afterwards. Explaining that last step makes the difference between finding a match online and completing the exchange in person clear."
      }
    ],
    technologyHeading: "Drawing an airport in a handful of shapes",
    technology: "The film uses 2D illustration, character animation and editing. The windows repeat at the same scale. The blue under the fuselage and yellow trim give the aircraft a profile that still reads when the player is small. That economy leaves the minute available for the exchange itself.",
    industry: {
      heading: "Where it helps travel and marketplace teams",
      copy: "Two-sided services ask people to picture a stranger’s side of a transaction. Here, one person’s leftover cash is another person’s first meal abroad. A product team can use that example to explain who supplies what, how the match happens and which part the customer still has to do in person."
    },
    takeaway: "The app finds the other traveller. The notes change hands at the airport.",
    source: {
      href: "https://cashopera.com/features/",
      label: "How the airport exchange works"
    }
  },
  "animation-petlea": {
    headline: "Petlea puts a crocodile in the vet’s chair",
    opening: "A vet climbs a stepladder and peers into a crocodile’s open mouth. The picture does the work before the eye reaches the word beside it. In a 33-second invitation to Petlea.com, that little joke is also a remarkably economical way to explain who belongs on a site for pet lovers.",
    direction: "Every audience gets a gag of its own. Hand lettering, pencil outlines and a paper texture make a crocodile, a hamster and an octopus feel as though they came from the same sketchbook. A jaunty electro-swing rhythm holds the vignettes together.",
    application: "Petlea’s invitation has to make sense to people looking for different things. A person interested in vets needs a different clue from someone interested in training or pet-friendly places. Each service gets a picture an owner can recognise before the web address appears.",
    workflowHeading: "Three jokes that explain a directory",
    workflow: [
      {
        title: "Make the label visible in the action",
        copy: "A tiny vet examining enormous teeth gives the veterinary category a scene to itself. The steep difference in scale also makes a still frame worth looking at long enough to read the label."
      },
      {
        title: "Change the joke when the category changes",
        copy: "A trainer with a whistle and stopwatch times a hamster in its wheel. An octopus takes up the drums under the heading for pet-friendly places. The lettering stays familiar while the audience gets a fresh reason to look."
      },
      {
        title: "Bring the animals to the address",
        copy: "In the website frame, the animals gather around an open laptop. The screen carries the Petlea name and address. The animals the viewer has been following now point to the place those services live."
      }
    ],
    technologyHeading: "Illustration, lettering and a musical beat",
    technology: "The 2D character drawings keep the irregular edges of ink on paper. A line can carry a crocodile’s grin, while the coloured wash separates its belly from its snout. The categories have room for large lettering beside the drawings. The music gives the cuts a common pulse even as each animal behaves differently.",
    industry: {
      heading: "Where it helps pet directories and membership sites",
      copy: "Directories often serve owners, providers and venues on the same landing page. A visitor who recognises the trainer or veterinary scene already has a reason to explore that category. The invitation can name several audiences in half a minute without making someone read a directory aloud."
    },
    takeaway: "By the time the web address appears, a pet owner has a reason to visit.",
    source: {
      href: "https://alchemiqstudio.com/en/portfolio/petlea-2d-animation/",
      label: "Character artwork and production credits at Alchemiq Studio"
    }
  },
  "animation-philips": {
    headline: "Philips HealthSuite and the woman pushing a wall",
    opening: "About 25 seconds into the film, a woman in pink plants her feet and pushes against a dark shape taller than she is. On the other side, two people take up a rope and pull. Until this moment, the narrator has been talking about what each of us can do for our health. Now the picture asks a better question. Who helps when changing a habit gets hard?",
    direction: "The film gives the difficulty of change a physical form. The woman leans in, arms extended. One of the people pulling wears a white coat. As the narrator introduces the doctors and psychologists behind the Philips programme, you can see the effort being shared. That is the audience’s first introduction to coaching, several beats before it appears as a word on screen.",
    application: "Philips HealthSuite brought readings from connected health devices into an app with personal goals and coaching. For someone weighing up the programme, a list of compatible devices would leave an important question unanswered. Once I have a reading, what do I do with it? This 81-second explainer follows that question back into the kinds of choices a person makes at home.",
    workflowHeading: "From an escalator ride to a reason to check in tomorrow",
    workflow: [
      {
        title: "Recognise a moment from your own day",
        copy: "Early on, two people ride an escalator. In another scene, someone lies in bed. Small pictures of people at desks, on a sofa and on the move gather across the screen as the voice moves through food, activity, sleep and stress. Each moment is ordinary enough to pass unnoticed. Seeing them together makes the idea of a habit easier to grasp."
      },
      {
        title: "See why a reading alone leaves a gap",
        copy: "Around 18 seconds, the narration turns to weight, blood pressure and heart health. The pictures briefly give way to simple symbols, including a drop with a dial. Then the woman meets the wall. The cut gives the reading a human context. Knowing what to measure is one thing. Finding the support to change a routine is another."
      },
      {
        title: "Understand what the programme offers",
        copy: "In the middle of the film, an illustrated phone shows five circular indicators. The explanation expands into a blue circle with people at its centre and three labels around them. “Measure”, “Monitor” and “Motivate” each name a different job. A single reading gives someone a starting point. Checking again lets them see a pattern. The coaching gives them a reason to act on what they see."
      },
      {
        title: "Follow the idea off the phone",
        copy: "A football, pieces of fruit and a clock appear around the man in blue. In the final passage, the narrator follows a day from waking through activity to sleep. The viewer ends up back in familiar territory, with a clearer idea of when the programme might be useful to them."
      }
    ],
    technologyHeading: "How the animation makes a change of scale readable",
    technology: "The film combines flat 2D character animation, illustrated settings and animated interface graphics. You can recognise the woman by her pink top and tied-up hair even when her face carries little detail. At the wall, bent knees and the taut rope make effort legible. At the phone, the figures give way to rings and short labels so the eye can follow an idea about measurement. The edit times those shifts to the voiceover. The diagram arrives just as the narrator gives the three parts of the programme their names.",
    source: {
      href: "https://www.usa.philips.com/c-w/terms/terms-conditions-healthsuite-health-app.html",
      label: "Philips’ description of the HealthSuite app and connected devices"
    },
    industry: {
      heading: "Where this helps someone considering a digital health programme",
      copy: "A person who already owns a blood pressure monitor may understand perfectly well how to take a reading. What they may want to know is why they would open an app afterwards. The film gives them a way to think about that decision. They can follow one reading into a pattern over time and see where coaching fits a personal goal. For the educator introducing the programme, the circle on screen is a useful place to pause and ask which of those steps the viewer wants help with."
    },
    takeaway: "A reading tells someone where they are today. The film explains why they might come back tomorrow."
  },
  "animation-quality-homes": {
    headline: "Quality Homes makes the air in a kitchen visible",
    opening: "A man in red trainers opens the oven. We can see the food and the cabinets. What we usually cannot see is the air moving around him. That is the storytelling problem behind this short 3D sequence for a documentary about passive houses.",
    direction: "Begin with what a viewer already knows about cooking. The counter, oven door and mixing bowl give the room a familiar scale. Once the kitchen is established, smoke makes a change in the air visible against those same cabinets and windows.",
    application: "For an audience learning about passive houses, cooking provides a way into a technical discussion about indoor air. A viewer can watch what changes in an occupied room and bring that observation to the larger explanation of how the building works.",
    workflowHeading: "Building the room before explaining its air",
    workflow: [
      {
        title: "Give the kitchen an occupant",
        copy: "The character prepares food at the counter and bends to look inside the oven. The stirring bowl, cookware and open door put his hands and feet in relation to a real task. We can read the size of the kitchen from how he moves through it."
      },
      {
        title: "Let the air become part of the picture",
        copy: "Smoke fills the kitchen in a production still. Cabinets, windows and the figure give the viewer fixed points to compare as the air changes. The shot makes a normally invisible subject available for the documentary to explain."
      },
      {
        title: "Connect the room to the whole house",
        copy: "The production artwork moves between the occupied kitchen, a person in a bath and exterior house models. A close view can explain the activity inside one room. The house views give that activity a place in the larger building."
      }
    ],
    technologyHeading: "How the character and the building met in 3D",
    technology: "The production breakdown credits Photoshop, Maya, 3ds Max and After Effects across the 2D and 3D work. Character designs provided the reference for the models. Animation put the figure into contact with the oven and counter, while lighting, materials and compositing made the room and its changing air readable in the finished shots.",
    industry: {
      heading: "Where it helps housing educators and building designers",
      copy: "A floor plan can show where the kitchen is. A cooking scene gives a resident a reason to ask where smoke and stale air go. For an educator introducing ventilation, that question is a starting point people can recognise in their own homes."
    },
    takeaway: "Once the oven opens, ventilation becomes a question about an ordinary room.",
    source: {
      href: "https://www.mana.tv/work/quality-homes-3d",
      label: "See the kitchen sequence and character studies at Mana"
    }
  },
  "animation-mediaone": {
    headline: "MediaOne draws out what an advertiser buys across screens",
    opening: "A media buyer hears that a campaign can run across screens. That can mean the phone in someone’s hand, the television in the living room or a display they pass during the day. MediaOne’s 73-second whiteboard film gives a sales conversation about its All Screens Video service a common starting point.",
    direction: "A whiteboard is a good place to explain a relationship. A drawing can stay in sight as a second element appears beside it. The viewer can keep the first idea in mind while seeing what the next one adds. That matters when the offer is the relationship between placements across a campaign.",
    application: "A buyer and an account manager can watch the same short explanation before discussing the actual media plan. The useful follow-up is specific. Which screens will this audience encounter, what creative belongs on each and how will the advertiser judge the response?",
    workflowHeading: "Explaining a media plan one connection at a time",
    workflow: [
      {
        title: "Start with the buyer’s question",
        copy: "The project brief identifies All Screens Video as the service to explain. An advertiser first needs to understand what buying video across screens entails. The film gives that question its own minute before a sales team has to introduce placement details."
      },
      {
        title: "Build the explanation on a shared surface",
        copy: "Whiteboard-style reveals control when each piece of information enters the frame. Because a drawing can remain visible, the viewer can connect an earlier point to a new one without having to remember a previous slide."
      },
      {
        title: "Hand the conversation back to MediaOne",
        copy: "The green-and-blue M1 mark and MediaOne.digital address occupy a clean brand frame. Someone who has followed the explanation now has a name and destination to take into a discussion about their own audience and screens."
      }
    ],
    technologyHeading: "Whiteboard illustration and timed reveals",
    technology: "The edit uses 2D drawings, timed graphic reveals and narration to pace the explanation. Visual information can accumulate within one composition, then clear for the company mark. The contrast between the explanatory drawings and the sparse logo frame makes the change of purpose easy to read.",
    industry: {
      heading: "Where it helps media agencies and their clients",
      copy: "A sales team can use a short explanation to establish what a service includes before quoting placements. A client can then ask whether a proposed screen fits the audience and what creative it needs. Those are more useful questions than asking for the same video everywhere."
    },
    takeaway: "Knowing which screen carries the ad changes what a media buyer needs to ask.",
    source: {
      href: "https://www.cloudanimations.com/mediaone",
      label: "See the MediaOne whiteboard film at Cloud Animations"
    }
  },
  "matchday-pass": {
    headline: "Designing a Mobile-First Football Ticketing Experience",
    opening: "Two seats behind the north goal are €6 apart. On a block plan, North B12 and B14 look almost interchangeable. Sit in B14 and the reason for the cheaper ticket comes into view. A safety rail crosses the sightline. Matchday Pass makes that difference visible while a supporter can still change their mind.",
    direction: "We started with the choice a fan has to live with for the whole match. The stadium needed to work at two scales. From the tunnel it had to feel like a ground on matchday. From row B it had to be accurate to the individual chair in our model. We gave the tunnel, seats, rail and pitch positions in the same model so a supporter can turn around and look back at the same obstruction.",
    application: "The sample fixture lets a supporter compare the clear view and the lower price, or find a wheelchair platform with room for a companion. Someone who already knows the ground can go straight to the seat list and make the same booking by keyboard.",
    workflowHeading: "Walk in with the players, leave with a seat and gate",
    workflow: [
      {
        title: "Get your bearings at halfway",
        copy: "Scroll out of the west tunnel, cross the grass and rise above the centre spot. From here the north block is behind the goal and the east block is across the pitch. Pick North N12 to bring the rows within reach."
      },
      {
        title: "See what six euros buys",
        copy: "Open B14 and look towards the pitch from behind the rail. Its simulated price is €22. Return to the row and choose B12. The view clears and the price changes to €28. The sold-out B13 between them stays unavailable."
      },
      {
        title: "Take the access route through to entry",
        copy: "On the North platform, a supporter can choose wheelchair space P01 and add the adjacent P02 companion place for €0 in this fixture. The mock pass lists both places, Gate N2 and the level route. Those details are still there after the seat map closes."
      }
    ],
    technologyHeading: "Why each chair needed an address",
    technology: "Astro serves the demo. Three.js places 67,472 chairs in the model, with 21 selectable places tied to seat records. A seat ID sets the camera position and links the sightline to its price and entry details. The 8.4-second approach uses 504 rendered frames, composed separately for portrait and landscape. The final frame matches the interactive map. Still views rendered from that model carry the booking through when 3D is unavailable.",
    industry: {
      heading: "Where a view warning earns its place",
      copy: "A supporter comparing two prices can see the rail before committing money. A wheelchair user and companion can check whether they will sit together and use the same entrance. For a club’s ticketing and access teams, the sample pass is a useful acceptance test. Follow one pair from selection to entry and check that the seats, cost and route still agree. A live club would need to verify those details in its own ground."
    },
    takeaway: "The view, price and gate all belong to the same seat.",
    evidence: {
      heading: "What we checked in Chrome",
      copy: "In the desktop test, the supporter switched from the €28 seat to the €22 restricted-view seat and received the expected N2 gate on the sample confirmation. A separate keyboard-only test booked a wheelchair place and its companion seat on a phone viewport. The test suite also exercised booking with WebGL disabled."
    }
  },
  "emirates-seat-experience": {
    headline: "Choosing an A380 seat in three dimensions",
    opening: "Suite 1A and seat 54A both get the same label on a seat map, “window”. On the main deck, 54A sits in a group of three. Upstairs, 1A has a partition, a console and a window of its own. Cabin Atlas starts with what that label cannot tell a passenger before a long flight.",
    direction: "We put the camera where the passenger’s head would be. An overhead cutaway is useful for finding the row. Turning towards the window or back towards the aisle answers a different question about the space you will occupy. A traveller can move between those views without losing the seat they came to inspect.",
    application: "The demo follows one illustrative Dubai to London Heathrow flight across two decks and four cabins. Try comparing the window positions, then take one seat as far as the sample boarding pass. The airline, aircraft and cabin layout provide a setting for an independent design study.",
    workflowHeading: "Take a window seat all the way to the pass",
    workflow: [
      {
        title: "Find the row inside the aircraft",
        copy: "Open the A380 cutaway and switch between the upper and main decks. First Class uses a 1–2–1 layout. Economy uses 3–4–3. Select 1A from the cabin or use the keyboard-accessible map for the same suite."
      },
      {
        title: "Look back into the cabin",
        copy: "At 1A the view opens at seated eye height. Turn from the window towards the console and entertainment screen. Return to the map and try 54A to see how the relationship between window, neighbours and aisle changes downstairs. An optional 360° illustration gives another impression of each place."
      },
      {
        title: "Check the fee against the seat you chose",
        copy: "The review keeps the flight, seat and illustrative fee together. For 1A it shows AED 450. For 54A it shows AED 65. The final action generates a printable sample pass for that selection. The booking journey ends there."
      }
    ],
    technologyHeading: "Connecting a seat code to a camera position",
    technology: "Astro delivers the interface and Three.js renders the cutaway and cabins. A shared inventory describes each cabin’s deck, rows, columns, spacing and fees. Twenty available seat codes map to positions in the scene. The seat’s location also sets the starting camera direction, aiming a window passenger outwards and an aisle passenger towards the cabin. The optional AI-generated panoramas are separate illustrations.",
    industry: {
      heading: "What a passenger can decide before paying",
      copy: "Someone choosing a long-haul seat can inspect how enclosed a suite feels or where the aisle falls in relation to a window group, then weigh that against the fee. For an airline product team, this puts a concrete question to every cabin image. Does it describe the exact seat the passenger can buy? Connecting this design to a real booking system would require verified layouts and inventory for the aircraft assigned to the flight."
    },
    takeaway: "The window label stays the same. The view from 1A and 54A tells you why the choice matters."
  },
};
