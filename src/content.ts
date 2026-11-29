import { artSrc, artworkAlt, projectArt, serviceArt } from './media-catalog';
import { newConcepts } from "./showcase-content";
import { completedProjects } from './completed-projects';
import type { CompletedProject } from './completed-projects';
import { expansionProjects } from './project-expansion';
export type Project = {
  name:string;description:string;type:string;image:string;alt:string;tags:string[];body:string[];
  status:'concept'|'in-house'|'completed';
} & Partial<Omit<CompletedProject,'name'|'description'|'type'|'image'|'alt'|'tags'|'body'|'status'>>;
export const projects: Project[] = [
  {
    name: "VORA",
    description: "Turning up the volume on a new identity.",
    type: "Brand identity & art direction",
    image: "/images/vora-audio.webp",
    alt: "Black VORA headphones and blue packaging on a vivid blue studio backdrop",
    tags: ["Brand strategy", "Identity", "Art direction"],
    body: [
      "A self-initiated concept for an audio brand with something to say. VORA explores how a confident identity can make everyday technology feel personal.",
      "The direction brings oversized typography, a saturated blue palette, and precise product imagery into one recognisable system. It is designed to travel from packaging and merchandise to a digital storefront.",
      "Scope explored: positioning, wordmark, packaging direction, art direction, and an e-commerce visual language. This is a concept study, not a commissioned client project.",
    ],
  },
  {
    name: "FORME",
    description: "A quieter kind of confidence.",
    type: "Branding & digital direction",
    image: "/images/forme-skincare.webp",
    alt: "FORME skincare packaging in silver and chalk white with chrome spheres",
    tags: ["Branding", "Packaging", "Digital"],
    body: [
      "A self-initiated skincare concept built around clarity. FORME balances a restrained identity with tactile materials and deliberate, generous space.",
      "Silver, white, and directional light bring the product into focus. The same logic shapes the digital direction: helpful information, straightforward choices, and a calm path to discovery.",
      "Scope explored: brand identity, packaging, campaign art direction, and storefront direction. This original concept illustrates an approach, not a completed client engagement.",
    ],
  },
  {
    name: "PLAY/SHIFT",
    description: "Serious about the power of play.",
    type: "Campaign & interactive direction",
    image: "/images/play-shift.webp",
    alt: "Cobalt and lime game controller and glossy geometric objects in a blue studio",
    tags: ["Campaign", "3D direction", "Interactive"],
    body: [
      "An original concept at the intersection of games, culture, and visual experimentation. PLAY/SHIFT takes the energy of play and turns it into a bold campaign direction.",
      "Glossy blue forms and sharp lime accents create a world that can move between interactive experiences, animation, and social campaigns. The idea is simple: invite people to participate.",
      "Scope explored: campaign identity, 3D art direction, motion language, and interactive experience concepts. This is self-initiated exploratory work.",
    ],
  },
  {
    name: "NasyrTech",
    description: "Our identity, brought to life.",
    type: "Identity & motion system",
    image: "/images/nasyrtech-logo.png",
    alt: "The supplied NasyrTech circuit N symbol and custom wordmark in white and blue",
    tags: ["Identity", "Motion", "Digital"],
    body: [
      "An in-house brand exploration built around the NasyrTech mark: a circuit-inspired N, custom lettering, and a distinct blue signature.",
      "The identity moves from a short opening sequence into quiet moments throughout the digital experience. The original supplied logo artwork anchors every variation.",
      "Scope: brand application, logo motion and interactive website direction. This is our own identity study, not a commissioned client engagement."
    ],
  },
  ...newConcepts,
  ...completedProjects,
  ...expansionProjects,
].map((project,index):Project=>({...project,status:'status' in project?project.status:index===3?'in-house':'concept',image:artSrc(projectArt[index]),alt:artworkAlt[projectArt[index]] || project.alt}));
export const projectAttribution = (index:number) => projects[index].attribution || (projects[index].status==='in-house'?'In-house identity':'Original concept');
export const projectOrder = () => projects.map((_,index)=>index).sort((a,b)=>
  Number(projects[b].status==='completed')-Number(projects[a].status==='completed') ||
  Number(projects[b].slug==='matchday-pass')-Number(projects[a].slug==='matchday-pass'));
export const services = [
  {
    "id": "branding-design",
    "title": "Branding & design",
    "preview": "A brand that feels unmistakably yours.",
    "description": "Build a consistent identity across every customer touchpoint. Our branding and graphic design services connect your logo, brand guidelines, packaging and merchandise into a visual system people can recognise.",
    "image": "branding-design",
    "alt": "Pastel design stationery, silver paper clips and a planner arranged on a white studio surface.",
    "position": "60% 62%",
    "groups": [
      {
        "title": "Identity & direction",
        "items": [
          "Brand strategy & positioning",
          "Brand identity design",
          "Logo design",
          "Brand guidelines"
        ]
      },
      {
        "title": "Packaging & print",
        "items": [
          "Packaging design",
          "Print collateral & stationery",
          "Brochures & promotional materials"
        ]
      },
      {
        "title": "Brand in the world",
        "items": [
          "Merchandise design",
          "Social media brand assets",
          "Art direction"
        ]
      }
    ],
    "items": [
      "Brand strategy & positioning",
      "Brand identity design",
      "Logo design",
      "Brand guidelines",
      "Packaging design",
      "Print collateral & stationery",
      "Brochures & promotional materials",
      "Merchandise design",
      "Social media brand assets",
      "Art direction"
    ]
  },
  {
    "id": "websites-ecommerce",
    "title": "Websites & e-commerce",
    "preview": "From first visit to confident checkout.",
    "description": "Bring your business online with website design and development built around clear journeys, responsive layouts and useful content. We design Shopify stores and support Walmart and eBay storefronts with consistent branding and product presentation.",
    "image": "websites-ecommerce",
    "alt": "Minimal desktop workstation with a widescreen display, white keyboard and silver accessories.",
    "position": "48% 48%",
    "groups": [
      {
        "title": "Web design & development",
        "items": [
          "Custom website design & development",
          "Responsive UI/UX design",
          "Landing pages",
          "WordPress & Webflow websites"
        ]
      },
      {
        "title": "Stores & marketplaces",
        "items": [
          "Shopify store design & development",
          "Walmart storefront & listing design",
          "eBay store design & setup",
          "E-commerce product-page design"
        ]
      },
      {
        "title": "A considered launch",
        "items": [
          "Content management",
          "Website performance optimization",
          "Technical SEO foundations",
          "Store integrations"
        ]
      }
    ],
    "items": [
      "Custom website design & development",
      "Responsive UI/UX design",
      "Landing pages",
      "WordPress & Webflow websites",
      "Shopify store design & development",
      "Walmart storefront & listing design",
      "eBay store design & setup",
      "E-commerce product-page design",
      "Content management",
      "Website performance optimization",
      "Technical SEO foundations",
      "Store integrations"
    ]
  },
  {
    "id": "apps-products",
    "title": "Web & mobile apps",
    "preview": "Useful ideas. Intuitive products.",
    "description": "Turn a business idea into a web application or mobile app that is clear to use and ready for real workflows. Our app design and development services connect product planning, UX, interface design, integrations and testing.",
    "image": "apps-products",
    "alt": "Close view of a hand holding a slim silver smartphone against a dark background.",
    "position": "49% 48%",
    "groups": [
      {
        "title": "Product design",
        "items": [
          "Product discovery & UX design",
          "Interactive prototypes",
          "UI design & design systems"
        ]
      },
      {
        "title": "Application development",
        "items": [
          "Web app design & development",
          "Mobile app design & development",
          "iOS & Android applications",
          "Flutter app development",
          "SaaS product development"
        ]
      },
      {
        "title": "Connected experiences",
        "items": [
          "API integrations",
          "Dashboards & business tools",
          "App testing & quality assurance"
        ]
      }
    ],
    "items": [
      "Product discovery & UX design",
      "Interactive prototypes",
      "UI design & design systems",
      "Web app design & development",
      "Mobile app design & development",
      "iOS & Android applications",
      "Flutter app development",
      "SaaS product development",
      "API integrations",
      "Dashboards & business tools",
      "App testing & quality assurance"
    ]
  },
  {
    "id": "marketing-growth",
    "title": "Digital marketing",
    "preview": "Reach the right people. Give them a reason.",
    "description": "Connect your brand with the people looking for it. Our digital marketing services bring together SEO, social media, paid advertising, email and lead generation around a clear go-to-market strategy and measurable campaign goals.",
    "image": "marketing-growth",
    "alt": "Large outdoor campaign billboard in a clean silver frame against a pale sky.",
    "position": "55% 46%",
    "groups": [
      {
        "title": "Search & social",
        "items": [
          "Search engine optimization (SEO)",
          "Social media marketing",
          "Social media management",
          "Content strategy"
        ]
      },
      {
        "title": "Paid campaigns",
        "items": [
          "Google Ads (formerly AdWords)",
          "Paid social media campaigns",
          "Ad creative & campaign planning",
          "Campaign reporting & optimization"
        ]
      },
      {
        "title": "Pipeline & growth",
        "items": [
          "Email marketing",
          "Cold outreach campaigns",
          "Go-to-market strategy",
          "Lead generation",
          "Conversion optimization"
        ]
      }
    ],
    "items": [
      "Search engine optimization (SEO)",
      "Social media marketing",
      "Social media management",
      "Content strategy",
      "Google Ads (formerly AdWords)",
      "Paid social media campaigns",
      "Ad creative & campaign planning",
      "Campaign reporting & optimization",
      "Email marketing",
      "Cold outreach campaigns",
      "Go-to-market strategy",
      "Lead generation",
      "Conversion optimization"
    ]
  },
  {
    "id": "animation-video",
    "title": "Animation & video",
    "preview": "Complex ideas, made easy to feel.",
    "description": "Show how a product works, explain a service or give a campaign a distinct visual voice. Our animation and video production services span 2D explainers, 3D product animation, motion graphics, SaaS product videos and advertising creative.",
    "image": "animation-video",
    "alt": "Professional cinema camera with a large lens mounted on a production rig.",
    "position": "43% 50%",
    "groups": [
      {
        "title": "Animated storytelling",
        "items": [
          "2D animation",
          "Whiteboard animation",
          "2D whiteboard explainer videos",
          "3D explainer videos",
          "Motion graphics"
        ]
      },
      {
        "title": "Products in motion",
        "items": [
          "3D product animation",
          "SaaS product videos",
          "Product demonstrations"
        ]
      },
      {
        "title": "Campaign video",
        "items": [
          "Promotional videos",
          "UGC ad creative",
          "AI avatar videos",
          "Social media video ads"
        ]
      }
    ],
    "items": [
      "2D animation",
      "Whiteboard animation",
      "2D whiteboard explainer videos",
      "3D explainer videos",
      "Motion graphics",
      "3D product animation",
      "SaaS product videos",
      "Product demonstrations",
      "Promotional videos",
      "UGC ad creative",
      "AI avatar videos",
      "Social media video ads"
    ]
  },
  {
    "id": "games-experiences",
    "title": "Games & experiences",
    "preview": "Build worlds people want to play in.",
    "description": "Create interactive experiences that invite participation. Our game design and development services connect gameplay, visual direction, prototyping and production for browser games, mobile games and playable brand experiences.",
    "image": "games-experiences",
    "alt": "Silver game controller with illuminated cyan rings around both analog sticks.",
    "position": "48% 40%",
    "groups": [
      {
        "title": "Game design",
        "items": [
          "Game concepts & mechanics",
          "Gameplay design",
          "Game UI/UX",
          "Interactive prototypes"
        ]
      },
      {
        "title": "Game development",
        "items": [
          "2D & 3D game development",
          "Browser games",
          "Mobile games",
          "Game testing"
        ]
      },
      {
        "title": "Interactive experiences",
        "items": [
          "Playable brand experiences",
          "WebGL & Three.js experiences",
          "Gamification"
        ]
      }
    ],
    "items": [
      "Game concepts & mechanics",
      "Gameplay design",
      "Game UI/UX",
      "Interactive prototypes",
      "2D & 3D game development",
      "Browser games",
      "Mobile games",
      "Game testing",
      "Playable brand experiences",
      "WebGL & Three.js experiences",
      "Gamification"
    ]
  },
  {
    "id": "ai-automation",
    "title": "AI & automation",
    "preview": "Less repetitive work. More room to grow.",
    "description": "Connect enquiries, inventory and reporting with custom workflows, AI chatbots and voice agents. Use the free worksheet to choose your first automation.",
    "image": "ai-automation",
    "alt": "Close-up of a computer circuit board with microchips and electronic components lit in blue and amber.",
    "position": "52% 48%",
    "groups": [
      {
        "title": "AI solutions & agents",
        "items": [
          "Custom AI solutions",
          "AI chatbots",
          "AI voice agents",
          "AI assistants & tool integrations"
        ]
      },
      {
        "title": "Conversation & workflow",
        "items": [
          "AI workflow automation",
          "Business process automation",
          "WhatsApp automation",
          "WhatsApp bots"
        ]
      },
      {
        "title": "Commerce & operations",
        "items": [
          "Inventory automation",
          "E-commerce automation",
          "Order & customer-support workflows",
          "Data synchronization & integrations"
        ]
      }
    ],
    "items": [
      "Custom AI solutions",
      "AI chatbots",
      "AI voice agents",
      "AI assistants & tool integrations",
      "AI workflow automation",
      "Business process automation",
      "WhatsApp automation",
      "WhatsApp bots",
      "Inventory automation",
      "E-commerce automation",
      "Order & customer-support workflows",
      "Data synchronization & integrations"
    ]
  }
].map((service,index)=>({...service,alt:artworkAlt[serviceArt[index]],position:'50% 50%'}));
export const articles = [
  {
    title: "Your brand is more than your logo.",
    tag: "Brand thinking · 3 min read",
    body: [
      "A logo helps people recognise you. A brand gives them a reason to care. The strongest identities connect what a business believes, how it behaves, and how it shows up.",
      "Start with the questions your customers are already asking. What do you help them do? What do you do differently? Why should they trust you? A clear answer gives every design decision a purpose.",
      "Build a system rather than a single mark. Typography, colour, imagery, tone, packaging, and digital interactions should feel related without being repetitive. Consistency makes recognition easier; flexibility keeps it useful.",
      "Before redesigning anything, collect the moments where people meet your brand. An invoice matters. A checkout matters. A social post matters. Make those moments tell the same story.",
    ],
  },
  {
    title: "Motion should move the experience forward.",
    tag: "Digital experiences · 2 min read",
    body: [
      "Animation works best when it helps people understand what changed, where to look, or what to do next. That is a better starting point than asking where to add another effect.",
      "Use timing to communicate hierarchy. A primary action can respond immediately while a larger transition takes a little longer to settle. Keep the page usable before any animation begins.",
      "Respect the person on the other side of the screen. Offer reduced motion, preserve natural scrolling, and make the same information accessible on a phone and a keyboard.",
      "A memorable interaction does not need to be loud. Sometimes a precise transition is enough to make a digital product feel considered.",
    ],
  },
  {
    title: "Great websites begin before the first pixel.",
    tag: "Behind the process · 3 min read",
    body: [
      "A successful website starts with a clear job. Visitors may need to understand your services, compare products, find a useful answer, or begin a conversation. Define that job before choosing a layout.",
      "Write the essential content early. Real headlines and real information reveal the structure a page needs. Placeholder copy hides problems until the design is much harder to change.",
      "Prototype the important journeys before polishing every screen. Test whether someone can find what they need and understand the next step. Small improvements here can matter more than another decorative section.",
      "The launch is a beginning. Keep the content current, listen to visitors, and make changes based on the problems you observe.",
    ],
  },
];
