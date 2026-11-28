export interface DishVariant {
  id: string;
  name: string;
  pricePaise: number;
}

export interface DishAddon {
  id: string;
  name: string;
  pricePaise: number;
}

export interface MenuItemView {
  id: string;
  name: string;
  description: string | null;
  pricePaise: number;
  imageUrl?: string;
  isVeg: boolean;
  isAvailable: boolean;
  variantsJson?: DishVariant[] | null;
  addonsJson?: DishAddon[] | null;
}

export interface MenuCategoryView {
  id: string;
  name: string;
  items: MenuItemView[];
}

export interface RestaurantSummary {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string;
  offerLabel?: string;
  isOpen?: boolean;
  opensAt?: string;
  closesAt?: string;
  area: string;
  cuisineTags: string[];
  address: string;
  isPureVeg: boolean;
  ratingAvg: number;
  ratingCount: number;
  packagingFeePaise: number;
  distanceKm: number;
  etaMins: number;
}

export interface RestaurantDetail extends RestaurantSummary {
  categories: MenuCategoryView[];
}

export const DEMO_RESTAURANTS: RestaurantDetail[] = [
  {
    id: 'glasshouse-bistro',
    name: 'Glasshouse Bistro',
    description: 'Artisanal risotto bowls, wood-fired mains & craft beverages.',
    imageUrl: '/images/risotto.jpg',
    offerLabel: '50% OFF UPTO ₹100',
    area: 'Church Street',
    cuisineTags: ['Italian', 'Bowls', 'Continental'],
    address: '12 Church Street, Bengaluru',
    isPureVeg: false,
    ratingAvg: 4.8,
    ratingCount: 420,
    packagingFeePaise: 1500,
    distanceKm: 2.1,
    etaMins: 26,
    categories: [
      {
        id: 'cat-bowls',
        name: 'Signature Bowls',
        items: [
          {
            id: 'item-risotto',
            name: 'Truffle Mushroom Risotto Bowl',
            description: 'Creamy arborio rice with wild mushrooms and parmesan crisp.',
            pricePaise: 34900,
            imageUrl: '/images/risotto.jpg',
            isVeg: true,
            isAvailable: true,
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
            id: 'item-periperi',
            name: 'Smoked Peri-Peri Chicken Bowl',
            description: 'Chargrilled chicken over herb rice with garlic aioli.',
            pricePaise: 38900,
            imageUrl: '/images/chicken-bowl.jpg',
            isVeg: false,
            isAvailable: true,
            variantsJson: [
              { id: 'regular', name: 'Regular', pricePaise: 0 },
              { id: 'large', name: 'Large', pricePaise: 11000 },
            ],
            addonsJson: [
              { id: 'extra-aioli', name: 'Extra Garlic Aioli', pricePaise: 3000 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'greenleaf-kitchen',
    name: 'GreenLeaf Pure Veg',
    description: 'Farm-fresh South Indian tiffins, dosas & filter coffee.',
    imageUrl: '/images/dosa.jpg',
    offerLabel: 'ITEMS AT ₹189',
    area: 'Indiranagar',
    cuisineTags: ['South Indian', 'Pure Veg', 'Beverages'],
    address: '80 Feet Rd, Indiranagar',
    isPureVeg: true,
    ratingAvg: 4.7,
    ratingCount: 890,
    packagingFeePaise: 1000,
    distanceKm: 1.4,
    etaMins: 19,
    categories: [
      {
        id: 'cat-dosas',
        name: 'Crisp Dosas',
        items: [
          {
            id: 'item-ghee-roast',
            name: 'Ghee Podi Masala Dosa',
            description: 'Golden crisp dosa roasted in pure ghee with spiced podi.',
            pricePaise: 18900,
            imageUrl: '/images/dosa.jpg',
            isVeg: true,
            isAvailable: true,
            variantsJson: [{ id: 'standard', name: 'Standard', pricePaise: 0 }],
            addonsJson: [{ id: 'extra-ghee', name: 'Extra Ghee', pricePaise: 3500 }],
          },
        ],
      },
    ],
  },
  {
    id: 'napoli-oven',
    name: 'Napoli Wood-Fired',
    description: 'Sourdough Neapolitan pizzas baked at 450°C.',
    imageUrl: '/images/pizza.jpg',
    offerLabel: '₹125 OFF ABOVE ₹299',
    area: 'Koramangala',
    cuisineTags: ['Pizzas', 'Italian', 'Fast Food'],
    address: '5th Block, Koramangala',
    isPureVeg: false,
    ratingAvg: 4.6,
    ratingCount: 610,
    packagingFeePaise: 1500,
    distanceKm: 3.0,
    etaMins: 24,
    categories: [
      {
        id: 'cat-pizzas',
        name: 'Wood-Fired Pizzas',
        items: [
          {
            id: 'item-margherita',
            name: 'Classic Margherita Pizza',
            description: 'San Marzano tomatoes, fior di latte mozzarella & basil.',
            pricePaise: 29900,
            imageUrl: '/images/pizza.jpg',
            isVeg: true,
            isAvailable: true,
            variantsJson: [
              { id: 'medium', name: '10" Medium', pricePaise: 0 },
              { id: 'large', name: '12" Large', pricePaise: 12000 },
            ],
            addonsJson: [
              { id: 'burrata', name: 'Fresh Burrata', pricePaise: 9000 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'flame-grill-co',
    name: 'Flame & Grill Co.',
    description: 'High-protein chargrilled bowls, wraps & peri-peri mains.',
    imageUrl: '/images/chicken-bowl.jpg',
    offerLabel: '40% OFF UPTO ₹80',
    area: 'MG Road',
    cuisineTags: ['Bowls', 'Grill', 'Healthy'],
    address: 'Brigade Road, Bengaluru',
    isPureVeg: false,
    ratingAvg: 4.5,
    ratingCount: 340,
    packagingFeePaise: 1500,
    distanceKm: 2.8,
    etaMins: 28,
    categories: [
      {
        id: 'cat-grill',
        name: 'Protein Bowls',
        items: [
          {
            id: 'item-flame-chicken',
            name: 'Charred Peri-Peri Chicken Bowl',
            description: 'Flame-grilled chicken breast, charred veggies & herb rice.',
            pricePaise: 36900,
            imageUrl: '/images/chicken-bowl.jpg',
            isVeg: false,
            isAvailable: true,
            variantsJson: [{ id: 'regular', name: 'Regular', pricePaise: 0 }],
            addonsJson: [],
          },
        ],
      },
    ],
  },
];
