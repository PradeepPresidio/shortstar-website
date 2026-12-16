/**
 * Single source of truth for all copy, navigation, chapters and form options.
 * Copied verbatim from https://shortstar.org/ (read 15 Dec 2026).
 * Both the 3D scenes and the accessible HTML mirror / classic view render from here.
 */

export const site = {
  /** Brand as written on the live site. */
  name: 'Short Star',
  /** Wordmark used by the 3D logo. */
  wordmark: 'ShortStar',
  url: 'https://shortstar.org/',
  title: 'Short Star — Purely for Short Films',
  description:
    'Discover the Short Star vision: independent short films, bold voices, and stories that stay with you. Explore our world and share your film with us.',
  logoAlt: 'Short Star',
  homeAriaLabel: 'Short Star home',
} as const;

export type ChapterId =
  | 'home'
  | 'spotlight'
  | 'discover'
  | 'worlds'
  | 'about'
  | 'journey'
  | 'contact'
  | 'credits';

export interface Chapter {
  id: ChapterId;
  index: number;
  hash: string;
  /** HUD track label */
  track: string;
  /** Spec name of the set piece */
  setPiece: string;
  /** Short HUD title */
  title: string;
}

export const chapters: Chapter[] = [
  { id: 'home', index: 0, hash: 'home', track: 'TRACK 00', setPiece: 'The Liquid Star', title: 'INTRO' },
  { id: 'spotlight', index: 1, hash: 'spotlight', track: 'TRACK 01', setPiece: 'The Turntable', title: 'NOW PLAYING' },
  { id: 'discover', index: 2, hash: 'discover', track: 'TRACK 02', setPiece: 'The Aquarium', title: 'THE PLAYLIST' },
  { id: 'worlds', index: 3, hash: 'worlds', track: 'INTERLUDE A', setPiece: 'Other Worlds', title: 'OTHER WORLDS. SAME HUMANITY.' },
  { id: 'about', index: 4, hash: 'about', track: 'TRACK 03', setPiece: 'The Gatefold', title: 'LINER NOTES' },
  { id: 'journey', index: 5, hash: 'journey', track: 'INTERLUDE B', setPiece: 'The Long Way Home', title: 'THE LONG WAY HOME, 19 MIN' },
  { id: 'contact', index: 6, hash: 'contact', track: 'TRACK 04', setPiece: 'The Studio', title: 'SUBMIT A TRACK' },
  { id: 'credits', index: 7, hash: 'credits', track: 'CREDITS', setPiece: 'The Liquid Credits', title: 'END OF ALBUM' },
];

/** Extra URL hashes from the live site that map onto a chapter. */
export const hashAliases: Record<string, { chapter: ChapterId; action?: 'search' | 'genres' }> = {
  genres: { chapter: 'discover', action: 'genres' },
  'film-search': { chapter: 'discover', action: 'search' },
};

/** The live site's navigation, in order. `chapter` is where the camera flies. */
export const nav = {
  logo: { label: 'Short Star', href: '#home', chapter: 'home' as ChapterId },
  items: [
    { label: 'Discover', href: '#discover', chapter: 'discover' as ChapterId },
    { label: 'Genres', href: '#genres', chapter: 'discover' as ChapterId },
    { label: 'Our story', href: '#about', chapter: 'about' as ChapterId },
    { label: 'For filmmakers', href: '#contact', chapter: 'contact' as ChapterId },
    { label: 'Get in touch', href: '#contact', chapter: 'contact' as ChapterId },
  ],
  search: { label: 'Search films', href: '#film-search', chapter: 'discover' as ChapterId },
  openNavigation: 'Open navigation',
} as const;

export const hero = {
  eyebrow: 'SMALL RUNNING TIME. BIG FEELINGS.',
  headline: ['Short films.', 'Long-lasting', 'stories.'],
  headlineText: 'Short films. Long-lasting stories.',
  intro: [
    'A whole world of cinema. A little less time.',
    'Discover independent voices, unforgettable moments,',
    'and stories that stay with you.',
  ],
  cta: { label: 'Explore short films', href: '#discover' },
  tags: ['Independent cinema', 'Fresh perspectives', 'Under 30 minutes'],
  imageAlt: 'A woman looks back on a rain-soaked city street at night',
  strapLeft: 'PURELY FOR SHORT FILMS',
  strapIndex: '01',
  strapRight: 'A NEW PERSPECTIVE',
  scroll: { label: 'SCROLL TO DISCOVER', ariaLabel: 'Scroll to short films', href: '#discover' },
} as const;

export const spotlight = {
  label: 'IN THE SPOTLIGHT',
  title: 'The Last Light',
  genre: 'Drama',
  language: 'English',
  runtimeMin: 18,
  cta: 'Discover the story',
} as const;

export const discover = {
  eyebrow: 'YOUR NEXT GREAT LITTLE DISCOVERY',
  headline: ['Small films.', 'Big impact.'],
  link: { label: 'Find your mood', href: '#genres' },
  genreFilterLabel: 'Filter by genre',
  allLabel: 'All films',
  search: {
    id: 'film-search',
    placeholder: 'Find a story…',
    ariaLabel: 'Search films by title, genre or language',
  },
  collectionTitle: 'The discovery collection',
  filmsWord: 'FILMS',
  underTwentyLabel: 'Under 20 min',
  underTwentyMax: 20,
  previousLabel: 'Previous films',
  nextLabel: 'Next films',
  note: 'A taste of the Short Star vision. Illustrative titles and artwork; the streaming collection is coming soon.',
  comingSoon: 'Illustrative title and artwork; the streaming collection is coming soon.',
} as const;

export const banners = {
  worlds: {
    title: 'OTHER WORLDS. SAME HUMANITY.',
    imageAlt: 'An astronaut explores a remote landscape',
  },
  journey: {
    title: 'THE LONG WAY HOME',
    runtime: '19 MIN',
    imageAlt: 'A boy cycling along the Portuguese coast',
  },
  lines: [
    'EVERY MINUTE',
    'MEANS MORE.',
    'SHORT FORMAT / LIMITLESS POSSIBILITIES',
    'NOT LESS CINEMA. JUST LESS TIME.',
  ],
} as const;

export const mission = {
  headline: ['For the love', 'of the', 'short story.'],
  headlineText: 'For the love of the short story.',
  paragraphs: [
    'A great film doesn’t need two hours to move you. Sometimes, all it takes is a moment.',
    'Short Star is a home for short films and the independent minds behind them. We’re bringing together bold voices, different worlds, and beautiful little stories—one short film at a time.',
  ],
  tags: ['Independent at heart', 'Stories without borders', 'Made for your moments'],
  cta: { label: 'Be part of our story', href: '#contact' },
} as const;

export const contact = {
  eyebrow: 'BIG IDEAS START WITH A HELLO',
  headline: ['Your story deserves', 'a', 'little spotlight.'],
  headlineText: 'Your story deserves a little spotlight.',
  paragraphs: [
    'A filmmaker with something to share? A film lover with a question? A collaborator with a big idea?',
    'There’s a place for you in our story.',
  ],
  filmmakersTitle: 'Calling independent filmmakers',
  filmmakersCopy: 'Tell us about your short film. Include a private screener link in your message to start the conversation.',
  form: {
    name: { label: 'Your name', placeholder: 'How should we call you?' },
    email: { label: 'Email address', placeholder: 'you@example.com' },
    topic: {
      label: 'I’m here to…',
      placeholder: 'Choose a reason to say hello',
      options: [
        { value: 'Film submission', label: 'Share my short film' },
        { value: 'Collaboration', label: 'Explore a collaboration' },
        { value: 'General enquiry', label: 'Ask a question' },
      ],
    },
    message: { label: 'Your message', placeholder: 'A little about you and your story…' },
    consent:
      'I agree that Short Star may use these details to respond to my enquiry. My details won’t be made public.',
    reassurance: ['No pitches too small.', 'No stories too short.'],
    submit: 'Send your message',
    errors: {
      name: 'Please tell us your name.',
      email: 'Please enter a valid email address.',
      topic: 'Please choose a reason for getting in touch.',
      message: 'Please write a short message.',
      consent: 'Please agree so we can reply to you.',
    },
    success: {
      title: 'Message sent',
      body: 'Thank you. Your story just became a new star in the night sky.',
    },
    sending: 'Sending…',
    failure: 'Something went wrong sending your message. Please try again.',
  },
} as const;

export const footer = {
  tagline: ['Purely for short films.', 'Always for the love of cinema.'],
  links: [
    { label: 'Discover', href: '#discover', chapter: 'discover' as ChapterId },
    { label: 'Our story', href: '#about', chapter: 'about' as ChapterId },
    { label: 'Get in touch', href: '#contact', chapter: 'contact' as ChapterId },
  ],
  backToTop: { label: 'Back to top', href: '#home' },
  copyright: '© 2026 Short Star. All rights reserved.',
  lines: ['SHORT ON TIME. NEVER ON STORY.', 'Crafted for the curious.'],
  replay: 'Replay',
} as const;

/** Deck / game-layer copy (the new player UI) */
export const deck = {
  label: 'Star Deck player controls',
  play: 'Play tour',
  pause: 'Pause tour',
  previous: 'Previous chapter',
  next: 'Next chapter',
  scrubber: 'Playhead',
  dial: 'Chapters',
  dialOpen: 'Open chapter menu',
  dialClose: 'Close chapter menu',
  search: 'Search films',
  shuffle: 'Shuffle a film',
  mute: 'Sound on',
  unmute: 'Sound off',
  settings: 'Settings',
  closeSettings: 'Close settings',
  closeSearch: 'Close search',
  classicView: 'Classic view',
  needleDown: 'Drop the needle on the record',
  needleUp: 'Lift the needle',
  turntable: {
    nowPlaying: 'NOW PLAYING',
    hintSpin: 'Drag the record to spin it and scrub the runtime',
    hintArm: 'Drag the tonearm onto the record to play',
    hintPlaying: 'Playing — spin the record to scratch',
    scrub: 'Runtime scrubber',
  },
  toyHint: 'Double-tap anywhere to drop a toy · catch the falling stars',
  startPrompt: 'Press PLAY to start',
  loading: 'Warming up the projector',
  settingsTitle: 'Settings',
  reducedMotion: 'Reduced motion',
  quality: 'Quality',
  qualityOptions: ['auto', 'high', 'medium', 'low'] as const,
  shortcutsTitle: 'Keyboard shortcuts',
  shortcuts: [
    ['Space', 'Play / pause the tour'],
    ['← / →', 'Previous / next chapter'],
    ['1 – 5', 'Jump to Discover, Genres, Our story, For filmmakers, Get in touch'],
    ['/', 'Search films'],
    ['S', 'Shuffle a film'],
    ['M', 'Sound on / off'],
    ['Esc', 'Settings / close'],
    ['type “action”', 'Director’s cut'],
  ] as const,
  credits: 'ShortStar: The Star Deck — a physically playable rebuild of Short Star. Everything is generated in code: no images, models, textures or audio files.',
  badges: {
    fullPlaylist: { title: 'Full Playlist', hint: 'View all six films' },
    linerNotes: { title: 'Liner Notes', hint: 'Collect all three medals' },
  },
  detail: {
    close: 'Close track details',
    genre: 'Genre',
    language: 'Language',
    runtime: 'Runtime',
    track: 'Track',
    note: 'Note',
  },
  hud: { starMap: 'Star map', films: 'films viewed', medals: 'medals collected' },
  cursor: { play: 'PLAY', grab: 'GRAB', spin: 'SPIN', open: 'OPEN' },
} as const;

export type Genre = 'Drama' | 'Sci-Fi' | 'Romance' | 'Thriller' | 'Coming of Age';
export const genres: Genre[] = ['Drama', 'Sci-Fi', 'Romance', 'Thriller', 'Coming of Age'];

/** Per-genre fluid palettes (spec §9). Hex strings. */
export const genrePalettes: Record<Genre | 'All', { a: string; b: string; c: string }> = {
  All: { a: '#FFC56B', b: '#5CE1E6', c: '#7B4DFF' },
  Drama: { a: '#FFB347', b: '#DC143C', c: '#5A0F1F' },
  'Sci-Fi': { a: '#22E5FF', b: '#FF2BD6', c: '#0A1B4D' },
  Romance: { a: '#FF8FB1', b: '#FFC9A8', c: '#7A1F4B' },
  Thriller: { a: '#B6FF2E', b: '#0B1A06', c: '#233D0A' },
  'Coming of Age': { a: '#FFC56B', b: '#6EC1FF', c: '#1C3F78' },
};

export const palette = {
  navy: '#05060F',
  violet: '#1B1035',
  gold: '#FFC56B',
  cyan: '#5CE1E6',
} as const;

/** Hints for the interactive 3D objects on the page. */
export const ui = {
  player: 'Press play on the VCR to run the previews, or tap the CRT screen.',
  drum: 'Drag the film drum to spin it. Tap a frame to open the film.',
  projector: 'Tap the projector to unload the reel.',
  screen: { idle: 'Pick a reel from the shelf', stop: 'Cut', reel: 'Now showing', hint: 'Click the screen to open the film menu.' },
  shelf: { title: 'Recently added', hint: 'Pick a reel: it flies into the projector and plays on the screen.' },
  tape: { title: 'Tape viewer', rewind: 'Rewind', play: 'Play', pause: 'Pause', fast: 'Fast forward', hint: 'Tap the tape to pause or play. Drag it to scrub.' },
  camera: 'Press the red shutter button.',
  clapper: 'Tap the clapperboard. Action!',
  reel: 'Give the reel a spin.',
  playing: 'Now spinning',
  vcr: { play: 'Play', pause: 'Pause' },
  frame: 'Frame',
} as const;
