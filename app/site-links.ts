import { brand } from "./brand";

export const PRIVACY_PATH = "/privacy";
export const TERMS_PATH = "/terms";
export const STATUS_URL = `https://status.${brand.domain}`;
export const REPORT_ADDRESS_URL = `mailto:report@${brand.domain}?subject=${encodeURIComponent("Report an address")}`;
