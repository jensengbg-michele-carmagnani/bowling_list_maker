import { chooseWhatsappLink, isMobileDevice } from "../../../shared/whatsapp";

/** Must run directly inside the tap: after an await, browsers no longer hand the link to the app. */
export function openWhatsapp(text: string) {
  const isMobile = isMobileDevice(navigator.userAgent, navigator.maxTouchPoints);
  const link = document.createElement("a");
  link.href = chooseWhatsappLink(text, isMobile);
  if (isMobile) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.click();
}
