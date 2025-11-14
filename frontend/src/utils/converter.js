/**
 * Converts any image file (like a JPG) into a lossless PNG blob.
 * This is the client-side fix to our "ghost server" bug.
 */
export const convertToPng = (file) => {
  return new Promise((resolve, reject) => {
    // 1. Create a new Image object in the browser
    const img = new Image();

    // 2. Set up the 'onload' event. This runs *after*
    //    the file has been read into the Image object.
    img.onload = () => {
      // Create a temporary, in-memory canvas
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Get the canvas's 2D drawing context
      const ctx = canvas.getContext('2d');
      
      // 3. Draw the loaded image (JPG, WEBP, etc.) onto the canvas
      ctx.drawImage(img, 0, 0);

      // 4. Get a lossless PNG blob from the canvas
      // This is the core of the conversion.
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas toBlob conversion failed.'));
            return;
          }
          // 5. Return the new PNG blob
          resolve(blob);
        },
        'image/png', // The most important part: force PNG format
        1.0          // Quality 1.0 (lossless)
      );
    };

    // On error, reject the promise
    img.onerror = (err) => {
      reject(new Error(`Image loading error: ${err}`));
    };

    // 6. Read the user's uploaded file.
    //    This triggers the 'onload' event we set up earlier.
    img.src = URL.createObjectURL(file);
  });
};