import { SampleReceipt } from './types';

export const SAMPLE_RECEIPTS: SampleReceipt[] = [
  {
    id: 'taco-cantina',
    name: 'Taco Cantina Dinner',
    category: 'Restaurant',
    merchantName: 'El Sol Taco Cantina',
    date: '2026-07-20 19:45',
    currency: '$',
    items: [
      { name: 'Loaded Guacamole & Chips', price: 12.50, quantity: 1 },
      { name: 'Sizzling Carne Asada Fajitas', price: 24.00, quantity: 1 },
      { name: 'Baja Fish Tacos (3pcs)', price: 18.50, quantity: 1 },
      { name: 'House Special Margaritas', price: 28.00, quantity: 2 },
      { name: 'Cheesy Loaded Nachos', price: 15.00, quantity: 1 },
      { name: 'Churros with Chocolate Sauce', price: 9.00, quantity: 1 },
      { name: 'Sparkling Agua Fresca', price: 6.00, quantity: 1 },
    ],
    tax: 9.30,
    tip: 18.00,
  },
  {
    id: 'petite-bistro',
    name: 'La Petite Bistro Brunch',
    category: 'Café & Brunch',
    merchantName: 'La Petite Bistro',
    date: '2026-07-21 11:15',
    currency: '$',
    items: [
      { name: 'Avocado Toast w/ Poached Eggs', price: 16.00, quantity: 1 },
      { name: 'Truffle Mushroom Omelette', price: 19.50, quantity: 1 },
      { name: 'Smoked Salmon Benedict', price: 22.00, quantity: 1 },
      { name: 'Iced Oat Milk Latte', price: 13.50, quantity: 2 },
      { name: 'Fresh Mimosa Pitcher', price: 34.00, quantity: 1 },
      { name: 'French French Toast', price: 15.00, quantity: 1 },
    ],
    tax: 10.80,
    tip: 22.00,
  },
  {
    id: 'grocery-run',
    name: 'Group Grocery Trip',
    category: 'Groceries',
    merchantName: 'Fresh Market Grocers',
    date: '2026-07-19 16:30',
    currency: '$',
    items: [
      { name: 'Organic Bananas & Berries', price: 8.40, quantity: 1 },
      { name: 'Artisanal Sourdough Bread', price: 6.50, quantity: 1 },
      { name: 'Ribeye Steak Family Pack', price: 38.90, quantity: 1 },
      { name: 'Oat Milk & Almond Milk', price: 9.80, quantity: 2 },
      { name: 'Craft IPA 6-Pack', price: 14.50, quantity: 1 },
      { name: 'Gourmet Cheese Selection', price: 17.20, quantity: 1 },
      { name: 'Sparkling Mineral Water', price: 7.50, quantity: 1 },
    ],
    tax: 8.20,
    tip: 0.00,
  },
];

export const PERSON_COLORS = [
  '#10B981', // Emerald
  '#6366F1', // Indigo
  '#F59E0B', // Amber
  '#EC4899', // Rose
  '#8B5CF6', // Violet
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#14B8A6', // Teal
  '#3B82F6', // Blue
  '#D97706', // Gold
];

export const INITIAL_PEOPLE = ['Dhruv', 'Sarah', 'Sue', 'Alex'];
