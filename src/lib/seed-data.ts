import { CustomPhrase, Flight, ListItem, Place, Stay, Trip, TripList } from "./types";

export const COVER_PHOTO_PRESETS = [
  {
    label: "Lisbon Tram & Alfama, Portugal",
    url: "https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Porto Ribeira & Bridge, Portugal",
    url: "https://images.unsplash.com/photo-1555881400-69a2384edcd4?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Sintra Palaces, Portugal",
    url: "https://images.unsplash.com/photo-1585208798174-6cedd86e019a?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Algarve Cliffs, Portugal",
    url: "https://images.unsplash.com/photo-1565099824688-e93eb20fe622?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Douro Valley, Portugal",
    url: "https://images.unsplash.com/photo-1579606032821-4e6161c81bd3?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Azores Lagoons, Portugal",
    url: "https://images.unsplash.com/photo-1590523741831-ab7e8b8f9c7f?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Kyoto Bamboo & Shrine",
    url: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Amalfi Cliffside",
    url: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Banff Alpine Lake",
    url: "https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Marrakech Courtyard",
    url: "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1400&q=80",
  },
  {
    label: "Reykjavik Coastline",
    url: "https://images.unsplash.com/photo-1504829857797-ddff29c27927?auto=format&fit=crop&w=1400&q=80",
  },
];

export const DEMO_USER_ID = "demo-traveler";

export function createSeedData(): {
  trips: Trip[];
  flights: Flight[];
  stays: Stay[];
  places: Place[];
  lists: TripList[];
  listItems: ListItem[];
  customPhrases: CustomPhrase[];
} {
  const trips: Trip[] = [];
  const flights: Flight[] = [];
  const stays: Stay[] = [];
  const places: Place[] = [];

  const lists: TripList[] = [
    {
      id: "tpl-carry-on",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "Carry-On Essentials",
      is_template: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "tpl-intl-prep",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "International Travel Prep",
      is_template: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "tpl-city-walk",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "City Break & Walking Trip",
      is_template: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "tpl-beach-coast",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "Beach & Coastal Getaway",
      is_template: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "tpl-tech-photo",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "Tech & Photography Kit",
      is_template: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "tpl-toiletries",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "Toiletries & First Aid",
      is_template: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "tpl-home-prep",
      trip_id: null,
      user_id: DEMO_USER_ID,
      title: "Before Leaving Home",
      is_template: true,
      created_at: new Date().toISOString(),
    },
  ];

  const listItems: ListItem[] = [
    { id: "li-14", list_id: "tpl-carry-on", label: "Passport & ID", checked: false, sort_order: 1 },
    { id: "li-15", list_id: "tpl-carry-on", label: "Universal power adapter", checked: false, sort_order: 2 },
    { id: "li-16", list_id: "tpl-carry-on", label: "10,000mAh power bank", checked: false, sort_order: 3 },
    { id: "li-17", list_id: "tpl-carry-on", label: "Noise-cancelling earbuds", checked: false, sort_order: 4 },
    { id: "li-18", list_id: "tpl-carry-on", label: "Refillable water bottle", checked: false, sort_order: 5 },
    { id: "li-19", list_id: "tpl-carry-on", label: "Personal medications", checked: false, sort_order: 6 },
    { id: "li-20", list_id: "tpl-carry-on", label: "Neck pillow & eye mask", checked: false, sort_order: 7 },
    { id: "li-21", list_id: "tpl-intl-prep", label: "Verify passport validity (6+ months)", checked: false, sort_order: 1 },
    { id: "li-22", list_id: "tpl-intl-prep", label: "Purchase eSIM or international roaming plan", checked: false, sort_order: 2 },
    { id: "li-23", list_id: "tpl-intl-prep", label: "Download offline Google Maps region", checked: false, sort_order: 3 },
    { id: "li-24", list_id: "tpl-intl-prep", label: "Notify credit cards & check FX fees", checked: false, sort_order: 4 },
    { id: "li-25", list_id: "tpl-intl-prep", label: "Save travel insurance policy & emergency #", checked: false, sort_order: 5 },
    { id: "li-26", list_id: "tpl-intl-prep", label: "Withdraw small local currency cash", checked: false, sort_order: 6 },
    { id: "li-27", list_id: "tpl-city-walk", label: "Broken-in cushioned walking shoes", checked: false, sort_order: 1 },
    { id: "li-28", list_id: "tpl-city-walk", label: "Crossbody day bag with zip closure", checked: false, sort_order: 2 },
    { id: "li-29", list_id: "tpl-city-walk", label: "Packable rain shell", checked: false, sort_order: 3 },
    { id: "li-30", list_id: "tpl-city-walk", label: "Light layers for evening breeze", checked: false, sort_order: 4 },
    { id: "li-31", list_id: "tpl-city-walk", label: "Smart-casual dinner outfit", checked: false, sort_order: 5 },
    { id: "li-32", list_id: "tpl-city-walk", label: "Blister plasters / moleskin", checked: false, sort_order: 6 },
    { id: "li-33", list_id: "tpl-beach-coast", label: "Swimwear (2 sets)", checked: false, sort_order: 1 },
    { id: "li-34", list_id: "tpl-beach-coast", label: "Quick-dry microfiber beach towel", checked: false, sort_order: 2 },
    { id: "li-35", list_id: "tpl-beach-coast", label: "Reef-safe SPF 50 sunscreen", checked: false, sort_order: 3 },
    { id: "li-36", list_id: "tpl-beach-coast", label: "Polarized sunglasses & sun hat", checked: false, sort_order: 4 },
    { id: "li-37", list_id: "tpl-beach-coast", label: "Waterproof phone pouch", checked: false, sort_order: 5 },
    { id: "li-38", list_id: "tpl-beach-coast", label: "Sandals / water shoes", checked: false, sort_order: 6 },
    { id: "li-39", list_id: "tpl-tech-photo", label: "Camera body & main lens", checked: false, sort_order: 1 },
    { id: "li-40", list_id: "tpl-tech-photo", label: "Extra camera batteries & charger", checked: false, sort_order: 2 },
    { id: "li-41", list_id: "tpl-tech-photo", label: "Formatted SD cards", checked: false, sort_order: 3 },
    { id: "li-42", list_id: "tpl-tech-photo", label: "USB-C fast charger & multi-port cable", checked: false, sort_order: 4 },
    { id: "li-43", list_id: "tpl-tech-photo", label: "AirTag / luggage tracker", checked: false, sort_order: 5 },
    { id: "li-44", list_id: "tpl-toiletries", label: "Toothbrush, toothpaste & floss", checked: false, sort_order: 1 },
    { id: "li-45", list_id: "tpl-toiletries", label: "Travel-size shampoo & cleanser", checked: false, sort_order: 2 },
    { id: "li-46", list_id: "tpl-toiletries", label: "Deodorant & lip balm with SPF", checked: false, sort_order: 3 },
    { id: "li-47", list_id: "tpl-toiletries", label: "Pain reliever & antihistamines", checked: false, sort_order: 4 },
    { id: "li-48", list_id: "tpl-toiletries", label: "Adhesive bandages & antiseptic wipes", checked: false, sort_order: 5 },
    { id: "li-49", list_id: "tpl-toiletries", label: "Hand sanitizer & tissues", checked: false, sort_order: 6 },
    { id: "li-50", list_id: "tpl-home-prep", label: "Take out trash & clear perishables from fridge", checked: false, sort_order: 1 },
    { id: "li-51", list_id: "tpl-home-prep", label: "Set thermostat to away mode", checked: false, sort_order: 2 },
    { id: "li-52", list_id: "tpl-home-prep", label: "Unplug non-essential appliances", checked: false, sort_order: 3 },
    { id: "li-53", list_id: "tpl-home-prep", label: "Water houseplants & lock windows", checked: false, sort_order: 4 },
    { id: "li-54", list_id: "tpl-home-prep", label: "Pause mail / share itinerary with family", checked: false, sort_order: 5 },
  ];

  const customPhrases: CustomPhrase[] = [];

  return { trips, flights, stays, places, lists, listItems, customPhrases };
}
