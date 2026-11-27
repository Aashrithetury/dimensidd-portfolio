/* =====================================================================
   SITE CONTENT
   ---------------------------------------------------------------------
   This is the ONLY file you need to edit to update the website.
   - Text: change the strings below.
   - Photos: put files in /assets/photos/... and reference them like
       "assets/photos/portraits/golden-hour/01.jpg"
   - A photo can be a plain string, or an object:
       { src: "full.jpg", thumb: "small.jpg", alt: "Description" }
   ===================================================================== */

/* ---- PLACEHOLDER HELPERS — delete these once real photos are added ---- */
const ph = (seed, w = 1200, h = 1500) => `https://picsum.photos/seed/${seed}/${w}/${h}`;
const phAlbum = (seed, count) =>
  Array.from({ length: count }, (_, i) => {
    const wide = i % 4 === 2; // mix in some landscape frames
    return {
      src: ph(`${seed}-${i}`, wide ? 1800 : 1200, wide ? 1200 : 1600),
      medium: ph(`${seed}-${i}`, wide ? 600 : 480, wide ? 400 : 640), // used by the 3D fly-through
      thumb: ph(`${seed}-${i}`, wide ? 180 : 120, wide ? 120 : 160),
    };
  });
/* ---------------------------------------------------------------------- */

window.SITE = {
  /* ---------- Identity ---------- */
  name: "Siddhartha Bondugula",
  role: "Photographer & Filmmaker",
  base: "Bengaluru / Hyderabad",
  focus: "Portraits / Weddings / Brands / Film",
  index: "Portfolio 2026",
  availability: "Now booking 2026–27",

  /* ---------- Contact ---------- */
  email: "hello@yourdomain.com",
  instagram: "https://instagram.com/yourhandle",
  whatsapp: "919999999999", // digits only, with country code. "" to hide.
  // Free form backend: create a form at https://formspree.io and paste its URL.
  // If left empty, the form opens the visitor's email app instead.
  formEndpoint: "",

  /* ---------- Local time shown in the footer ---------- */
  timezone: "Asia/Kolkata",
  tzLabel: "IST",

  /* ---------- Hero (first screen) ---------- */
  hero: {
    image: "assets/photos/hero.jpg", // desktop / landscape
    imageMobile: "", // optional separate crop for phones
    video: "", // optional: "assets/video/showreel.mp4" (muted loop, < 8 MB)
    focus: "30% 58%", // which part of the image stays in frame (x% y%)
    titleAlign: "right", // big name position on desktop: "center" | "left" | "right" (phones always center)
    alt: "Siddhartha Bondugula smiling up at the rain under a frangipani tree",
  },

  /* Optional background music for the SOUND toggle, e.g. "assets/audio/ambient.mp3".
     The SOUND toggle hides automatically if there is no audio and no hero video. */
  ambientAudio: "",
  ambientVolume: 0.4,

  /* ---------- "Through the lens" 3D fly-through (between hero and Work) ----------
     Photos float in 3D space and the camera flies through them while scrolling.
     Leave `flythrough` empty to use the first photos of each album automatically. */
  flythrough: [],
  flyWords: ["Light.", "Moment.", "Frame."],

  /* ---------- 01 Selected work ---------- */
  categories: [
    {
      title: "Portraits",
      albums: [
        { title: "Golden Hour", meta: "Editorial · 2026", photos: phAlbum("golden", 14) },
        { title: "Studio Noir", meta: "Studio · 2026", photos: phAlbum("noir", 10) },
        { title: "Saree Stories", meta: "Personal · 2025", photos: phAlbum("saree", 16) },
        { title: "Monsoon", meta: "Outdoor · 2025", photos: phAlbum("monsoon", 12) },
        { title: "Kerala Whites", meta: "Editorial · 2025", photos: phAlbum("kerala", 11) },
        { title: "Quiet Rooms", meta: "Personal · 2024", photos: phAlbum("quiet", 9) },
      ],
    },
    {
      title: "Weddings",
      albums: [
        { title: "Temple Vows", meta: "Hyderabad · 2026", photos: phAlbum("temple", 18) },
        { title: "Sangeet Night", meta: "Bengaluru · 2025", photos: phAlbum("sangeet", 14) },
        { title: "Haldi", meta: "Mysuru · 2025", photos: phAlbum("haldi", 12) },
        { title: "Beach Ceremony", meta: "Goa · 2024", photos: phAlbum("beach", 15) },
      ],
    },
    {
      title: "Brands",
      albums: [
        { title: "Handloom SS26", meta: "Lookbook · 2026", photos: phAlbum("handloom", 12) },
        { title: "Jewellery Campaign", meta: "Campaign · 2025", photos: phAlbum("jewel", 10) },
        { title: "Café Stills", meta: "F&B · 2025", photos: phAlbum("cafe", 9) },
        { title: "Skincare", meta: "Product · 2024", photos: phAlbum("skin", 8) },
      ],
    },
  ],

  /* ---------- 02 Film ----------
     For each clip use ONE of:  youtube: "VIDEO_ID"  |  vimeo: "VIDEO_ID"  |  src: "assets/video/clip.mp4"
     aspect: "16:9" (default) or "9:16" for reels.
     preview: optional short muted mp4 that plays on hover (desktop). */
  film: [
    { title: "Behind the Lens", meta: "BTS · 2026", poster: ph("film-bts", 1000, 1250), youtube: "", aspect: "16:9" },
    { title: "Wedding Trailer", meta: "Wedding film · 2026", poster: ph("film-wed", 1000, 1250), youtube: "" },
    { title: "Handloom SS26", meta: "Brand film · 2026", poster: ph("film-brand", 1000, 1250), youtube: "" },
    { title: "Portrait in Motion", meta: "Reel · 2025", poster: ph("film-motion", 1000, 1250), youtube: "", aspect: "9:16" },
    { title: "Monsoon Diaries", meta: "Personal · 2025", poster: ph("film-monsoon", 1000, 1250), youtube: "" },
  ],

  /* ---------- 03 About ---------- */
  about: {
    image: ph("about-portrait", 1200, 1500),
    imageAlt: "Portrait of the photographer",
    lead: "I make portraits that feel like the person — unhurried, honest and a little cinematic.",
    paragraphs: [
      "I'm a photographer and filmmaker working between Bengaluru and Hyderabad. My work spans editorial portraits, weddings and campaigns for independent brands.",
      "Every shoot starts with a conversation. I care about light, about quiet moments between the poses, and about images that still feel true ten years from now.",
      "Available for commissions across India and for travel worldwide.",
    ],
    stats: [
      { value: "6+", label: "Years" },
      { value: "300+", label: "Shoots" },
      { value: "40+", label: "Brands" },
    ],
    clients: ["Brand One", "Studio Two", "Label Three", "Magazine Four", "Agency Five", "Hotel Six"],
  },

  /* ---------- 04 Work with me ---------- */
  services: [
    { title: "Portraits", text: "Editorial, personal and actor portfolios — studio or on location." },
    { title: "Weddings", text: "Full-day coverage, pre-wedding shoots and wedding films." },
    { title: "Brands", text: "Campaigns, lookbooks, product and social content." },
    { title: "Film", text: "Short brand films, reels and behind-the-scenes." },
  ],
  enquiryTypes: ["Portrait session", "Wedding", "Brand / campaign", "Film / reel", "Something else"],
};
