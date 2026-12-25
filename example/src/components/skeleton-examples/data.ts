/* eslint-disable lingui/no-unlocalized-strings -- Mock API responses: names,
   messages and prices that a server would return. */
const CDN = 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com';

export const IMAGES = {
  robot: `${CDN}/docs/robot1.jpeg`,
  neo: `${CDN}/docs/neo2.jpeg`,
  oranges: `${CDN}/docs/oranges.jpeg`,
  avocado: `${CDN}/docs/avocado.jpeg`,
  cover: `${CDN}/docs/demo1.jpg`,
  car: `${CDN}/backgrounds/cards/car1.jpg`,
};

const avatar = (id: number) =>
  `https://img.heroui.chat/image/avatar?w=400&h=400&u=${id}`;

export const POST = {
  author: { name: 'Sarah Mitchell', handle: '@mitchell', avatar: avatar(4) },
  text: 'Spent the morning with the new assistant prototype. It finally understands what I mean, not only what I say.',
  image: IMAGES.robot,
  likes: '1.2k',
  comments: '84',
};

export const THREADS = [
  {
    id: '1',
    name: 'Leo Barnes',
    message: 'See you at six then!',
    time: '09:41',
    unread: 2,
    avatar: avatar(3),
  },
  {
    id: '2',
    name: 'Design team',
    message: 'Maya: the new icons are in the shared folder',
    time: '08:12',
    unread: 0,
    avatar: avatar(5),
  },
  {
    id: '3',
    name: 'Olivia Reed',
    message: 'Can you send me the invoice again?',
    time: 'Mon',
    unread: 0,
    avatar: avatar(20),
  },
];

export const PROFILE = {
  name: 'Olivia Reed',
  bio: 'Product designer. Coffee, trains and long walks.',
  avatar: avatar(20),
  cover: IMAGES.cover,
  stats: { posts: '128', followers: '24.5k', following: '312' },
};

export const PRODUCTS = [
  {
    id: '1',
    name: 'Blood oranges, 1 kg',
    price: '$4.90',
    image: IMAGES.oranges,
    badge: '-20%',
  },
  {
    id: '2',
    name: 'Ripe avocados, pack of 4',
    price: '$6.50',
    image: IMAGES.avocado,
    badge: undefined,
  },
];

export const WALLET = {
  balance: '$12,480.50',
  change: '+2.4%',
  week: [40, 65, 50, 85, 60, 100, 75],
  transactions: [
    { id: '1', title: 'Green Market', date: 'Today', amount: '-$38.20' },
    { id: '2', title: 'Salary', date: 'Yesterday', amount: '+$4,200.00' },
  ],
};

export const ARTICLE = {
  tag: 'Travel',
  title: 'Three days on the slow train north',
  author: 'Hana Ito',
  body: 'The line follows the coast for an hour before it turns inland. By the second tunnel the phones are gone, and people start talking to each other. That is the point of taking it.',
};

export const ACCOUNT = {
  email: 'olivia@example.com',
  plan: 'Pro, yearly',
  storage: '48 of 100 GB',
};

export const MESSAGES = [
  { id: '1', isMine: false, text: 'Hey! Did the package arrive?' },
  { id: '2', isMine: true, text: 'Yes, this morning. Thank you!' },
  { id: '3', isMine: false, text: 'Great. Tell me if anything is missing.' },
];

export const TRACK = {
  title: 'Night Drive',
  artist: 'Coastal Lights',
  duration: '3:42',
  cover: IMAGES.neo,
};

export const DELIVERY = { price: '$24.00', eta: '25 min' };
