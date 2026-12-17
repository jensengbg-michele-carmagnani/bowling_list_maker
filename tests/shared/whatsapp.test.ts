import test from "node:test";
import assert from "node:assert/strict";
import { buildWhatsappLinks, buildWhatsappText, chooseWhatsappLink, isMobileDevice } from "../../shared/whatsapp";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36";

test("buildWhatsappText compone l'ordine con quantità e note", () => {
  const text = buildWhatsappText(" Lekkerland ", [
    { name: "Caffè", quantity: 2, unit: "kg", notes: " tostato " },
    { name: "Acqua & limone", quantity: 1.5, unit: "litri" }
  ]);
  assert.equal(text, "Ordine Bowling Verona\nPer: Lekkerland\n\n• Caffè: 2 kg (tostato)\n• Acqua & limone: 1.5 litri");
});

test("i link conservano accenti, simboli e a capo", () => {
  const text = "Caffè & più\nriga 2 #3";
  const links = buildWhatsappLinks(text);
  for (const link of Object.values(links)) {
    assert.equal(decodeURIComponent(link.split("text=")[1]), text);
    assert.equal(link.split("&").length, 1);
  }
});

test("il telefono usa wa.me e il computer apre l'app installata", () => {
  assert.equal(isMobileDevice(iphone), true);
  assert.equal(isMobileDevice(android), true);
  assert.equal(isMobileDevice(mac, 0), false);
  assert.equal(isMobileDevice(mac, 5), true);
  assert.match(chooseWhatsappLink("ciao", true), /^https:\/\/wa\.me\/\?text=/);
  assert.match(chooseWhatsappLink("ciao", false), /^whatsapp:\/\/send\?text=/);
});
