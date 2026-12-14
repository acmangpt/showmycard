//#region node_modules/.nitro/vite/services/ssr/assets/image-A4tG4bhC.js
var MAX_EDGE = 1600;
var MAX_BYTES = 28e4;
async function compressCardPhoto(file) {
	if (typeof createImageBitmap !== "function") throw new Error("This browser cannot prepare photos.");
	let bitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		throw new Error("Could not read that photo. Use a JPEG or PNG, or take a new shot.");
	}
	try {
		if (bitmap.width < 1 || bitmap.height < 1) throw new Error("That photo has no pixels.");
		const edge = Math.max(bitmap.width, bitmap.height);
		if (file.type === "image/jpeg" && file.size <= MAX_BYTES && edge <= MAX_EDGE) return file;
		const scale = Math.min(1, MAX_EDGE / edge);
		const width = Math.max(1, Math.round(bitmap.width * scale));
		const height = Math.max(1, Math.round(bitmap.height * scale));
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Could not compress that photo.");
		context.imageSmoothingEnabled = true;
		context.imageSmoothingQuality = "high";
		context.drawImage(bitmap, 0, 0, width, height);
		const blob = await new Promise((resolve) => {
			canvas.toBlob((result) => resolve(result), "image/jpeg", .72);
		});
		if (!blob) throw new Error("Could not compress that photo.");
		return blob;
	} finally {
		bitmap.close();
	}
}
/** A smaller JPEG data URL for card reading. Uses the original file, not the preview blob. */
async function photoDataUrl(file) {
	if (typeof createImageBitmap !== "function") throw new Error("This browser cannot prepare photos.");
	const bitmap = await createImageBitmap(file);
	try {
		const edge = Math.max(bitmap.width, bitmap.height);
		const scale = Math.min(1, 1024 / Math.max(1, edge));
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(bitmap.width * scale));
		canvas.height = Math.max(1, Math.round(bitmap.height * scale));
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Could not read that photo.");
		context.imageSmoothingEnabled = true;
		context.imageSmoothingQuality = "high";
		context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		let quality = .7;
		let url = canvas.toDataURL("image/jpeg", quality);
		while (url.length > 48e4 && quality > .45) {
			quality = Math.round((quality - .15) * 100) / 100;
			url = canvas.toDataURL("image/jpeg", quality);
		}
		return url;
	} finally {
		bitmap.close();
	}
}
//#endregion
export { photoDataUrl as n, compressCardPhoto as t };
