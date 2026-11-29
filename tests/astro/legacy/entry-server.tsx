import { renderToString } from "react-dom/server";
import App from "./App";
import HomePage from '../../../src/HomePage';
import InnerPages from '../../../src/InnerPages';
export { services } from "../../../src/content";
export { pages, resolvePage, origin } from "../../../src/routes";
export function render(path = "/") { return renderToString(<App path={path} content={path === '/' ? HomePage : InnerPages} />); }

export { specialties } from "../../../src/showcase-content";
export { offerings, offeringLink } from '../../../src/service-offerings';
export { plansFor, pricingCatalog } from '../../../src/pricing-data';
