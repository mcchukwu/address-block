import { brand } from "./brand";

export const PRIVACY_PATH = "/privacy";
export const TERMS_PATH = "/terms";
export const STATUS_PATH = "/status";
export const REPOSITORY_URL = "https://github.com/mcchukwu/address-block";
export const SPEC_URL = `${REPOSITORY_URL}/tree/main/spec`;
export const CONTACT_URL = `${REPOSITORY_URL}/issues`;
export const STATUS_URL = `https://status.${brand.domain}`;
export const REPORT_ADDRESS_URL = `mailto:report@${brand.domain}?subject=${encodeURIComponent("Report an address")}`;
