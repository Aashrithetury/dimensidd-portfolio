# Photographer Portfolio

A fast, dark, editorial portfolio for a photographer and filmmaker. It is plain HTML, CSS and JavaScript, with no build step and nothing to install.

## Features
- A full-screen hero (image or muted video) with an animated name reveal and Base / Focus / Index details
- **01 Work**: categories (Portraits, Weddings, Brands…), each with a swipeable row of albums. "N albums →" opens a grid of all albums.
- Album viewer: full-screen, with swipe, arrow keys and thumbnails. It preloads the next photo and closes on Esc or a swipe down.
- **02 Film**: clip cards that play YouTube, Vimeo or MP4 files in a full-screen player. Reels (9:16) are supported.
- **03 About**: portrait, bio, stats and a client list
- **04 Work with me**: services and an enquiry form (Formspree, or the visitor's email app as a fallback), plus email, WhatsApp and Instagram links
- Full-screen menu, light/dark toggle (the aperture icon), an optional sound toggle, and a footer with local time
- Mobile-first layout, keyboard and screen-reader support, reduced-motion support, SEO meta tags, structured data and a 404 page

## Files
```
index.html        page layout + SEO tags
css/styles.css    all styling
js/content.js     ← ALL CONTENT LIVES HERE
js/main.js        rendering & interactions (no need to edit)
assets/           put photos / videos / og.jpg here
404.html, robots.txt, sitemap.xml, site.webmanifest, favicon.svg, netlify.toml
```

## 1. Add your content
Open `js/content.js` and change the name, email, Instagram, cities, bio and services.

### Photos
1. Make folders like `assets/photos/portraits/golden-hour/`.
2. Export photos **as JPG or WebP, 2000px on the long edge, about 300–500 KB each**. Use [Squoosh](https://squoosh.app) or Lightroom's export settings.
3. *(Optional but faster)* Also export 200px thumbnails into a `thumbs/` subfolder.
4. List the photos in `content.js`:
```js
{ title: "Golden Hour", meta: "Editorial · 2026",
  cover: "assets/photos/portraits/golden-hour/01.jpg",
  photos: [
    "assets/photos/portraits/golden-hour/01.jpg",
    { src: "assets/photos/portraits/golden-hour/02.jpg", thumb: "assets/photos/portraits/golden-hour/thumbs/02.jpg", alt: "Bride on a swing" },
  ] }
```
5. Delete the `ph` / `phAlbum` placeholder helpers at the top of `content.js` once every photo is real.

### Film
Upload the clips to YouTube or Vimeo (unlisted is fine). Then put the video ID in each clip, e.g. `youtube: "dQw4w9WgXcQ"`. Use `aspect: "9:16"` for reels.

### Hero video (optional)
Use `hero.video: "assets/video/showreel.mp4"`. Keep it under 8 MB, 1080p, about 10–20 seconds and looping. When a video or `ambientAudio` is set, the **SOUND** toggle appears automatically.

## 2. Set up the contact form (free)
1. Create a form at https://formspree.io and copy its endpoint (`https://formspree.io/f/xxxxxx`).
2. Paste it into `formEndpoint` in `content.js`.

Without an endpoint, the form opens the visitor's email app with the message already filled in.

## 3. SEO
In `index.html`, replace `Your Name`, `yourdomain.com`, the description and the Instagram link in the `<head>`. Also update them in `robots.txt`, `sitemap.xml` and `site.webmanifest`.

Add `assets/og.jpg` (1200×630). This is the preview image shown when someone shares the link on WhatsApp or Instagram.

## 4. Preview locally
Double-click `index.html`, or run a tiny local server:
```
npx serve .
```

## 5. Deploy (free)
- **Netlify**: drag the whole folder onto https://app.netlify.com/drop. `netlify.toml` already sets caching and security headers.
- **Vercel**: run `npx vercel`. **GitHub Pages**: push to a repo, then turn on Pages under Settings.
- Connect a custom domain (e.g. `yourname.in` or `yourname.photo`) in the host's domain settings.
