
import imageCompression from "browser-image-compression";

const DEFAULT_OPTIONS = {
  maxSizeMB: 0.5,
  maxInputSizeMB: 15,
  maxWidthOrHeight: 1600,
  initialQuality: 0.82,
  maxIteration: 10,
  useWebWorker: true,
};

const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png"];

const MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
};

export class ImageCompressionError extends Error {
  constructor(message, code = "COMPRESSION_FAILED", cause = null) {
    super(message);
    this.name = "ImageCompressionError";
    this.code = code;
    this.cause = cause;
  }
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 KB";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compress JPEG and PNG images while preserving their format.
 */
export async function compressImage(file, options = {}) {
  if (!file || !(file instanceof File)) {
    throw new ImageCompressionError(
      "Please select a valid image file.",
      "INVALID_FILE"
    );
  }

  const config = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const inputType = file.type?.toLowerCase();

  if (!SUPPORTED_IMAGE_TYPES.includes(inputType)) {
    throw new ImageCompressionError(
      "Unsupported image format. Please upload a JPEG or PNG image.",
      "UNSUPPORTED_FORMAT"
    );
  }

  if (file.size === 0) {
    throw new ImageCompressionError(
      "The selected image is empty or corrupted.",
      "EMPTY_FILE"
    );
  }

  if (file.size > config.maxInputSizeMB * 1024 * 1024) {
    throw new ImageCompressionError(
      `Image is too large. Maximum allowed size is ${config.maxInputSizeMB}MB.`,
      "FILE_TOO_LARGE"
    );
  }

  if (
    !Number.isFinite(config.maxSizeMB) ||
    config.maxSizeMB <= 0 ||
    !Number.isFinite(config.maxWidthOrHeight) ||
    config.maxWidthOrHeight <= 0
  ) {
    throw new ImageCompressionError(
      "Invalid image compression configuration.",
      "INVALID_CONFIGURATION"
    );
  }

  try {
    const originalSize = file.size;

    const compressedFile = await imageCompression(file, {
      maxSizeMB: config.maxSizeMB,
      maxWidthOrHeight: config.maxWidthOrHeight,
      initialQuality: config.initialQuality,
      maxIteration: config.maxIteration,
      useWebWorker: config.useWebWorker,

      // Preserve the original image format.
      fileType: inputType,

      preserveExif: false,
      onProgress: config.onProgress,
    });

    if (!compressedFile || compressedFile.size === 0) {
      throw new Error("Compression returned an empty file.");
    }

    if (compressedFile.type !== inputType) {
      throw new Error(
        `Unexpected output format: ${compressedFile.type}. Expected ${inputType}.`
      );
    }

    // Never replace the original with a larger file.
    const useCompressed = compressedFile.size < originalSize;

    const output = useCompressed ? compressedFile : file;

    const extension = MIME_EXTENSIONS[inputType];
    const baseName = file.name.replace(/\.[^/.]+$/, "");

    const optimizedFile = new File(
      [output],
      `${baseName}.${extension}`,
      {
        type: inputType,
        lastModified: Date.now(),
      }
    );

    const savedBytes = Math.max(
      0,
      originalSize - optimizedFile.size
    );

    const compressionRatio =
      originalSize > 0
        ? (savedBytes / originalSize) * 100
        : 0;

    return {
      file: optimizedFile,

      original: {
        name: file.name,
        size: originalSize,
        formattedSize: formatFileSize(originalSize),
        type: inputType,
      },

      optimized: {
        name: optimizedFile.name,
        size: optimizedFile.size,
        formattedSize: formatFileSize(optimizedFile.size),
        type: optimizedFile.type,
      },

      wasCompressed: useCompressed,

      savedBytes,

      savedPercentage: Number(compressionRatio.toFixed(1)),

      compressionRatio: Number(compressionRatio.toFixed(1)),
    };
  } catch (error) {
    console.error("Image compression failed:", {
      error,
      message: error?.message,
      fileName: file.name,
      fileType: inputType,
      fileSize: file.size,
    });

    if (error instanceof ImageCompressionError) {
      throw error;
    }

    throw new ImageCompressionError(
      error?.message ||
        "We couldn't optimize this image. Please try another image.",
      "COMPRESSION_FAILED",
      error
    );
  }
}
