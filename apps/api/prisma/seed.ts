import { PrismaClient, UserRole, KycStatus, DiscountType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@1234', 10);
  await prisma.user.upsert({
    where: { email: 'admin@glassbite.in' },
    update: { role: UserRole.ADMIN, passwordHash: adminPasswordHash },
    create: {
      email: 'admin@glassbite.in',
      name: 'GlassBite Admin',
      role: UserRole.ADMIN,
      passwordHash: adminPasswordHash,
      isPhoneVerified: true,
    },
  });
  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      name: 'Aarav Sharma',
      role: UserRole.CUSTOMER,
      phone: '+919999999901',
      isPhoneVerified: true,
    },
  });

  const shopkeeper = await prisma.user.upsert({
    where: { email: 'partner@example.com' },
    update: {},
    create: {
      email: 'partner@example.com',
      name: 'Meera Kitchen Partner',
      role: UserRole.SHOPKEEPER,
      phone: '+919999999902',
      isPhoneVerified: true,
    },
  });

  const riderUser = await prisma.user.upsert({
    where: { email: 'rider@example.com' },
    update: {},
    create: {
      email: 'rider@example.com',
      name: 'Vikram Rider',
      role: UserRole.RIDER,
      phone: '+919999999903',
      isPhoneVerified: true,
    },
  });

  await prisma.riderProfile.upsert({
    where: { userId: riderUser.id },
    update: {},
    create: {
      userId: riderUser.id,
      vehicleType: 'Scooter',
      vehicleNumber: 'KA-01-AB-1234',
      kycStatus: KycStatus.APPROVED,
      isOnline: true,
      currentLat: 12.9716,
      currentLng: 77.5946,
    },
  });

  await prisma.address.createMany({
    data: [
      {
        userId: customer.id,
        label: 'Home',
        fullAddress: '42 Indiranagar 100 Feet Rd, Bengaluru',
        lat: 12.9784,
        lng: 77.6408,
        isDefault: true,
      },
    ],
    skipDuplicates: true,
  });

  const existingRestaurant = await prisma.restaurant.findFirst({
    where: { ownerId: shopkeeper.id },
  });

  if (!existingRestaurant) {
    const restaurant = await prisma.restaurant.create({
      data: {
        ownerId: shopkeeper.id,
        name: 'Glasshouse Bistro',
        description: 'Modern artisanal bowls, wood-fired pizzas, and craft beverages.',
        cuisineTags: ['Italian', 'Bowls', 'Desserts'],
        address: '12 Church Street, Bengaluru',
        lat: 12.9756,
        lng: 77.6045,
        isOpen: true,
        avgPrepMins: 20,
        packagingFeePaise: 1500,
        kycStatus: KycStatus.APPROVED,
      },
    });

    const mains = await prisma.menuCategory.create({
      data: {
        restaurantId: restaurant.id,
        name: 'Signature Bowls',
        sortOrder: 1,
      },
    });

    await prisma.menuItem.createMany({
      data: [
        {
          restaurantId: restaurant.id,
          categoryId: mains.id,
          name: 'Truffle Mushroom Risotto Bowl',
          description: 'Creamy arborio rice with wild mushrooms and parmesan crisp.',
          pricePaise: 34900,
          isVeg: true,
          variantsJson: [
            { id: 'regular', name: 'Regular', pricePaise: 0 },
            { id: 'large', name: 'Large', pricePaise: 10000 },
          ],
          addonsJson: [
            { id: 'extra-truffle', name: 'Extra Truffle Oil', pricePaise: 6000 },
            { id: 'extra-cheese', name: 'Aged Parmesan', pricePaise: 4500 },
          ],
        },
        {
          restaurantId: restaurant.id,
          categoryId: mains.id,
          name: 'Smoked Peri-Peri Chicken Bowl',
          description: 'Chargrilled chicken over herb rice with garlic aioli.',
          pricePaise: 38900,
          isVeg: false,
          variantsJson: [
            { id: 'regular', name: 'Regular', pricePaise: 0 },
            { id: 'large', name: 'Large', pricePaise: 11000 },
          ],
          addonsJson: [
            { id: 'extra-aioli', name: 'Extra Garlic Aioli', pricePaise: 3000 },
          ],
        },
      ],
    });
  }

  await prisma.coupon.upsert({
    where: { code: 'WELCOME50' },
    update: {},
    create: {
      code: 'WELCOME50',
      discountType: DiscountType.FLAT,
      discountValue: 5000, // ₹50 off
      minOrderPaise: 19900,
      isActive: true,
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
