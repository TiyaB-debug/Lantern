// Browser only. Crops a photo to a centered square and shrinks it so it stays sharp when small.

export async function resizeAvatar(file: File, size = 512): Promise<Blob> {
    // createImageBitmap applies the photo's rotation, so phone pictures aren't sideways.
    const bitmap = await createImageBitmap(file);
  
    try {
      const side = Math.min(bitmap.width, bitmap.height);
      const sx = (bitmap.width - side) / 2;
      const sy = (bitmap.height - side) / 2;
  
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
  
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not available.");
  
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  
      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("Could not process the photo."))),
          "image/jpeg",
          0.88,
        );
      });
    } finally {
      bitmap.close();
    }
  }