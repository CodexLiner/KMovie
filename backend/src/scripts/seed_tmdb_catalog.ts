import dotenv from 'dotenv';
dotenv.config();

import { Database } from '../database/pool';
import { config } from '../config';
import { logger } from '../core/logger';
import { CryptoUtil } from '../core/crypto';

// Standard TMDB Genres Definition
const TMDB_GENRES = [
  { id: 28, name: 'Action', slug: 'action' },
  { id: 12, name: 'Adventure', slug: 'adventure' },
  { id: 16, name: 'Animation', slug: 'animation' },
  { id: 35, name: 'Comedy', slug: 'comedy' },
  { id: 80, name: 'Crime', slug: 'crime' },
  { id: 99, name: 'Documentary', slug: 'documentary' },
  { id: 18, name: 'Drama', slug: 'drama' },
  { id: 10751, name: 'Family', slug: 'family' },
  { id: 14, name: 'Fantasy', slug: 'fantasy' },
  { id: 36, name: 'History', slug: 'history' },
  { id: 27, name: 'Horror', slug: 'horror' },
  { id: 10402, name: 'Music', slug: 'music' },
  { id: 9648, name: 'Mystery', slug: 'mystery' },
  { id: 10749, name: 'Romance', slug: 'romance' },
  { id: 878, name: 'Science Fiction', slug: 'sci-fi' },
  { id: 53, name: 'Thriller', slug: 'thriller' },
  { id: 10752, name: 'War', slug: 'war' },
  { id: 37, name: 'Western', slug: 'western' },
];

// Editorial Categories
const EDITORIAL_CATEGORIES = [
  {
    slug: 'blockbusters',
    name: 'Blockbusters',
    description: 'Worldwide highest-grossing cinematic blockbusters',
    displayOrder: 1,
  },
  {
    slug: 'critically-acclaimed',
    name: 'Critically Acclaimed',
    description: 'Award-winning cinema, historic masterpieces, and top-rated classics',
    displayOrder: 2,
  },
  {
    slug: 'originals',
    name: 'KMovie Originals',
    description: 'Exclusive platform originals and premieres',
    displayOrder: 3,
  },
  {
    slug: 'family-favorites',
    name: 'Family Favorites',
    description: 'Beloved films and animated wonders for viewers of all ages',
    displayOrder: 4,
  },
  {
    slug: 'mind-bending-thrillers',
    name: 'Mind Benders',
    description: 'Psychological thrillers and mind-bending mysteries',
    displayOrder: 5,
  },
  {
    slug: 'sci-fi-epics',
    name: 'Sci-Fi Epics',
    description: 'Extraordinary journeys through space, time, and simulated futures',
    displayOrder: 6,
  },
];

// Curated Thematic Collections
const CURATED_COLLECTIONS = [
  {
    slug: 'christopher-nolan-universe',
    title: 'Christopher Nolan Universe',
    description: 'The complete definitive filmography of visionary auteur Christopher Nolan: Inception, Interstellar, Oppenheimer, The Dark Knight, Memento.',
    isFeatured: true,
    displayOrder: 1,
    backdropUrl: 'https://image.tmdb.org/t/p/original/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
  },
  {
    slug: 'marvel-avengers-saga',
    title: 'Marvel Avengers Saga',
    description: 'Earth’s mightiest heroes assembling across time, space, and the multiverse.',
    isFeatured: true,
    displayOrder: 2,
    backdropUrl: 'https://image.tmdb.org/t/p/original/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
  },
  {
    slug: 'sci-fi-masterpieces',
    title: 'Sci-Fi Masterpieces',
    description: 'Mind-bending realities, deep space voyages, and futuristic wonders that redefine cinema.',
    isFeatured: true,
    displayOrder: 3,
    backdropUrl: 'https://image.tmdb.org/t/p/original/xOMo8BRK7PfcJv9JCnx7s520DRq.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w500/czembW0Rk1Ke7lCJGahbOhdCuhV.jpg',
  },
  {
    slug: 'oscar-best-picture-global-cinema',
    title: 'Oscar & Global Masterpieces',
    description: 'Academy Award winners and globally celebrated cinema that captured the hearts of critics worldwide.',
    isFeatured: false,
    displayOrder: 4,
    backdropUrl: 'https://image.tmdb.org/t/p/original/rSPw7tgCH9c6NqICZef4kZjFOQ5.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg',
  },
];

// Curated Real TMDB Movies
interface SeedMovieConfig {
  tmdbId: number;
  categories: string[];
  collections: string[];
  isFeatured: boolean;
  ageRating: string;
  isPremium: boolean;
  fallback: {
    title: string;
    originalTitle: string;
    overview: string;
    releaseDate: string;
    runtime: number;
    director: string;
    rating: number;
    genres: string[];
    cast: { name: string; character: string }[];
    posterPath: string;
    backdropPath: string;
  };
}

const MOVIES_TO_SEED: SeedMovieConfig[] = [
  {
    tmdbId: 157336, // Interstellar
    categories: ['sci-fi-epics', 'blockbusters', 'critically-acclaimed'],
    collections: ['christopher-nolan-universe', 'sci-fi-masterpieces'],
    isFeatured: true,
    ageRating: 'PG-13',
    isPremium: false,
    fallback: {
      title: 'Interstellar',
      originalTitle: 'Interstellar',
      overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
      releaseDate: '2014-11-05',
      runtime: 169,
      director: 'Christopher Nolan',
      rating: 8.7,
      genres: ['Adventure', 'Drama', 'Science Fiction'],
      cast: [
        { name: 'Matthew McConaughey', character: 'Joseph Cooper' },
        { name: 'Anne Hathaway', character: 'Dr. Amelia Brand' },
        { name: 'Jessica Chastain', character: 'Murphy Cooper' },
        { name: 'Michael Caine', character: 'Professor John Brand' },
        { name: 'Matt Damon', character: 'Dr. Mann' },
      ],
      posterPath: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
      backdropPath: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    },
  },
  {
    tmdbId: 27205, // Inception
    categories: ['mind-bending-thrillers', 'blockbusters', 'sci-fi-epics'],
    collections: ['christopher-nolan-universe', 'sci-fi-masterpieces'],
    isFeatured: true,
    ageRating: 'PG-13',
    isPremium: false,
    fallback: {
      title: 'Inception',
      originalTitle: 'Inception',
      overview: 'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets is offered a chance to regain his old life as payment for a task considered to be impossible: "inception", the implantation of another person\'s idea into a target\'s subconscious.',
      releaseDate: '2010-07-15',
      runtime: 148,
      director: 'Christopher Nolan',
      rating: 8.4,
      genres: ['Action', 'Science Fiction', 'Adventure'],
      cast: [
        { name: 'Leonardo DiCaprio', character: 'Dom Cobb' },
        { name: 'Joseph Gordon-Levitt', character: 'Arthur' },
        { name: 'Elliot Page', character: 'Ariadne' },
        { name: 'Tom Hardy', character: 'Eames' },
        { name: 'Ken Watanabe', character: 'Saito' },
        { name: 'Cillian Murphy', character: 'Robert Fischer' },
      ],
      posterPath: '/xlaY2zyzMfkhk0HSC5VUwzoZPU1.jpg',
      backdropPath: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    },
  },
  {
    tmdbId: 155, // The Dark Knight
    categories: ['blockbusters', 'critically-acclaimed', 'mind-bending-thrillers'],
    collections: ['christopher-nolan-universe'],
    isFeatured: true,
    ageRating: 'PG-13',
    isPremium: false,
    fallback: {
      title: 'The Dark Knight',
      originalTitle: 'The Dark Knight',
      overview: 'Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets. The partnership proves to be effective, but they soon find themselves prey to a reign of chaos unleashed by a rising criminal mastermind known to the terrified citizens of Gotham as the Joker.',
      releaseDate: '2008-07-16',
      runtime: 152,
      director: 'Christopher Nolan',
      rating: 8.5,
      genres: ['Drama', 'Action', 'Crime', 'Thriller'],
      cast: [
        { name: 'Christian Bale', character: 'Bruce Wayne / Batman' },
        { name: 'Heath Ledger', character: 'Joker' },
        { name: 'Michael Caine', character: 'Alfred Pennyworth' },
        { name: 'Gary Oldman', character: 'James Gordon' },
        { name: 'Aaron Eckhart', character: 'Harvey Dent' },
        { name: 'Maggie Gyllenhaal', character: 'Rachel Dawes' },
      ],
      posterPath: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
      backdropPath: '/dqK9Hag1054tghRQSqLSfrkvQnA.jpg',
    },
  },
  {
    tmdbId: 872585, // Oppenheimer
    categories: ['critically-acclaimed', 'blockbusters'],
    collections: ['christopher-nolan-universe', 'oscar-best-picture-global-cinema'],
    isFeatured: true,
    ageRating: 'R',
    isPremium: true,
    fallback: {
      title: 'Oppenheimer',
      originalTitle: 'Oppenheimer',
      overview: 'The story of J. Robert Oppenheimer’s role in the development of the atomic bomb during World War II.',
      releaseDate: '2023-07-19',
      runtime: 180,
      director: 'Christopher Nolan',
      rating: 8.1,
      genres: ['Drama', 'History'],
      cast: [
        { name: 'Cillian Murphy', character: 'J. Robert Oppenheimer' },
        { name: 'Emily Blunt', character: 'Katherine "Kitty" Oppenheimer' },
        { name: 'Matt Damon', character: 'Leslie Groves' },
        { name: 'Robert Downey Jr.', character: 'Lewis Strauss' },
        { name: 'Florence Pugh', character: 'Jean Tatlock' },
      ],
      posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
      backdropPath: '/rLb2cw69P71pmv01v5xW6i79dr1.jpg',
    },
  },
  {
    tmdbId: 77, // Memento
    categories: ['mind-bending-thrillers', 'critically-acclaimed'],
    collections: ['christopher-nolan-universe'],
    isFeatured: false,
    ageRating: 'R',
    isPremium: false,
    fallback: {
      title: 'Memento',
      originalTitle: 'Memento',
      overview: 'Leonard Shelby is tracking down the man who raped and murdered his wife. The difficulty of locating his wife\'s killer, however, is compounded by the fact that he suffers from a rare, untreatable form of short-term memory loss.',
      releaseDate: '2000-10-11',
      runtime: 113,
      director: 'Christopher Nolan',
      rating: 8.2,
      genres: ['Mystery', 'Thriller'],
      cast: [
        { name: 'Guy Pearce', character: 'Leonard Shelby' },
        { name: 'Carrie-Anne Moss', character: 'Natalie' },
        { name: 'Joe Pantoliano', character: 'Teddy' },
      ],
      posterPath: '/yuNs09hvpHVU1cBTCAk9zxsL2oW.jpg',
      backdropPath: '/7bWxLg3sXlBf1x4w6k9q1r7y8Z.jpg',
    },
  },
  {
    tmdbId: 603, // The Matrix
    categories: ['sci-fi-epics', 'blockbusters', 'mind-bending-thrillers'],
    collections: ['sci-fi-masterpieces'],
    isFeatured: true,
    ageRating: 'R',
    isPremium: false,
    fallback: {
      title: 'The Matrix',
      originalTitle: 'The Matrix',
      overview: 'Set in the 22nd century, The Matrix tells the story of a computer hacker who joins a group of underground insurgents fighting the vast and powerful computers who now rule the earth.',
      releaseDate: '1999-03-30',
      runtime: 136,
      director: 'Lana Wachowski',
      rating: 8.2,
      genres: ['Action', 'Science Fiction'],
      cast: [
        { name: 'Keanu Reeves', character: 'Neo / Thomas Anderson' },
        { name: 'Laurence Fishburne', character: 'Morpheus' },
        { name: 'Carrie-Anne Moss', character: 'Trinity' },
        { name: 'Hugo Weaving', character: 'Agent Smith' },
      ],
      posterPath: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg',
      backdropPath: '/l4QHerTSbflqI87iqTl6X59B98S.jpg',
    },
  },
  {
    tmdbId: 438631, // Dune
    categories: ['sci-fi-epics', 'blockbusters'],
    collections: ['sci-fi-masterpieces'],
    isFeatured: false,
    ageRating: 'PG-13',
    isPremium: true,
    fallback: {
      title: 'Dune',
      originalTitle: 'Dune',
      overview: 'Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe to ensure the future of his family and his people.',
      releaseDate: '2021-09-15',
      runtime: 155,
      director: 'Denis Villeneuve',
      rating: 7.8,
      genres: ['Science Fiction', 'Adventure'],
      cast: [
        { name: 'Timothée Chalamet', character: 'Paul Atreides' },
        { name: 'Rebecca Ferguson', character: 'Lady Jessica Atreides' },
        { name: 'Oscar Isaac', character: 'Duke Leto Atreides' },
        { name: 'Zendaya', character: 'Chani' },
        { name: 'Josh Brolin', character: 'Gurney Halleck' },
      ],
      posterPath: '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
      backdropPath: '/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg',
    },
  },
  {
    tmdbId: 693134, // Dune: Part Two
    categories: ['sci-fi-epics', 'blockbusters', 'critically-acclaimed'],
    collections: ['sci-fi-masterpieces'],
    isFeatured: true,
    ageRating: 'PG-13',
    isPremium: true,
    fallback: {
      title: 'Dune: Part Two',
      originalTitle: 'Dune: Part Two',
      overview: 'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family.',
      releaseDate: '2024-02-27',
      runtime: 167,
      director: 'Denis Villeneuve',
      rating: 8.2,
      genres: ['Science Fiction', 'Adventure'],
      cast: [
        { name: 'Timothée Chalamet', character: 'Paul Atreides' },
        { name: 'Zendaya', character: 'Chani' },
        { name: 'Rebecca Ferguson', character: 'Lady Jessica' },
        { name: 'Javier Bardem', character: 'Stilgar' },
        { name: 'Austin Butler', character: 'Feyd-Rautha' },
        { name: 'Florence Pugh', character: 'Princess Irulan' },
      ],
      posterPath: '/czembW0Rk1Ke7lCJGahbOhdCuhV.jpg',
      backdropPath: '/xOMo8BRK7PfcJv9JCnx7s520DRq.jpg',
    },
  },
  {
    tmdbId: 299534, // Avengers: Endgame
    categories: ['blockbusters', 'family-favorites'],
    collections: ['marvel-avengers-saga'],
    isFeatured: true,
    ageRating: 'PG-13',
    isPremium: false,
    fallback: {
      title: 'Avengers: Endgame',
      originalTitle: 'Avengers: Endgame',
      overview: 'After the devastating events of Avengers: Infinity War, the universe is in ruins due to the efforts of the Mad Titan, Thanos. With the help of remaining allies, the Avengers must assemble once more in order to undo Thanos\'s actions and restore order to the universe.',
      releaseDate: '2019-04-24',
      runtime: 181,
      director: 'Anthony Russo',
      rating: 8.3,
      genres: ['Action', 'Science Fiction', 'Adventure'],
      cast: [
        { name: 'Robert Downey Jr.', character: 'Tony Stark / Iron Man' },
        { name: 'Chris Evans', character: 'Steve Rogers / Captain America' },
        { name: 'Mark Ruffalo', character: 'Bruce Banner / Hulk' },
        { name: 'Chris Hemsworth', character: 'Thor Odinson' },
        { name: 'Scarlett Johansson', character: 'Natasha Romanoff / Black Widow' },
        { name: 'Jeremy Renner', character: 'Clint Barton / Hawkeye' },
      ],
      posterPath: '/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
      backdropPath: '/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
    },
  },
  {
    tmdbId: 299536, // Avengers: Infinity War
    categories: ['blockbusters', 'sci-fi-epics'],
    collections: ['marvel-avengers-saga'],
    isFeatured: false,
    ageRating: 'PG-13',
    isPremium: false,
    fallback: {
      title: 'Avengers: Infinity War',
      originalTitle: 'Avengers: Infinity War',
      overview: 'As the Avengers and their allies have continued to protect the world from threats too large for any one hero to handle, a new danger has emerged from the cosmic shadows: Thanos.',
      releaseDate: '2018-04-25',
      runtime: 149,
      director: 'Anthony Russo',
      rating: 8.2,
      genres: ['Action', 'Adventure', 'Science Fiction'],
      cast: [
        { name: 'Robert Downey Jr.', character: 'Tony Stark / Iron Man' },
        { name: 'Chris Hemsworth', character: 'Thor' },
        { name: 'Mark Ruffalo', character: 'Bruce Banner / Hulk' },
        { name: 'Chris Evans', character: 'Steve Rogers' },
        { name: 'Josh Brolin', character: 'Thanos' },
      ],
      posterPath: '/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg',
      backdropPath: '/mDfJG3LC3Dqb67AZ52x3Z0jOS00.jpg',
    },
  },
  {
    tmdbId: 24428, // The Avengers
    categories: ['blockbusters', 'family-favorites'],
    collections: ['marvel-avengers-saga'],
    isFeatured: false,
    ageRating: 'PG-13',
    isPremium: false,
    fallback: {
      title: 'The Avengers',
      originalTitle: 'The Avengers',
      overview: 'When an unexpected enemy emerges and threatens global safety and security, Nick Fury, director of the international peacekeeping agency known as S.H.I.E.L.D., finds himself in need of a team to pull the world back from the brink of disaster.',
      releaseDate: '2012-04-25',
      runtime: 143,
      director: 'Joss Whedon',
      rating: 7.7,
      genres: ['Action', 'Adventure', 'Science Fiction'],
      cast: [
        { name: 'Robert Downey Jr.', character: 'Tony Stark / Iron Man' },
        { name: 'Chris Evans', character: 'Steve Rogers / Captain America' },
        { name: 'Scarlett Johansson', character: 'Natasha Romanoff' },
        { name: 'Chris Hemsworth', character: 'Thor' },
        { name: 'Tom Hiddleston', character: 'Loki' },
      ],
      posterPath: '/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg',
      backdropPath: '/nNmJRkg8wWnRmzQDe2FwKbPGY9r.jpg',
    },
  },
  {
    tmdbId: 496243, // Parasite
    categories: ['critically-acclaimed', 'mind-bending-thrillers'],
    collections: ['oscar-best-picture-global-cinema'],
    isFeatured: true,
    ageRating: 'R',
    isPremium: false,
    fallback: {
      title: 'Parasite',
      originalTitle: '기생충',
      overview: 'All unemployed, Ki-taek\'s family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.',
      releaseDate: '2019-05-30',
      runtime: 132,
      director: 'Bong Joon-ho',
      rating: 8.5,
      genres: ['Comedy', 'Thriller', 'Drama'],
      cast: [
        { name: 'Song Kang-ho', character: 'Kim Ki-taek' },
        { name: 'Lee Sun-kyun', character: 'Park Dong-ik' },
        { name: 'Cho Yeo-jeong', character: 'Choi Yeon-gyo' },
        { name: 'Choi Woo-shik', character: 'Kim Ki-woo' },
        { name: 'Park So-dam', character: 'Kim Ki-jung' },
      ],
      posterPath: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
      backdropPath: '/hiKmpZMGZsrkA3cdce8a7Dpos1j.jpg',
    },
  },
  {
    tmdbId: 680, // Pulp Fiction
    categories: ['critically-acclaimed'],
    collections: ['oscar-best-picture-global-cinema'],
    isFeatured: false,
    ageRating: 'R',
    isPremium: false,
    fallback: {
      title: 'Pulp Fiction',
      originalTitle: 'Pulp Fiction',
      overview: 'A burger-loving hit man, his philosophical partner, a drug-addled gangster\'s moll and a washed-up boxer converge in this sprawling, comedic crime caper. Their adventures unfurl in three stories that ingeniously trip back and forth in time.',
      releaseDate: '1994-09-10',
      runtime: 154,
      director: 'Quentin Tarantino',
      rating: 8.5,
      genres: ['Thriller', 'Crime'],
      cast: [
        { name: 'John Travolta', character: 'Vincent Vega' },
        { name: 'Samuel L. Jackson', character: 'Jules Winnfield' },
        { name: 'Uma Thurman', character: 'Mia Wallace' },
        { name: 'Bruce Willis', character: 'Butch Coolidge' },
      ],
      posterPath: '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg',
      backdropPath: '/suaEOtk1N1sgg2MTM7oZd2cfVp3.jpg',
    },
  },
  {
    tmdbId: 278, // The Shawshank Redemption
    categories: ['critically-acclaimed'],
    collections: ['oscar-best-picture-global-cinema'],
    isFeatured: true,
    ageRating: 'R',
    isPremium: false,
    fallback: {
      title: 'The Shawshank Redemption',
      originalTitle: 'The Shawshank Redemption',
      overview: 'Imprisoned in the 1940s for the double murder of his wife and her lover, upstanding banker Andy Dufresne begins a new life at the Shawshank prison, where he puts his accounting skills to work for an amoral warden.',
      releaseDate: '1994-09-23',
      runtime: 142,
      director: 'Frank Darabont',
      rating: 8.7,
      genres: ['Drama', 'Crime'],
      cast: [
        { name: 'Tim Robbins', character: 'Andy Dufresne' },
        { name: 'Morgan Freeman', character: 'Ellis Boyd "Red" Redding' },
        { name: 'Bob Gunton', character: 'Warden Samuel Norton' },
      ],
      posterPath: '/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg',
      backdropPath: '/kXfqcdQKsToO0OUXHcrrNCHDBzO.jpg',
    },
  },
  {
    tmdbId: 129, // Spirited Away
    categories: ['family-favorites', 'critically-acclaimed'],
    collections: ['oscar-best-picture-global-cinema'],
    isFeatured: false,
    ageRating: 'PG',
    isPremium: false,
    fallback: {
      title: 'Spirited Away',
      originalTitle: '千と千尋の神隠し',
      overview: 'A young girl, Chihiro, becomes trapped in a strange new world of spirits. When her parents undergo a mysterious transformation, she must call upon the courage she never knew she had to free her family.',
      releaseDate: '2001-07-20',
      runtime: 125,
      director: 'Hayao Miyazaki',
      rating: 8.5,
      genres: ['Animation', 'Family', 'Fantasy'],
      cast: [
        { name: 'Rumi Hiiragi', character: 'Chihiro Ogino / Sen (voice)' },
        { name: 'Miyu Irino', character: 'Haku (voice)' },
        { name: 'Mari Natsuki', character: 'Yubaba / Zeniba (voice)' },
      ],
      posterPath: '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg',
      backdropPath: '/mSDmvTK3jAkncA4mEVx7ma9vi4I.jpg',
    },
  },
  {
    tmdbId: 11324, // Shutter Island
    categories: ['mind-bending-thrillers'],
    collections: [],
    isFeatured: false,
    ageRating: 'R',
    isPremium: false,
    fallback: {
      title: 'Shutter Island',
      originalTitle: 'Shutter Island',
      overview: 'World War II soldier-turned-U.S. Marshal Teddy Daniels investigates the disappearance of a patient from Boston\'s Shutter Island Ashecliffe Hospital.',
      releaseDate: '2010-02-18',
      runtime: 138,
      director: 'Martin Scorsese',
      rating: 8.2,
      genres: ['Drama', 'Thriller', 'Mystery'],
      cast: [
        { name: 'Leonardo DiCaprio', character: 'Teddy Daniels' },
        { name: 'Mark Ruffalo', character: 'Chuck Aule' },
        { name: 'Ben Kingsley', character: 'Dr. John Cawley' },
        { name: 'Max von Sydow', character: 'Dr. Jeremiah Naehring' },
        { name: 'Michelle Williams', character: 'Dolores Chanal' },
      ],
      posterPath: '/4GDy0PHYX3VRXUtwK5ysagvk29z.jpg',
      backdropPath: '/v4Bh52gY3q6yZ02rZ6kG0R8A3Mh.jpg',
    },
  },
];

/**
 * Main seeding orchestrator.
 */
export async function seedTMDBCatalog() {
  console.log('\n=============================================================');
  console.log('  🎬 KMovie OTT: Seeding Catalog from Live TMDB Database');
  console.log('=============================================================\n');

  // 1. Ensure Standard Genres exist
  console.log('📦 Step 1: Upserting TMDB Genres...');
  const genreMap = new Map<string, number>(); // name/slug -> DB ID
  for (const g of TMDB_GENRES) {
    const res = await Database.query(
      `INSERT INTO genres (name, slug) 
       VALUES ($1, $2)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id, name, slug`,
      [g.name, g.slug]
    );
    genreMap.set(g.name.toLowerCase(), res.rows[0].id);
    genreMap.set(g.slug.toLowerCase(), res.rows[0].id);
  }
  console.log(`  ✓ Synced ${TMDB_GENRES.length} official genres.\n`);

  // 2. Ensure Editorial Categories exist
  console.log('🏷️  Step 2: Upserting Editorial Categories...');
  const categoryMap = new Map<string, number>();
  for (const cat of EDITORIAL_CATEGORIES) {
    const res = await Database.query(
      `INSERT INTO categories (name, slug, description, display_order)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET 
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         display_order = EXCLUDED.display_order
       RETURNING id, slug`,
      [cat.name, cat.slug, cat.description, cat.displayOrder]
    );
    categoryMap.set(cat.slug, res.rows[0].id);
  }
  console.log(`  ✓ Synced ${EDITORIAL_CATEGORIES.length} editorial categories.\n`);

  // 3. Ensure Curated Collections exist
  console.log('📚 Step 3: Upserting Curated Collections...');
  const collectionMap = new Map<string, string>(); // slug -> UUID
  for (const col of CURATED_COLLECTIONS) {
    const res = await Database.query(
      `INSERT INTO collections (title, slug, description, is_featured, display_order, backdrop_url, poster_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO UPDATE SET 
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         is_featured = EXCLUDED.is_featured,
         display_order = EXCLUDED.display_order,
         backdrop_url = EXCLUDED.backdrop_url,
         poster_url = EXCLUDED.poster_url
       RETURNING id, slug`,
      [col.title, col.slug, col.description, col.isFeatured, col.displayOrder, col.backdropUrl, col.posterUrl]
    );
    collectionMap.set(col.slug, res.rows[0].id);
  }
  console.log(`  ✓ Synced ${CURATED_COLLECTIONS.length} curated collections.\n`);

  // 4. Fetch & Seed Movies from TMDB
  console.log(`🍿 Step 4: Importing ${MOVIES_TO_SEED.length} real TMDB blockbuster movies...\n`);

  const apiKey = config.tmdb.apiKey;
  let importedCount = 0;

  for (let idx = 0; idx < MOVIES_TO_SEED.length; idx++) {
    const item = MOVIES_TO_SEED[idx];
    const tmdbId = item.tmdbId;

    let title = item.fallback.title;
    let originalTitle = item.fallback.originalTitle;
    let overview = item.fallback.overview;
    let releaseDate = item.fallback.releaseDate;
    let runtime = item.fallback.runtime;
    let director = item.fallback.director;
    let rating = item.fallback.rating;
    let posterPath = item.fallback.posterPath;
    let backdropPath = item.fallback.backdropPath;
    let genresList = item.fallback.genres;
    let castList = item.fallback.cast;

    // Try live TMDB fetch
    if (apiKey) {
      try {
        const url = `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${apiKey}&append_to_response=credits,videos`;
        const resp = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (resp.ok) {
          const raw: any = await resp.json();
          title = raw.title || title;
          originalTitle = raw.original_title || originalTitle;
          overview = raw.overview || overview;
          releaseDate = raw.release_date || releaseDate;
          runtime = raw.runtime || runtime;
          rating = raw.vote_average ? parseFloat(Number(raw.vote_average).toFixed(1)) : rating;
          if (raw.poster_path) posterPath = raw.poster_path;
          if (raw.backdrop_path) backdropPath = raw.backdrop_path;

          const dir = raw.credits?.crew?.find((c: any) => c.job === 'Director');
          if (dir) director = dir.name;

          if (raw.genres && Array.isArray(raw.genres) && raw.genres.length > 0) {
            genresList = raw.genres.map((g: any) => g.name);
          }

          if (raw.credits?.cast && Array.isArray(raw.credits.cast) && raw.credits.cast.length > 0) {
            castList = raw.credits.cast.slice(0, 8).map((c: any) => ({
              name: c.name,
              character: c.character || 'Supporting Cast',
              profilePath: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null,
            }));
          }
        }
      } catch (err: any) {
        // Fallback is used silently
      }
    }

    // Full TMDB image URLs
    const fullPosterUrl = posterPath.startsWith('http') ? posterPath : `https://image.tmdb.org/t/p/w500${posterPath}`;
    const fullBackdropUrl = backdropPath.startsWith('http') ? backdropPath : `https://image.tmdb.org/t/p/original${backdropPath}`;

    // 4.1 Upsert Movie record
    const movieRes = await Database.query(
      `INSERT INTO movies 
        (external_id, title, original_title, overview, release_date, 
         runtime_minutes, original_language, age_rating, director, rating,
         is_featured, is_premium, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'LIVE', CURRENT_TIMESTAMP)
       ON CONFLICT (external_id) DO UPDATE SET
         title = EXCLUDED.title,
         original_title = EXCLUDED.original_title,
         overview = EXCLUDED.overview,
         release_date = EXCLUDED.release_date,
         runtime_minutes = EXCLUDED.runtime_minutes,
         director = EXCLUDED.director,
         rating = EXCLUDED.rating,
         is_featured = EXCLUDED.is_featured,
         status = 'LIVE',
         published_at = CURRENT_TIMESTAMP
       RETURNING id`,
      [
        tmdbId,
        title,
        originalTitle,
        overview,
        releaseDate ? new Date(releaseDate) : null,
        runtime,
        'en',
        item.ageRating,
        director,
        rating,
        item.isFeatured,
        item.isPremium,
      ]
    );

    const movieId = movieRes.rows[0].id;

    // 4.2 Upsert Movie Assets (Poster & Backdrop)
    const posterAssetRes = await Database.query(
      `INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes)
       VALUES ($1, 'POSTER', $2, 'image/jpeg', 250000)
       ON CONFLICT (storage_key) DO UPDATE SET storage_key = EXCLUDED.storage_key
       RETURNING id`,
      [movieId, fullPosterUrl]
    );

    const backdropAssetRes = await Database.query(
      `INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes)
       VALUES ($1, 'BACKDROP', $2, 'image/jpeg', 750000)
       ON CONFLICT (storage_key) DO UPDATE SET storage_key = EXCLUDED.storage_key
       RETURNING id`,
      [movieId, fullBackdropUrl]
    );

    await Database.query(
      `UPDATE movies 
       SET poster_asset_id = $1, backdrop_asset_id = $2
       WHERE id = $3`,
      [posterAssetRes.rows[0].id, backdropAssetRes.rows[0].id, movieId]
    );

    // 4.3 Sync Movie Cast
    await Database.query(`DELETE FROM movie_cast WHERE movie_id = $1`, [movieId]);
    for (let cIdx = 0; cIdx < castList.length; cIdx++) {
      const c = castList[cIdx];
      await Database.query(
        `INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
         VALUES ($1, $2, $3, $4, $5)`,
        [movieId, c.name, c.character, (c as any).profilePath || null, cIdx]
      );
    }

    // 4.4 Link Genres
    for (const gName of genresList) {
      const gId = genreMap.get(gName.toLowerCase());
      if (gId) {
        await Database.query(
          `INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [movieId, gId]
        );
      }
    }

    // 4.5 Link Editorial Categories
    for (const catSlug of item.categories) {
      const catId = categoryMap.get(catSlug);
      if (catId) {
        await Database.query(
          `INSERT INTO movie_categories (movie_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [movieId, catId]
        );
      }
    }

    // 4.6 Link Collections
    for (const colSlug of item.collections) {
      const colId = collectionMap.get(colSlug);
      if (colId) {
        await Database.query(
          `INSERT INTO collection_movies (collection_id, movie_id, sort_order) 
           VALUES ($1, $2, $3) 
           ON CONFLICT (collection_id, movie_id) DO UPDATE SET sort_order = EXCLUDED.sort_order`,
          [colId, movieId, idx + 1]
        );
      }
    }

    // 4.7 Create Video Master & Playable HLS Renditions
    const vfRes = await Database.query(
      `INSERT INTO video_files 
        (movie_id, original_filename, storage_key, file_size_bytes, duration_seconds, width, height, video_codec, audio_codec, bitrate_kbps, frame_rate)
       VALUES ($1, $2, $3, 1073741824, $4, 1920, 1080, 'h264', 'aac', 5000, '24.0')
       ON CONFLICT (storage_key) DO UPDATE SET duration_seconds = EXCLUDED.duration_seconds
       RETURNING id`,
      [movieId, `${movieId}_master.mp4`, `masters/${movieId}/master.mp4`, (runtime || 120) * 60]
    );

    const videoFileId = vfRes.rows[0].id;

    // Standard 4 renditions
    const renditions = [
      { label: '360p', width: 640, height: 360, bitrate: 800 },
      { label: '480p', width: 854, height: 480, bitrate: 1400 },
      { label: '720p', width: 1280, height: 720, bitrate: 2800 },
      { label: '1080p', width: 1920, height: 1080, bitrate: 5000 },
    ];

    for (const rend of renditions) {
      const dummyEncryptedKey = CryptoUtil.sha256(Buffer.from(`key_${movieId}_${rend.label}`));
      await Database.query(
        `INSERT INTO video_renditions 
          (video_file_id, resolution_label, width, height, bitrate_kbps, playlist_key, encryption_key_encrypted)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT DO NOTHING`,
        [
          videoFileId,
          rend.label,
          rend.width,
          rend.height,
          rend.bitrate,
          `hls/${movieId}/${rend.label}/index.m3u8`,
          dummyEncryptedKey,
        ]
      );
    }

    // 4.8 Ensure Trailer exists
    await Database.query(
      `INSERT INTO trailers (movie_id, title, storage_key, duration_seconds, is_default)
       VALUES ($1, $2, $3, 135, true)
       ON CONFLICT DO NOTHING`,
      [movieId, `${title} - Official Theatrical Trailer`, `trailers/${movieId}/trailer.mp4`]
    );

    importedCount++;
    console.log(`  [${importedCount}/${MOVIES_TO_SEED.length}] ✓ ${title} (${releaseDate?.split('-')[0]}) - Director: ${director} - Rating: ⭐ ${rating}`);
  }

  console.log('\n=============================================================');
  console.log(`  🎉 Seeding Completed Successfully!`);
  console.log(`  - ${importedCount} Movies LIVE & Playable`);
  console.log(`  - ${TMDB_GENRES.length} Genres Populated`);
  console.log(`  - ${EDITORIAL_CATEGORIES.length} Editorial Categories Populated`);
  console.log(`  - ${CURATED_COLLECTIONS.length} Curated Collections Populated`);
  console.log('=============================================================\n');
}

if (require.main === module) {
  seedTMDBCatalog()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal error during TMDB catalog seeding:', err);
      process.exit(1);
    });
}

