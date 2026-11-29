import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';

const prisma = new PrismaClient();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function main() {
  console.log('🧹 Clearing old blurry catalog images from Cloudinary...');
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    try {
      const res = await cloudinary.api.delete_resources_by_prefix(
        'gadget-vault/catalog/'
      );
      const count = Object.keys(res.deleted || {}).length;
      console.log(`✅ Deleted ${count} old Cloudinary catalog image(s).`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('⚠️ Cloudinary purge skipped:', msg);
    }
  }

  console.log('🧹 Clearing stale MasterDevice cache & un-ordered products...');

  // Unlink any products attached to existing test orders so foreign keys stay intact
  await prisma.product.updateMany({
    data: { masterDeviceId: null },
  });

  // Delete stock movements & products that have no orders attached
  const unorderedProducts = await prisma.product.findMany({
    where: { orderItems: { none: {} } },
    select: { id: true },
  });
  const unorderedIds = unorderedProducts.map((p) => p.id);

  if (unorderedIds.length > 0) {
    await prisma.stockMovement.deleteMany({
      where: { productId: { in: unorderedIds } },
    });
    await prisma.product.deleteMany({
      where: { id: { in: unorderedIds } },
    });
  }

  const deletedMasters = await prisma.masterDevice.deleteMany({});
  console.log(
    `✅ Cleared ${deletedMasters.count} MasterDevice cache rows and ${unorderedIds.length} old product rows.`
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
