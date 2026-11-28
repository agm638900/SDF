import { INDIAN_CITIES } from "./indianCities";

export const LOGIN_BG_IMAGE =
  "https://images.unsplash.com/photo-1520092792133-42473bd8aeab?auto=format&fit=crop&w=1920&q=80";

export const EVENT_CATEGORIES = [
  {
    name: "Music & Concerts",
    tagline: "Live stadium tours, indie nights & DJ sets",
    image:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "Comedy Shows",
    tagline: "Stand-up specials, improv & open mics",
    image:
      "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "Theatre & Arts",
    tagline: "Stage dramas, classical dance & art expos",
    image:
      "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "Tech, Workshops & Education",
    tagline: "AI bootcamps, hackathons & skill summits",
    image:
      "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "College Fests & Cultural",
    tagline: "Inter-college carnivals, battle of bands & fests",
    image:
      "https://images.unsplash.com/photo-1509635214689-98ef31ec7e82?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "Outdoors, Travel & Meetups",
    tagline: "Sunrise rides, weekend treks & group trips",
    image:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80"
  }
];

const FEATURED_EVENTS = [
  {
    id: 1,
    title: "Arijit Singh Live in Concert",
    category: "Music & Concerts",
    city: "Bengaluru",
    venue: "NICE Grounds, Madavara",
    date: "2026-12-12",
    time: "19:00",
    price: 1999,
    offerText: "20% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 2,
    title: "Sunburn Arena Electronic Night",
    category: "Music & Concerts",
    city: "Mumbai",
    venue: "Mahalaxmi Racecourse",
    date: "2026-12-19",
    time: "18:30",
    price: 2499,
    offerText: "Early Bird 15% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 3,
    title: "Indie Rock & Folk Festival",
    category: "Music & Concerts",
    city: "Delhi",
    venue: "JLN Stadium",
    date: "2026-12-18",
    time: "18:00",
    price: 1299,
    offerText: "Buy 2 Get 10% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 4,
    title: "Shreya Ghoshal Melody Tour",
    category: "Music & Concerts",
    city: "Hyderabad",
    venue: "Gachibowli Indoor Stadium",
    date: "2026-12-21",
    time: "19:30",
    price: 1799,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 5,
    title: "Carnatic Fusion & Acoustic Evening",
    category: "Music & Concerts",
    city: "Chennai",
    venue: "Music Academy Auditorium",
    date: "2026-12-16",
    time: "18:00",
    price: 899,
    offerText: "Flat ₹150 OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 6,
    title: "Sufi Nights Under the Stars",
    category: "Music & Concerts",
    city: "Jaipur",
    venue: "Clarks Amer Lawn",
    date: "2026-12-24",
    time: "19:00",
    price: 1199,
    offerText: "10% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 7,
    title: "Zakir Khan Stand-Up Special",
    category: "Comedy Shows",
    city: "Mumbai",
    venue: "NCPA Tata Theatre",
    date: "2026-12-05",
    time: "20:00",
    price: 999,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 8,
    title: "Bassi Unfiltered Live",
    category: "Comedy Shows",
    city: "Chennai",
    venue: "Sir Mutha Venkatasubba Rao Hall",
    date: "2026-12-22",
    time: "19:30",
    price: 899,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 9,
    title: "Bengaluru Laugh Club Weekend",
    category: "Comedy Shows",
    city: "Bengaluru",
    venue: "MLR Convention Centre, Whitefield",
    date: "2026-12-07",
    time: "19:00",
    price: 699,
    offerText: "Flat ₹100 OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 10,
    title: "Abhishek Upmanyu Toxic Tour",
    category: "Comedy Shows",
    city: "Delhi",
    venue: "Siri Fort Auditorium",
    date: "2026-12-13",
    time: "19:30",
    price: 1099,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 11,
    title: "Pune Midnight Stand-Up Jam",
    category: "Comedy Shows",
    city: "Pune",
    venue: "Jawaharlal Nehru Memorial Hall",
    date: "2026-12-11",
    time: "20:30",
    price: 499,
    offerText: "20% OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 12,
    title: "Hyderabad Comedy Open Mic",
    category: "Comedy Shows",
    city: "Hyderabad",
    venue: "The Street Comedy Club, Madhapur",
    date: "2026-12-09",
    time: "19:00",
    price: 399,
    offerText: "",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 13,
    title: "Rangashankara Kannada Drama Fest",
    category: "Theatre & Arts",
    city: "Bengaluru",
    venue: "Ranga Shankara, JP Nagar",
    date: "2026-12-08",
    time: "19:30",
    price: 350,
    offerText: "Flat ₹100 OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 14,
    title: "Prithvi Theatre Classic Play",
    category: "Theatre & Arts",
    city: "Mumbai",
    venue: "Prithvi Theatre, Juhu",
    date: "2026-12-14",
    time: "18:30",
    price: 550,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 15,
    title: "Bengal Modern Art & Stage Showcase",
    category: "Theatre & Arts",
    city: "Kolkata",
    venue: "Academy of Fine Arts",
    date: "2026-12-17",
    time: "17:30",
    price: 400,
    offerText: "15% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 16,
    title: "Mysuru Heritage Theatre Evening",
    category: "Theatre & Arts",
    city: "Mysuru",
    venue: "Kalamandira Auditorium",
    date: "2026-12-20",
    time: "18:30",
    price: 300,
    offerText: "",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 17,
    title: "Kochi Biennale Contemporary Arts",
    category: "Theatre & Arts",
    city: "Kochi",
    venue: "Aspinwall House, Fort Kochi",
    date: "2026-12-26",
    time: "11:00",
    price: 450,
    offerText: "Student 20% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 18,
    title: "AI & Full-Stack Builders Bootcamp",
    category: "Tech, Workshops & Education",
    city: "Hyderabad",
    venue: "T-Hub, Raidurg",
    date: "2026-12-15",
    time: "10:00",
    price: 799,
    offerText: "Early Bird 15% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 19,
    title: "Bengaluru GenAI & Cloud DevFest",
    category: "Tech, Workshops & Education",
    city: "Bengaluru",
    venue: "BIEC, Tumkur Road",
    date: "2026-12-10",
    time: "09:30",
    price: 999,
    offerText: "25% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 20,
    title: "Robotics & IoT Hands-On Summit",
    category: "Tech, Workshops & Education",
    city: "Davanagere",
    venue: "BIET Auditorium",
    date: "2026-12-14",
    time: "10:00",
    price: 450,
    offerText: "Student 20% OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 21,
    title: "Cybersecurity & Ethical Hacking Lab",
    category: "Tech, Workshops & Education",
    city: "Pune",
    venue: "MCCIA Trade Tower",
    date: "2026-12-19",
    time: "10:30",
    price: 699,
    offerText: "",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 22,
    title: "Startup Pitch & UI/UX Design Workshop",
    category: "Tech, Workshops & Education",
    city: "Ahmedabad",
    venue: "iHub Gujarat Campus",
    date: "2026-12-23",
    time: "11:00",
    price: 599,
    offerText: "10% OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 23,
    title: "Utsav 2026 Inter-College Cultural Fest",
    category: "College Fests & Cultural",
    city: "Pune",
    venue: "COEP Main Ground",
    date: "2026-12-20",
    time: "16:00",
    price: 250,
    offerText: "Student Pass 25% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 24,
    title: "Bengaluru Campus Carnival & DJ Night",
    category: "College Fests & Cultural",
    city: "Bengaluru",
    venue: "Palace Grounds, Gate 4",
    date: "2026-12-18",
    time: "17:00",
    price: 399,
    offerText: "Group 15% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 25,
    title: "North Campus Youth Cultural Fest",
    category: "College Fests & Cultural",
    city: "Delhi",
    venue: "DU Sports Complex",
    date: "2026-12-22",
    time: "15:00",
    price: 299,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 26,
    title: "Davanagere Inter-Collegiate Dance & Fest",
    category: "College Fests & Cultural",
    city: "Davanagere",
    venue: "Bapuji Auditorium",
    date: "2026-12-21",
    time: "16:30",
    price: 200,
    offerText: "Flat ₹50 OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 27,
    title: "Nandi Hills Sunrise Ride & Meetup",
    category: "Outdoors, Travel & Meetups",
    city: "Bengaluru",
    venue: "Hebbal Flyover Assembly Point",
    date: "2026-12-06",
    time: "05:00",
    price: 499,
    offerText: "",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 28,
    title: "Kundapura & Coastal Trekking Meetup",
    category: "Outdoors, Travel & Meetups",
    city: "Mangaluru",
    venue: "Panambur Beach Point",
    date: "2026-12-27",
    time: "06:30",
    price: 1499,
    offerText: "Group 15% OFF",
    isPopular: false,
    isUpcoming: true
  },
  {
    id: 29,
    title: "Sahyadri Fort Night Trek & Camp",
    category: "Outdoors, Travel & Meetups",
    city: "Mumbai",
    venue: "Dadar TT Pickup Point",
    date: "2026-12-12",
    time: "22:00",
    price: 1299,
    offerText: "10% OFF",
    isPopular: true,
    isUpcoming: true
  },
  {
    id: 30,
    title: "Goa Beach Kayaking & Sunset Meetup",
    category: "Outdoors, Travel & Meetups",
    city: "Panaji",
    venue: "Miramar Beach Promenade",
    date: "2026-12-28",
    time: "16:00",
    price: 1199,
    offerText: "Early Bird 20% OFF",
    isPopular: true,
    isUpcoming: true
  }
];

const CITY_EVENT_TEMPLATES = [
  {
    title: (city) => `${city} Indie & Rock Live Concert`,
    category: "Music & Concerts",
    venue: (city) => `${city} Open Air Arena`,
    time: "19:00",
    basePrice: 1199,
    offerText: "15% OFF",
    isPopular: true
  },
  {
    title: (city) => `Bollywood & Sufi Unplugged — ${city}`,
    category: "Music & Concerts",
    venue: (city) => `${city} Central Amphitheatre`,
    time: "19:30",
    basePrice: 1499,
    offerText: "20% OFF",
    isPopular: true
  },
  {
    title: (city) => `${city} Electronic & DJ Sundowner`,
    category: "Music & Concerts",
    venue: (city) => `${city} Festival Grounds`,
    time: "18:00",
    basePrice: 1699,
    offerText: "",
    isPopular: true
  },
  {
    title: (city) => `Classical & Acoustic Symphony Night`,
    category: "Music & Concerts",
    venue: (city) => `${city} Music Auditorium`,
    time: "18:30",
    basePrice: 799,
    offerText: "Flat ₹100 OFF",
    isPopular: false
  },
  {
    title: (city) => `${city} Stand-Up Comedy Night`,
    category: "Comedy Shows",
    venue: (city) => `${city} Laugh Club`,
    time: "20:00",
    basePrice: 599,
    offerText: "Flat ₹100 OFF",
    isPopular: true
  },
  {
    title: (city) => `Best of Desi Stand-Up Tour: ${city}`,
    category: "Comedy Shows",
    venue: (city) => `${city} Town Hall Auditorium`,
    time: "19:30",
    basePrice: 799,
    offerText: "",
    isPopular: true
  },
  {
    title: (city) => `Weekend Improv & Crowd Work Special`,
    category: "Comedy Shows",
    venue: (city) => `${city} Studio Theatre`,
    time: "20:30",
    basePrice: 499,
    offerText: "15% OFF",
    isPopular: false
  },
  {
    title: (city) => `Late Night Open Mic & Roast Show`,
    category: "Comedy Shows",
    venue: (city) => `${city} Comedy Lounge`,
    time: "21:00",
    basePrice: 349,
    offerText: "",
    isPopular: false
  },
  {
    title: (city) => `${city} Stage Drama Festival`,
    category: "Theatre & Arts",
    venue: (city) => `${city} Kala Bhavan`,
    time: "18:30",
    basePrice: 350,
    offerText: "10% OFF",
    isPopular: true
  },
  {
    title: (city) => `Contemporary Art & Pottery Showcase`,
    category: "Theatre & Arts",
    venue: (city) => `${city} Cultural Art Gallery`,
    time: "11:00",
    basePrice: 450,
    offerText: "",
    isPopular: false
  },
  {
    title: (city) => `Classical Dance & Folk Storytelling`,
    category: "Theatre & Arts",
    venue: (city) => `${city} Heritage Auditorium`,
    time: "18:00",
    basePrice: 400,
    offerText: "Student 20% OFF",
    isPopular: true
  },
  {
    title: (city) => `Modern Playwrights Live Theatre`,
    category: "Theatre & Arts",
    venue: (city) => `${city} Repertory Hall`,
    time: "19:00",
    basePrice: 500,
    offerText: "",
    isPopular: false
  },
  {
    title: (city) => `GenAI & Full-Stack Builders Workshop`,
    category: "Tech, Workshops & Education",
    venue: (city) => `${city} Innovation Hub`,
    time: "10:00",
    basePrice: 799,
    offerText: "Early Bird 15% OFF",
    isPopular: true
  },
  {
    title: (city) => `Cloud, DevOps & Cybersecurity Bootcamp`,
    category: "Tech, Workshops & Education",
    venue: (city) => `${city} Tech Convention Centre`,
    time: "09:30",
    basePrice: 899,
    offerText: "20% OFF",
    isPopular: true
  },
  {
    title: (city) => `UI/UX Design & Startup Pitch Lab`,
    category: "Tech, Workshops & Education",
    venue: (city) => `${city} Co-Work Arena`,
    time: "11:00",
    basePrice: 549,
    offerText: "",
    isPopular: false
  },
  {
    title: (city) => `Robotics, IoT & Embedded Summit`,
    category: "Tech, Workshops & Education",
    venue: (city) => `${city} Science & Tech Hall`,
    time: "10:30",
    basePrice: 649,
    offerText: "Student 25% OFF",
    isPopular: false
  },
  {
    title: (city) => `${city} Inter-College Cultural Carnival`,
    category: "College Fests & Cultural",
    venue: (city) => `${city} University Main Ground`,
    time: "16:00",
    basePrice: 250,
    offerText: "Student Pass 25% OFF",
    isPopular: true
  },
  {
    title: (city) => `Battle of Bands & Campus DJ Fest`,
    category: "College Fests & Cultural",
    venue: (city) => `${city} College Sports Complex`,
    time: "17:30",
    basePrice: 399,
    offerText: "Group 15% OFF",
    isPopular: true
  },
  {
    title: (city) => `Youth Dance, Fashion & Talent Expo`,
    category: "College Fests & Cultural",
    venue: (city) => `${city} Youth Convention Hall`,
    time: "16:30",
    basePrice: 299,
    offerText: "",
    isPopular: false
  },
  {
    title: (city) => `Annual Tech-Cultural Extravaganza`,
    category: "College Fests & Cultural",
    venue: (city) => `${city} Campus Arena`,
    time: "15:00",
    basePrice: 349,
    offerText: "Flat ₹50 OFF",
    isPopular: false
  },
  {
    title: (city) => `${city} Sunrise Riders & Coffee Meetup`,
    category: "Outdoors, Travel & Meetups",
    venue: (city) => `${city} Highway Assembly Point`,
    time: "05:30",
    basePrice: 499,
    offerText: "",
    isPopular: true
  },
  {
    title: (city) => `Weekend Nature Trail & Trekking Group`,
    category: "Outdoors, Travel & Meetups",
    venue: (city) => `${city} Eco Park Main Gate`,
    time: "06:00",
    basePrice: 999,
    offerText: "Group 15% OFF",
    isPopular: true
  },
  {
    title: (city) => `${city} Photography Walk & Heritage Tour`,
    category: "Outdoors, Travel & Meetups",
    venue: (city) => `${city} Old Town Square`,
    time: "07:00",
    basePrice: 449,
    offerText: "10% OFF",
    isPopular: false
  },
  {
    title: (city) => `Stargazing, Bonfire & Camping Night`,
    category: "Outdoors, Travel & Meetups",
    venue: (city) => `${city} Outskirts Camp Base`,
    time: "17:00",
    basePrice: 1399,
    offerText: "Early Bird 20% OFF",
    isPopular: true
  }
];

const formatUpcomingDate = (offsetDays) => {
  const d = new Date(2026, 11, 2 + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const GENERATED_CITY_EVENTS = INDIAN_CITIES.flatMap((city, cityIdx) =>
  CITY_EVENT_TEMPLATES.map((tpl, tplIdx) => ({
    id: 1000 + cityIdx * 30 + tplIdx,
    title: tpl.title(city),
    category: tpl.category,
    city,
    venue: tpl.venue(city),
    date: formatUpcomingDate((cityIdx * 3 + tplIdx * 2) % 45),
    time: tpl.time,
    price: tpl.basePrice + (cityIdx % 4) * 50,
    offerText: tpl.offerText,
    isPopular: tpl.isPopular,
    isUpcoming: true
  }))
);

export const INITIAL_EVENTS = [...FEATURED_EVENTS, ...GENERATED_CITY_EVENTS];

export const FOOD_MENU = [
  { id: "f1", name: "Cheese Popcorn Tub", price: 180 },
  { id: "f2", name: "Samosa & Masala Chai Combo", price: 120 },
  { id: "f3", name: "Crispy Veg Burger & Fries", price: 240 },
  { id: "f4", name: "Cold Coffee (350ml)", price: 150 },
  { id: "f5", name: "Paneer Tikka Roll", price: 210 },
  { id: "f6", name: "Packaged Mineral Water (1L)", price: 40 }
];

export const CAB_OPTIONS = [
  {
    id: "cab1",
    type: "Auto Rickshaw",
    vehicleClass: "Economy",
    eta: "3 mins away",
    fare: 150,
    seats: "Up to 3"
  },
  {
    id: "cab2",
    type: "Hatchback (Swift / Tiago)",
    vehicleClass: "Mini Standard",
    eta: "4 mins away",
    fare: 240,
    seats: "Up to 4"
  },
  {
    id: "cab3",
    type: "Sedan (Dzire / Honda City)",
    vehicleClass: "Prime Sedan",
    eta: "5 mins away",
    fare: 320,
    seats: "Up to 4"
  },
  {
    id: "cab4",
    type: "SUV (Innova / Ertiga)",
    vehicleClass: "Executive XL",
    eta: "7 mins away",
    fare: 480,
    seats: "Up to 6"
  }
];