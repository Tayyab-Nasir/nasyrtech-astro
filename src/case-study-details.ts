type CaseStudyDetail = {
  headline: string;
  workflowHeading: string;
  workflow: { title: string; copy: string }[];
  technologyHeading: string;
  technology: string;
  industry: { heading: string; copy: string };
  source?: { href: string; label: string };
  evidence?: { heading: string; copy: string };
};

export const caseStudyDetails: Partial<Record<string, CaseStudyDetail>> = {
  bookiewookie: {
    headline: 'BookieWookie, from manuscript to a readable edition',
    workflowHeading: 'From the first line to the exported book',
    technologyHeading: 'The author workspace and browser demo',
    workflow: [
      {
        title: 'Make a change and see it in the proof',
        copy: 'The sample opens to The Lantern Library. Change the author’s name or rewrite the sentence about the paper moth. The new byline appears on the cover and the new sentence appears in the chapter preview. You can also open a plain-text file in the editor and work from it within the tab.',
      },
      {
        title: 'Choose the cover and reading layout',
        copy: 'Switch the cover from midnight plum to library green and choose Large type. The edition preview keeps the cover and the chapter together so you can see what both changes do. The proof step then puts the downloadable EPUB and the print or PDF option alongside that preview.',
      },
      {
        title: 'Hand off the same edition you reviewed',
        copy: 'The EPUB carries the book title, author, title page, contents and revised chapter. It reflows in compatible readers. The print option gives the cover its own page and flows the chapter onto the pages that follow.',
      },
    ],
    technology: 'The main BookieWookie product uses Next.js and React for the author workspace, Tiptap for rich-text editing, Supabase PostgreSQL for project records, and Python services for tasks such as document processing. The NasyrTech demo is a separate Astro interface. It uses browser file APIs for import, fflate to package the EPUB, and a print stylesheet for PDF or paper proofs.',
    industry: {
      heading: 'Where it helps independent authors and small presses',
      copy: 'A title change or a final edit often arrives late. Keeping the manuscript, edition metadata and proof together gives the author or editor one place to check that the export reflects the latest decision. A small press can use the same workflow to hand an editor a reading copy and prepare a separate print proof for review.',
    },
  },
  forme: {
    headline: 'A skincare range you can recognise on the shelf',
    workflowHeading: 'From the carton to the product page',
    technologyHeading: 'Materials, typography and storefront design',
    workflow: [
      {
        title: 'Set the order of information on the pack',
        copy: 'FORME starts with a shelf problem. A skincare range needs enough visual continuity to look related and enough difference for someone to find the product they came for. The identity study uses chalk white and silver as the shared palette. Type and spacing carry the information so the material treatment can stay quiet.',
      },
      {
        title: 'Carry the same hierarchy online',
        copy: 'The same order carries into the storefront direction. Product photography establishes the range, clear product information answers the first questions, and the layouts leave room to compare. The study follows the same decision from the pack in a customer’s hand to the page on a small screen.',
      },
    ],
    technology: 'The work is a visual design study spanning packaging layouts, campaign art direction and storefront interface mockups. The proofs explore how surface finish, directional light and restrained typography work together across print and digital. A commerce platform and packaging production specifications would be decided during implementation.',
    industry: {
      heading: 'Where it helps skincare brands',
      copy: 'Set the hierarchy for product name, purpose and variant before extending a range. Carry the same distinctions onto collection pages and product detail pages. A customer who recognises the pack should be able to identify the same product online without reading a new set of labels.',
    },
  },
  nasyrtech: {
    headline: 'One studio identity, from the opening to the enquiry',
    workflowHeading: 'Where the circuit mark does its work',
    technologyHeading: 'Astro, React and the motion system',
    workflow: [
      {
        title: 'Give the mark a different role at each point',
        copy: 'The identity begins with the circuit-inspired N and the original wordmark. We worked out where each should lead. The animated opening can take a moment to introduce the symbol. Navigation needs an immediately recognisable mark. The footer gives the same geometry room to become a dimensional object.',
      },
      {
        title: 'Carry the identity through to an enquiry',
        copy: 'Royal blue and Archivo carry through service pages, case studies and enquiries. The website connects work to the service that produced it, then to an appropriate next step. Motion supports that progression with reveals and transitions, and visitors can pause it or use their system’s reduced-motion preference.',
      },
    ],
    technology: 'Astro generates the public pages as HTML. React handles selected interactive components. GSAP drives animation, Lenis supports smooth scrolling, and Three.js renders dimensional scenes. The Cloudflare Worker and D1 support the server-side enquiry workflow while the portfolio pages can be served as static content.',
    industry: {
      heading: 'Where it helps creative studios',
      copy: 'Define where a brand earns a moment of attention and where visitors need immediate access to information. A distinctive opening and a predictable service or enquiry path can share the same identity. The test is whether someone can move from a piece of work they like to what they need to commission.',
    },
  },
  orbit: {
    headline: 'A lifestyle storefront with two ways in',
    workflowHeading: 'From a collection story to a product choice',
    technologyHeading: 'Responsive storefront interface design',
    workflow: [
      {
        title: 'Give browsers and returning shoppers a route',
        copy: 'ORBIT explores two ways into a lifestyle catalogue. Someone arriving from a featured collection can follow that edit, while a shopper who already knows the category can go straight to it. The editorial opening and the ordinary shop navigation therefore have distinct jobs.',
      },
      {
        title: 'Make the catalogue easy to scan',
        copy: 'The visual study pairs large collection imagery with repeatable product layouts. Category names stay direct and product information follows a consistent order. On narrower screens the concept carries that order into a single-column journey so the move from story to browsing still makes sense.',
      },
    ],
    technology: 'The deliverable is a responsive UI and e-commerce design concept covering the homepage, category entry points and a proposed shopping journey. The interface studies define a reusable hierarchy for collection imagery and product information. Inventory, checkout and payments are implementation decisions for a working store.',
    industry: {
      heading: 'Where it helps lifestyle retailers',
      copy: 'Give customers a direct category route even when the homepage is built around a campaign. Agree on a standard order for product attributes before adding categories. That helps shoppers compare items and gives a merchandising team a structure it can maintain as the catalogue grows.',
    },
  },
  pulse: {
    headline: 'A wellbeing app that starts with today’s session',
    workflowHeading: 'From choosing a session to reviewing the week',
    technologyHeading: 'Mobile interface and progress states',
    workflow: [
      {
        title: 'Put the next session within reach',
        copy: 'The design starts with a person deciding whether they have time to move today. The daily screen gives that decision priority by featuring a session and an obvious next action. A separate weekly view lets someone look back at their activity after they have made the immediate choice.',
      },
      {
        title: 'Give weekly progress a place of its own',
        copy: 'The mobile studies connect session discovery, a focused daily view and a simple progress summary. Large touch targets make the first action easy to find. The sample activity illustrates how the two time scales work together, from the session in front of the user to the pattern across the week.',
      },
    ],
    technology: 'PULSE is a mobile UX and interface concept. The screens document navigation, component hierarchy and example progress states using illustrative activity. A future app would need to define how sessions are stored, how progress is calculated and which data users control.',
    industry: {
      heading: 'Where it helps wellbeing products',
      copy: 'Keep the question of what to do today distinct from the question of how the week went. When evaluating a prototype, ask someone to find a session and then explain their weekly progress from the screen. Those two tasks reveal whether the hierarchy supports action as well as reflection.',
    },
  },
  gap: {
    headline: 'Gap.com, from campaign imagery to the shopping bag',
    workflowHeading: 'From the campaign to a department or product',
    technologyHeading: 'The storefront stack',
    workflow: [
      {
        title: 'Design for two reasons to visit',
        copy: 'We designed two storefront journeys side by side. A campaign visitor can follow the collection from a styled outfit into the range. A returning shopper can use a department link or search directly. The campaign feature pairs a full-length view with a close-up, giving the first shopper a sense of fit and fabric while department navigation stays in reach for the second.',
      },
      {
        title: 'Carry campaign and everyday shopping onto mobile',
        copy: 'The build carries that hierarchy to phone layouts and keeps account, search and the bag in the header. Keyboard skip links provide access to key areas. Beyond the storefront, NasyrTech created social posts, paid advertising and a retail film. The film follows a Banana Republic shopper across mobile and the physical store, showing the kinds of handoffs a retail team needs to consider.',
      },
    ],
    technology: 'The Gap storefront uses Next.js, React and Tailwind CSS for responsive components and layouts. Akamai supports asset delivery, Optimizely supports experience testing, and New Relic supports performance monitoring. Together these give the retail team a way to publish campaign features, deliver image-heavy pages and observe how the storefront is running.',
    industry: {
      heading: 'Where it helps fashion retailers',
      copy: 'Plan the social creative, campaign landing page and product navigation together. A shopper who taps a knitwear campaign should see the same outfit on arrival and be able to reach the collection. A returning shopper who came for jeans needs search or department navigation on the same screen. Test both journeys on a phone before signing off the campaign.',
    },
  },
  'microsoft-onenote': {
    headline: 'A bicycle project, organised in OneNote in 60 seconds',
    workflowHeading: 'From a loose sketch to an organised notebook',
    technologyHeading: '2D interface animation and 3D scenes',
    workflow: [
      {
        title: 'Ground the story in a real task',
        copy: 'The film gives OneNote a job to do in its first minute. A bicycle project supplies familiar objects, measurements and a parts checklist. The story moves from that recognisable activity into the digital notebook, where annotations, pages and sections show how someone could organise the same work.',
      },
      {
        title: 'Move between the desk and the interface',
        copy: 'The film starts wide enough to make sense of the desk, then moves close enough to read the parts checklist. Viewers can see where a drawing or measurement belongs on the page. A wider view at the end shows the notebook on different devices.',
      },
    ],
    technology: 'The 60-second explainer combines 2D interface animation and compositing with 3D objects, lighting and camera movement. The dimensional scenes establish the setting. The flat interface views make the checklist and annotations readable. The portfolio player includes an English caption track.',
    industry: {
      heading: 'Where it helps software teams',
      copy: 'Choose one recognisable task and follow it to a finished state. A viewer should be able to explain what the product helped someone do after the film ends. Use closer interface views for the actions that matter and reserve wider shots for establishing context.',
    },
  },
  beautyline: {
    headline: 'Beautyline, from brand or category to the same cart',
    workflowHeading: 'From the catalogue to a Lalisse serum page',
    technologyHeading: 'Shopify collections and product pages',
    workflow: [
      {
        title: 'Give replenishment and discovery their own routes',
        copy: 'The catalogue gives shoppers two starting points. A customer restocking a familiar item can use the alphabetical brand directory. Someone looking for a type of product can enter one of six departments and narrow from a broader area such as skincare to a specific category.',
      },
      {
        title: 'Bring both routes to one product page',
        copy: 'Both routes lead to the same product detail page, where the product photography, description, quantity selector and Add to cart control sit together. The Lalisse serum page in the gallery shows how a brand or category visit ends at the same purchase decision. Delivery information is available from the storefront.',
      },
    ],
    technology: 'Beautyline’s public store runs on Shopify. The storefront uses the platform’s catalogue, collection, product and cart features. Category and brand navigation organise the same set of products around two shopping behaviours, while a shared product layout gives individual brands room for their own imagery and descriptions.',
    industry: {
      heading: 'Where it helps multibrand retailers',
      copy: 'Organise a multibrand catalogue for both replenishment and discovery. Keep brand naming consistent and place an item in the categories a first-time shopper would actually use. Review important product pages from both entry paths and check that quantity, price, delivery information and the purchase action are easy to locate.',
    },
  },
  'tesla-cybertruck': {
    headline: 'Cybertruck 3D, from vehicle reveal to specifications',
    workflowHeading: 'From the light bar to the product details',
    technologyHeading: 'Framer and scroll-driven 3D',
    workflow: [
      {
        title: 'Reveal the vehicle in motion',
        copy: 'The opening introduces the vehicle through the light bar, the 3D model and a changing camera angle. Scrolling hands the story from that first reveal to the details a visitor came to investigate, including the vehicle’s capability, interior, Powershare and specifications.',
      },
      {
        title: 'Hand the story over to product information',
        copy: 'The experience alternates between spatial presentation and readable product chapters. The vehicle can carry the sense of scale and form in the opening. Photography and written information then explain features in a way visitors can scan, revisit and use to answer specific questions.',
      },
    ],
    technology: 'The live showcase is built in Framer. It combines 3D vehicle modelling, scroll-driven camera work, motion graphics, responsive website layouts and video. The website capture and footage on this case page let readers compare the moving opening with the editorial product chapters.',
    industry: {
      heading: 'Where it helps automotive teams',
      copy: 'Give immersive media a precise task, such as making a vehicle’s shape or scale easier to understand. Pair it with an accessible, readable path to specifications and features. A shopper who wants cargo or power details should still be able to reach them quickly after the opening reveal.',
    },
  },
  cdrc: {
    headline: 'CDRC, from studio identity to a project enquiry',
    workflowHeading: 'From a project image to an enquiry',
    technologyHeading: 'Next.js, static hosting and search foundations',
    workflow: [
      {
        title: 'Use the identity to introduce the practice',
        copy: 'Canadian Design Resource Center needed the brand, architectural work and services to read as one practice. The site uses the emblem, editorial typography and a material-led opening to establish that identity, then gives visitors distinct paths into projects, expertise, process and contact.',
      },
      {
        title: 'Give each project a page of its own',
        copy: 'The portfolio structure takes someone from a selected project image to a standalone story. A prospective client can see interiors and architecture in context, then learn what the studio offers and how to get in touch. The film pairs architecture footage supplied by CDRC with the studio’s animated identity.',
      },
    ],
    technology: 'The published site uses Next.js with static export on Netlify. Its SEO foundations include descriptive titles, semantic page content, internal links, a robots file and a sitemap. Responsive layouts and separate project URLs make individual work easy to open and share.',
    industry: {
      heading: 'Where it helps design practices',
      copy: 'Give each project a page with enough context to make the photographs useful. Organise the portfolio so visitors can move from a relevant example to the practice’s expertise and then to an enquiry. This is particularly valuable when the link shared by a referral goes straight to a project page.',
    },
  },
  fastestvpn: {
    headline: 'FastestVPN, from device choice to connection',
    workflowHeading: 'From finding the right device to opening the app',
    technologyHeading: 'VPN clients, browser extensions and protocols',
    workflow: [
      {
        title: 'Put platform choice on the website',
        copy: 'The website and app work starts with discovery. Visitors need to understand what the service does, select the device they use and find the relevant download or support path. The site connects its product information and device choices to actual application previews so customers know what they are about to install.',
      },
      {
        title: 'Carry the visual language into the VPN client',
        copy: 'The case study shows those choices through the published homepage walkthrough and client product imagery. The website has room to explain the offering and support paths. The app views carry the same visual language into the smaller space where someone needs to see connection state and take an action.',
      },
    ],
    technology: 'FastestVPN provides platform-specific clients and browser extensions. Its Windows app supports WireGuard, OpenVPN and IKEv2, with automatic protocol selection available. The everyday connection flow can stay simple while the settings give users a way to change protocols when they need to.',
    source: { href: 'https://support.fastestvpn.com/tutorials/windows/app/', label: 'FastestVPN’s Windows app guide' },
    industry: {
      heading: 'Where it helps privacy software teams',
      copy: 'Treat the gap between a marketing page and an installed app as part of onboarding. A visitor should know which version to download, what the app will look like and where help lives. Inside the client, make connection state clear enough to interpret at a glance.',
    },
  },
  zoox: {
    headline: 'Zoox, from learning about the robotaxi to requesting a ride',
    workflowHeading: 'From the website to the pickup point',
    technologyHeading: 'Website and mobile rider interfaces',
    workflow: [
      {
        title: 'Explain where and how to ride',
        copy: 'The website introduces the robotaxi and answers practical questions a first-time rider would have, including where to ride and how to get the app. The rider app continues that journey with a smaller set of immediate tasks. Zoox’s rider manual describes how applicable app-based journeys move from a ride request to waiting, vehicle arrival and pickup.',
      },
      {
        title: 'Keep the next action visible in the app',
        copy: 'The website and app views give the same service two different types of information. The web experience can explain the vehicle and the service area. The mobile experience has to keep the next action and rider status clear while someone is preparing to board or looking for help.',
      },
    ],
    technology: 'The documented experience spans the public website and native mobile rider-app surfaces, with location, ride status and support presented in the rider interface. The case study focuses on the rider-facing product and its design. The gallery uses public imagery from Zoox’s app listing and website.',
    source: { href: 'https://zoox.com/app', label: 'Zoox’s rider app' },
    industry: {
      heading: 'Where it helps mobility operators',
      copy: 'Make the handoff from explanation to action explicit. A first-time rider should be able to find the service area before downloading the app and identify their immediate next step once a ride is requested. Instructions worth understanding in advance also need to be easy to find on the day of travel.',
    },
  },
  boddle: {
    headline: 'Boddle, from arcade play to a maths question',
    workflowHeading: 'How a player knows what to do next',
    technologyHeading: '3D gameplay, adaptive questions and audio aids',
    workflow: [
      {
        title: 'Show the next ingredient and confirm progress',
        copy: 'Boddle translates elementary learning into activities that children can act on. One published arcade screen asks a player to assemble a burger from ingredients. Check marks record completed actions, an arrow identifies the next ingredient, and counters frame the game. A separate geometry example brings the same clarity to a comparison task using baseball bats.',
      },
      {
        title: 'Put the learning support beside the problem',
        copy: 'The geometry example gives learners a picture, answer choices and an audio aid near the task. Boddle’s public product also describes adaptive practice and instructional support. The design challenge is keeping the next action legible across gameplay, questions and feedback so the student can return to the task after using a help control.',
      },
    ],
    technology: 'The public product is a 3D educational game available in web browsers and on mobile. Its documented learning features include adaptive difficulty, text-to-speech and instructional video. The case imagery shows how interface elements such as feedback, audio controls and progress indicators sit inside the game experience.',
    source: { href: 'https://www.boddlelearning.com/accessibility-statement', label: 'Boddle’s accessibility and learning features' },
    industry: {
      heading: 'Where it helps educational game teams',
      copy: 'Review the learning action and the game action in the same screen. A player should be able to identify the task, see whether an action counted, and find help without leaving the activity. That gives a team specific design questions to test with students before evaluating learning outcomes.',
    },
  },
  'cobra-kai': {
    headline: 'Cobra Kai, from character select to browser combat',
    workflowHeading: 'From choosing a fighter to reading the action',
    technologyHeading: 'Browser-game delivery and hosting',
    workflow: [
      {
        title: 'Use character selection to open the campaign',
        copy: 'The campaign translates an entertainment property into a short browser-based arcade experience. Character selection gives the player a recognisable entry point. The visual design carries the same energy into the fighting screen, where the selected character becomes part of the action.',
      },
      {
        title: 'Make combat feedback easy to read',
        copy: 'The interface moves from a deliberate choice to fast combat feedback. The gallery captures the arcade presentation in use. It shows the design problem behind a playable campaign: keeping the screen expressive enough to feel like the property and clear enough for someone to understand during play.',
      },
    ],
    technology: 'The deliverable is a web-delivered arcade game with character selection, combat states and responsive visual feedback. The original public game link uses Amazon S3 website hosting. The case evidence shows the playable browser delivery and game UI.',
    industry: {
      heading: 'Where it helps entertainment marketers',
      copy: 'Build the game around an action that already belongs to the story world. Make the first playable moment arrive quickly, then test whether a first-time player understands the choice and the feedback. The campaign should feel recognisable during the interaction as well as on the opening screen.',
    },
  },
  'whatsapp-workflow': {
    headline: 'A WhatsApp enquiry, from first message to handoff',
    workflowHeading: 'From incoming message to an owned next step',
    technologyHeading: 'React prototype and proposed integrations',
    workflow: [
      {
        title: 'Classify the enquiry and draft a response',
        copy: 'The demo follows a synthetic enquiry as it is classified, given a draft response, referred for review and prepared for a CRM handoff. Each stage exposes enough context for a reader to see what information travels with the message and where someone can take ownership.',
      },
      {
        title: 'Put a reviewer before the CRM handoff',
        copy: 'A human review step sits between interpreting the enquiry and making a project commitment. The interactive panels let a visitor inspect the stages without contacting anyone. For example, a team could approve a standard answer about business hours and send a question about a project price to an account owner with the original message attached.',
      },
    ],
    technology: 'The public prototype is a browser-based React demonstration using predefined sample messages and UI states. WhatsApp Business, an AI intent and drafting service, and a CRM are proposed integration points. A production build would require approved account access, input validation, audit logs and a way to retry a failed handoff.',
    industry: {
      heading: 'Where it helps service and support teams',
      copy: 'Decide who owns the next action before automating a response. Carry the original enquiry and the proposed action into the handoff so staff can respond without asking the visitor to repeat themselves. Review ambiguous requests with a real operator before enabling automated routing.',
    },
  },
  'email-outreach': {
    headline: 'An outreach draft, from research to a reviewed reply',
    workflowHeading: 'From a brief to a decision on the reply',
    technologyHeading: 'React prototype and proposed mail workflow',
    workflow: [
      {
        title: 'Give the reviewer the context behind the draft',
        copy: 'The demo starts from a synthetic business brief. It carries relevant context into a draft and makes human approval a distinct stage before a simulated send. When a sample reply comes back, the workflow shows three possible next actions: follow up, pass it to a person or close the task.',
      },
      {
        title: 'Route the reply to the person or task that needs it',
        copy: 'The key design choice is keeping source context, draft and decision visible together. A reviewer can ask whether the opening claim is supported, whether the recipient has a reason to care, and whether a reply requires a person to take over. The interface gives those choices a place in the workflow.',
      },
    ],
    technology: 'This browser-based React prototype uses predefined data and simulated workflow states. Drafting and reply classification are proposed AI steps. A production integration would need a permissioned contact source, a managed sending provider, opt-out handling and logs that preserve the reviewer’s decision.',
    industry: {
      heading: 'Where it helps sales and partnership teams',
      copy: 'Design the reply process at the same time as the draft process. Define which replies stop further follow-up, which need a handoff and what evidence a reviewer should see before approval. That gives the team a process it can supervise as activity grows.',
    },
  },
  'animation-cashopera': {
    headline: 'Cashopera’s 61-second illustrated explainer',
    workflowHeading: 'How an airliner sets the scene in seconds',
    technologyHeading: '2D illustration, motion and editing',
    workflow: [
      {
        title: 'Establish the setting with a few shapes',
        copy: 'The 61-second Cashopera film presents its message through illustrated scenes. The frame shown here uses an airplane in solid blue, white and yellow to establish a recognisable setting with very little visual detail. Large, distinct shapes let the audience identify the scene quickly in a short edit.',
      },
      {
        title: 'Give the important action time to register',
        copy: 'The sweep of the blue fuselage and the row of windows do most of the work in this shot. Those large shapes are legible in a small player. In a film this short, recognising the setting quickly leaves more time to follow the idea that the scene introduces.',
      },
    ],
    technology: 'The finished film uses 2D illustration, motion graphics, scene timing and editing. Flat shapes and a limited palette make the imagery legible in a small player. The published version is delivered through Vimeo on this case page.',
    industry: {
      heading: 'Where it helps service marketers',
      copy: 'When a service is difficult to picture, storyboard it around familiar situations. Screen the rough sequence on a phone and ask a viewer what each shot represents. Any scene that needs a second explanation is a candidate for simpler imagery or a clearer transition.',
    },
  },
  'animation-petlea': {
    headline: 'Petlea’s hand-drawn introduction for pet owners',
    workflowHeading: 'How the film earns attention in 33 seconds',
    technologyHeading: '2D character work and textured lettering',
    workflow: [
      {
        title: 'Make the audience the subject of the frame',
        copy: 'Petlea uses a 33-second 2D film to speak to a pet audience. Its artwork pairs a paper-like surface and hand-lettered type with a friendly illustrated approach. The callout shown in the case image makes the audience the subject of the frame and can be read in a glance.',
      },
      {
        title: 'Carry one illustration style through the edit',
        copy: 'The opening artwork uses a pale blue circle to frame the words for pet owners. The pencil-like lettering and paper texture connect typography to the character illustration. Petlea can establish who the film is for with a single readable image.',
      },
    ],
    technology: 'The published film uses 2D illustration, character animation, hand-drawn lettering and textured compositing. These techniques keep the on-screen copy and illustrated scenes in the same visual world. The portfolio uses the original Vimeo player for playback.',
    industry: {
      heading: 'Where it helps pet brands',
      copy: 'Put the person the film is for into the opening idea. A short introduction for a pet audience can establish its tone through one readable message and a visual style that suits the relationship people have with their animals. Save extra product detail for the page the film leads to.',
    },
  },
  'animation-philips': {
    headline: 'Philips, explained through illustrated people',
    workflowHeading: 'How the film keeps people at the centre',
    technologyHeading: '2D figures, graphic transitions and compositing',
    workflow: [
      {
        title: 'Establish who the scene concerns',
        copy: 'The 81-second Philips film uses illustrated people to give the information a human context. In the published artwork, the simple silhouettes and a small number of colours make the people the focus. The visual language gives the film room to introduce new information without asking viewers to decode a new illustration style in each scene.',
      },
      {
        title: 'Give each new piece of information space',
        copy: 'In the published frame, two people stand against a turquoise background. Their pink and blue clothes make them easy to distinguish without introducing facial detail. Keeping the people immediately readable leaves room for graphics to carry the information around them.',
      },
    ],
    technology: 'The finished explainer uses 2D character illustration, flat-colour graphics, animated transitions and compositing. The limited visual palette helps separate the main figures from supporting detail. The original film is available through the embedded Vimeo player.',
    industry: {
      heading: 'Where it helps consumer technology teams',
      copy: 'For an information-heavy film, assign each scene a single audience question and decide what viewers need to remember. Use a consistent visual vocabulary across scenes, then check the rough edit with someone unfamiliar with the subject to see where context still needs to be added.',
    },
  },
  'animation-quality-homes': {
    headline: 'Quality Homes, seen through an everyday kitchen scene',
    workflowHeading: 'How a daily activity sets the scale of a room',
    technologyHeading: '3D characters, modelling, materials and light',
    workflow: [
      {
        title: 'Put a character to work in the kitchen',
        copy: 'Quality Homes uses a 58-second 3D film to place the audience inside a lived-in home. In the published kitchen scene, a character mixes ingredients at the counter. Daylight, cabinetry and ordinary objects give the action a believable scale and make the space understandable through use.',
      },
      {
        title: 'Frame the action and the space together',
        copy: 'The 3D staging puts the character and the environment in the same shot. The composition guides attention towards the action while keeping the kitchen readable around it. That is a production decision with a direct effect on the story: viewers can understand both what someone is doing and where it is happening.',
      },
    ],
    technology: 'The film uses 3D character animation, environment modelling, materials, lighting and rendered camera shots. Props and contact with the character give the environment a sense of use. The case page delivers the finished film through Vimeo.',
    industry: {
      heading: 'Where it helps residential property teams',
      copy: 'Use an ordinary activity to communicate scale and context. A short scene of someone cooking, arriving or sitting down can help a viewer interpret a room faster than an empty camera move. Match the setting and activity to the part of the home a buyer most needs to understand.',
    },
  },
  'animation-mediaone': {
    headline: 'MediaOne’s message, drawn one step at a time',
    workflowHeading: 'How the drawings carry the explanation',
    technologyHeading: 'Whiteboard illustration and timed reveals',
    workflow: [
      {
        title: 'Show a relationship before adding the next step',
        copy: 'MediaOne’s 73-second whiteboard explainer presents its message as a sequence of drawn ideas. The format can hold a connection on screen as the next part is introduced, giving the audience time to read a relationship before the edit moves on.',
      },
      {
        title: 'Give the finished explanation a branded close',
        copy: 'A drawing can introduce a part of the process and stay on screen while the next part appears. The brand frame has a different job. It clears space for the green and blue MediaOne mark so the viewer can connect the explanation to the company that provided it.',
      },
    ],
    technology: 'The production uses 2D whiteboard-style illustration, timed reveals, composition and editing. The drawing order supplies structure within a scene and cuts divide the larger explanation into sections. The public film is embedded through Vimeo.',
    industry: {
      heading: 'Where it helps B2B service teams',
      copy: 'For a process or service that depends on several connected steps, sketch the order a new buyer needs to understand them. Reveal each relationship when it matters and leave time to read it. The same sequence can help a sales team find the point where a prospect needs more context.',
    },
  },
  'matchday-pass': {
    headline: 'Designing a Mobile-First Football Ticketing Experience',
    workflowHeading: 'From the players’ tunnel to gate N2',
    technologyHeading: 'Astro, Three.js and the stadium model',
    workflow: [
      {
        title: 'Find a seat and check the view',
        copy: 'The prototype follows a supporter from the players’ tunnel to the pitch, up to the stadium map and then into an individual seat view. A phone user can compare blocks, inspect what a rail does to the view and return to the selection with the seat identity intact.',
      },
      {
        title: 'Carry the seat and access route to the gate',
        copy: 'North B14 has a safety rail in view and costs €22 in the simulation. North B12 offers a clear view at €28. The accessible platform lets a wheelchair user add an adjacent companion place. The review carries those choices forward with the price, and the sample pass identifies the gate and access route.',
      },
    ],
    technology: 'Astro serves the standalone demo. Three.js renders the bowl, pitch and individually modelled seats, with 21 selectable places in the sample inventory. Seat IDs tie the list to the camera and the mock pass. Separate portrait and landscape films use 504 model-rendered frames at 60 frames per second for the opening flight.',
    evidence: {
      heading: 'What we checked in Chrome',
      copy: 'In the desktop test, the supporter switched from the €28 seat to the €22 restricted-view seat and received the expected N2 gate on the sample confirmation. A separate keyboard-only test booked a wheelchair place and its companion seat on a phone viewport. The test suite also exercised booking with WebGL disabled.',
    },
    industry: {
      heading: 'Where it helps clubs and venue operators',
      copy: 'Keep the seat identifier consistent through discovery, price review and entry. Give restricted views and companion options plain-language descriptions where the choice happens. Before rollout, verify the sightlines and access route at the real venue and make sure the same information reaches the confirmation.',
    },
  },
  'emirates-seat-experience': {
    headline: 'Choosing an A380 seat in three dimensions',
    workflowHeading: 'From the aircraft cutaway to the view from 1A',
    technologyHeading: 'Astro, Three.js and seat-level panoramas',
    workflow: [
      {
        title: 'Open the deck and choose a seat',
        copy: 'Cabin Atlas follows a sample Dubai to London Heathrow journey from the aircraft exterior into a two-deck cutaway. Travellers can choose a cabin and select one of twenty sample seats from the 3D view or keyboard-accessible seat map. The view opens at a seated passenger’s eye level so a traveller can inspect the window, aisle and fixtures.',
      },
      {
        title: 'Check the view, fee and sample boarding pass',
        copy: 'The cabin, seat and illustrative fee travel together into the review. From suite 1A, the passenger can turn from the window towards the console and entertainment screen. They can go back to the map, choose another seat, and review the new selection before printing a sample pass. A 360° illustration is available from the seat if they want another view.',
      },
    ],
    technology: 'The demo uses Astro and Three.js for the web interface and 3D cabin. The seat inventory maps individual selections to camera positions inside the cabin. Separate AI-generated 360° panoramas illustrate the sample seats, and the confirmation generates a printable example for the simulated journey.',
    industry: {
      heading: 'Where it helps airline booking teams',
      copy: 'Show the physical differences that matter to a passenger as close as possible to the seat choice. Keep the seat and any additional fee visible in review. An airline implementation would need aircraft-specific inventory and verified cabin references, especially when equipment changes on a route.',
    },
  },
};
