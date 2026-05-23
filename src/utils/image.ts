export async function imageToCanvas(file: File, rotation: number) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const normalizedRotation = ((rotation % 360) + 360) % 360;
  const sideways = normalizedRotation === 90 || normalizedRotation === 270;
  const canvas = document.createElement("canvas");
  canvas.width = sideways ? bitmap.height : bitmap.width;
  canvas.height = sideways ? bitmap.width : bitmap.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare image for OCR.");

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((normalizedRotation * Math.PI) / 180);
  context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  bitmap.close();

  return canvas;
}
