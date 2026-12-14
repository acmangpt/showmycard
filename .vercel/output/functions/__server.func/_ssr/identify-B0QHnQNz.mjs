import { o as emptySeenCard, w as parseSeenCard } from "./comps-DUcxsJnt.mjs";
import { r as createServerFn } from "./ssr.mjs";
import { v as createSsrRpc } from "./router-CGGLnscc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/identify-B0QHnQNz.js
var MAX_IMAGE_CHARS = 7e5;
function readImage(image) {
	if (typeof image !== "string" || !image.startsWith("data:image/")) throw new Error("Use a JPEG or PNG photo.");
	if (image.length > MAX_IMAGE_CHARS) throw new Error("That photo is too large to read.");
	return image;
}
function readFacts(input) {
	if (!input || typeof input !== "object") return emptySeenCard();
	return parseSeenCard(input);
}
var readCardPhoto = createServerFn({ method: "POST" }).validator((input) => ({ image: readImage(input?.image) })).handler(createSsrRpc("418aecb267098765261083f616927bcaa0069e96a2e4970459902bcaac4eb294"));
var priceCardPhoto = createServerFn({ method: "POST" }).validator((input) => ({ card: readFacts(input?.card) })).handler(createSsrRpc("1071e5f3ae5c6deefb847a3fbf1fe413d9bb85fcc1e17e0ab955defa61a092bd"));
//#endregion
export { readCardPhoto as n, priceCardPhoto as t };
