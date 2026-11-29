import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function uploadDeviceImage(
  buffer: Buffer,
  seoSlug: string,
  index = 1
): Promise<string> {
  const cleanSlug = seoSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const publicId = `${cleanSlug || 'gadget-item'}-${index}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'gadget-vault/devices',
        public_id: publicId,
        overwrite: true,
        resource_type: 'image',
        format: 'png',
        transformation: [
          { width: 1400, crop: 'limit' },
          { effect: 'sharpen:60' },
          { quality: 'auto:best' },
        ],
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          return reject(error || new Error('Cloudinary upload failed'));
        }
        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });
}

export async function uploadImageFromUrl(
  remoteUrl: string,
  seoSlug: string
): Promise<string> {
  const cleanSlug = seoSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const result = await cloudinary.uploader.upload(remoteUrl, {
    folder: 'gadget-vault/catalog',
    public_id: cleanSlug || 'catalog-item',
    overwrite: true,
    resource_type: 'image',
    format: 'png',
    transformation: [
      { width: 1400, height: 1400, crop: 'limit' },
      { effect: 'sharpen:70' },
      { quality: 'auto:best' },
    ],
  });

  return result.secure_url;
}
