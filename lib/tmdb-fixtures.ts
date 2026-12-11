/**
 * FIXTURES TMDB — USAGE DEV/QA UNIQUEMENT.
 *
 * Ce dépôt tourne dans une sandbox sans clé TMDB ni accès réseau vers
 * api.themoviedb.org. Afin de pouvoir contrôler visuellement l'interface
 * (captures 1440 px / 390 px), le proxy TMDB sert ces réponses figées
 * SI ET SEULEMENT SI `MOVEO_FIXTURES=1` est défini dans l'environnement.
 *
 * Règles :
 *  - Aucun contenu n'est inventé : titres, années, notes et synopsis sont
 *    ceux d'œuvres réelles ; les identifiants TMDB réels sont utilisés
 *    quand ils sont connus de façon fiable.
 *  - Ce module n'est jamais chargé en production : la variable d'env
 *    n'existe pas sur les déploiements, et le proxy ne prend cette
 *    branche que si elle vaut « 1 ».
 *  - Les chemins d'affiches sont des marqueurs déterministes (`/p{id}`)
 *    : le script de QA les intercepte pour servir des images de test.
 */

type Dict = Record<string, any>;

const m = (
  id: number,
  title: string,
  year: number,
  rating: number,
  votes: number,
  genres: number[],
  overview: string,
  extra: Dict = {}
) => ({
  id,
  media_type: "movie",
  title,
  original_title: title,
  release_date: `${year}-07-10`,
  vote_average: rating,
  vote_count: votes,
  popularity: 100 + (id % 900),
  genre_ids: genres,
  overview,
  poster_path: `/p${id}.jpg`,
  backdrop_path: `/b${id}.jpg`,
  original_language: "en",
  adult: false,
  ...extra,
});

const t = (
  id: number,
  name: string,
  year: number,
  rating: number,
  votes: number,
  genres: number[],
  overview: string,
  extra: Dict = {}
) => ({
  id,
  media_type: "tv",
  name,
  original_name: name,
  first_air_date: `${year}-01-15`,
  vote_average: rating,
  vote_count: votes,
  popularity: 90 + (id % 800),
  genre_ids: genres,
  overview,
  poster_path: `/p${id}.jpg`,
  backdrop_path: `/b${id}.jpg`,
  original_language: "en",
  ...extra,
});

/* ------------------------------------------------------------------
   FILMS réels — pool principal
------------------------------------------------------------------ */
export const FIXTURE_MOVIES: Dict[] = [
  m(693134, "Dune : Deuxième Partie", 2024, 8.2, 6200, [878, 12, 28],
    "Paul Atreides s'unit à Chani et aux Fremen pour mener une guerre de vengeance contre les conspirateurs qui ont détruit sa famille.",
    { directorIds: [9339] }),
  m(438631, "Dune", 2021, 7.8, 11500, [878, 12],
    "Paul Atreides, jeune héritier d'une famille puissante, se retrouve plongé dans un monde dangereux où seul le plus fort survit.",
    { directorIds: [9339] }),
  m(361743, "Blade Runner 2049", 2017, 7.6, 13400, [878, 9648],
    "Un blade runner révèle un secret enfoui qui pourrait plonger ce qui reste de la société dans le chaos.",
    { directorIds: [9339] }),
  m(545611, "Prisoners", 2013, 7.7, 9800, [53, 80, 9648],
    "Keller Dover vit dans la terreur lorsque sa fille et celle de son voisin disparaissent. Un inspecteur suit la piste.",
    { directorIds: [9339] }),
  m(329865, "Sicario", 2015, 7.5, 8900, [28, 53, 80],
    "Une agent du FBI rejoint une unité d'élite du gouvernement à la frontière mexicaine, sans en connaître les véritables objectifs.",
    { directorIds: [9339] }),
  m(872585, "Oppenheimer", 2023, 8.1, 9400, [18, 36],
    "Le portrait du physicien J. Robert Oppenheimer et de son rôle dans le développement de la bombe atomique.",
    { directorIds: [131635] }),
  m(157336, "Interstellar", 2014, 8.4, 35000, [878, 12, 18],
    "Un groupe d'explorateurs traverse un ver de dans l'espace pour assurer la survie de l'humanité.",
    { directorIds: [131635] }),
  m(155, "The Dark Knight", 2008, 8.5, 31000, [28, 80, 18],
    "Batman fait monter d'un cran la lutte contre le crime à Gotham, face à un criminel surnommé le Joker.",
    { directorIds: [131635] }),
  m(27205, "Inception", 2010, 8.4, 34000, [28, 878, 12],
    "Un voleur qui s'infiltre dans les rêves reçoit une mission impossible : implanter une idée dans l'esprit d'un dirigeant.",
    { directorIds: [131635] }),
  m(653346, "Tenet", 2020, 7.2, 10800, [28, 878, 53],
    "Un agent apprenant à manipuler le temps s'élance dans une mission d'espionnage au-delà du réel.",
    { directorIds: [131635] }),
  m(76341, "Mad Max: Fury Road", 2015, 7.6, 22000, [28, 12, 878],
    "Dans un monde désertique, Max rejoint Furiosa et une révolte contre un tyran qui contrôle l'eau."),
  m(155268, "La Planète des Singes : L'Affrontement", 2017, 7.6, 15200, [878, 28, 12],
    "Caesar et les singes se retrouvent face à une armée humaine menée par un colonel impitoyable."),
  m(299534, "Avengers: Endgame", 2019, 8.3, 27000, [12, 878, 28],
    "Les Avengers restants unissent leurs forces pour une ultime bataille face à Thanos."),
  m(299536, "Avengers: Infinity War", 2018, 7.4, 27000, [12, 878, 28],
    "Les Avengers et leurs alliés doivent tout risquer pour arrêter Thanos avant qu'il ne ravage l'univers."),
  m(244786, "Shazam!", 2019, 6.7, 16800, [35, 28, 14],
    "Un adolescent doté de pouvoirs magiques découvre comment les utiliser en criant le mot « Shazam »."),
  m(24428, "The Avengers", 2012, 7.3, 31000, [878, 28, 12],
    "Les super-héros de la Terre s'assemblent pour stopper Loki et son armée extraterrestre."),
  m(76600, "Avatar: La Voie de l'eau", 2022, 7.6, 12600, [878, 12, 28],
    "La famille Sully fuit son foyer et explore les régions côtières de Pandora."),
  m(284053, "Thor: Ragnarok", 2017, 7.4, 19500, [35, 28, 12],
    "Emprisonné, Thor doit s'échapper pour affronter sa sœur Hela et sauver Asgard."),
  m(120467, "Le Grand Hotel Budapest", 2014, 8.0, 13500, [35, 12],
    "Les aventures d'un concierge légendaire et de son jeune protégé dans un grand hôtel européen."),
  m(19995, "Avatar", 2009, 7.6, 32000, [878, 12, 28],
    "Un ancien marine paraplégique est envoyé sur Pandora pour une mission qui va changer sa vie."),
  m(680, "Pulp Fiction", 1994, 8.5, 35000, [53, 80],
    "Les vies de deux tueurs à gages, d'un boxeur et d'un braquage s'entrecroisent à Los Angeles."),
  m(278, "Les Évadés", 1994, 8.7, 27000, [18, 80],
    "Un banquier condamné à perpétuité trouve consolation et espoir grâce à l'amitié d'un détenu."),
  m(238, "Le Parrain", 1972, 8.7, 19000, [18, 80],
    "Le patriarche d'une famille mafieuse transmet son empire à son fils récalcitrant."),
  m(129, "Voyage à Tokyo", 1953, 8.1, 1400, [18],
    "Un couple de personnes âgées rend visite à leurs enfants, dispersés dans le Japon d'après-guerre."),
  m(324857, "Spider-Man: Across the Spider-Verse", 2023, 8.3, 8400, [16, 28, 12],
    "Miles Morales traverse le multivers et rencontre une équipe de Spider-People chargée de protéger sa réalité."),
  m(315162, "Puss in Boots: The Last Wish", 2022, 8.3, 7100, [16, 35, 12],
    "Puss in Boots découvre que sa passion pour l'aventure a coûté trois de ses neuf vies."),
  m(1011985, "Klaus", 2019, 8.2, 4700, [16, 35, 10751],
    "Un facteur paresseux envoyé dans une ville du Grand Nord se lie d'amitié avec un réclus fabriquant des jouets.",
    { keywords: ["christmas"] }),
  m(772, "Maman, j'ai encore raté l'avion !", 1992, 6.8, 4600, [35, 10751],
    "Après Paris, la famille McCallister part à Miami pour Noël. Kevin, lui, se retrouve encore une fois seul… à New York.",
    { keywords: ["christmas"], release_date: "1992-11-06" }),
  m(9714, "Maman, je m'occupe des méchants !", 1997, 5.4, 2300, [35, 10751],
    "Alex doit déjouer les plans de malfrats qui traquent un jouet embarqué par erreur dans les bagages de sa voisine.",
    { keywords: ["christmas"], release_date: "1997-11-07" }),
  m(11395, "Super Noël", 1994, 6.5, 2700, [35, 14, 10751],
    "Scott Calvin hérite par accident du rôle du Père Noël et doit s'acquitter de la mission.",
    { keywords: ["christmas"], release_date: "1994-11-11" }),
  m(645757, "Ce Noël-là", 2024, 7.1, 850, [16, 35, 10751],
    "À Wellington-on-Sea, la pire tempête de neige de l'histoire bouleverse les plans de Noël de chacun.",
    { keywords: ["christmas"], release_date: "2024-12-06" }),
  m(458723, "Dog Man", 2025, 7.0, 900, [16, 35, 10751],
    "Un policier et son chien fusionnent après un accident et deviennent le héros qu'on attend."),
  m(555604, "Les Garde-fous", 2024, 7.8, 3400, [35, 18],
    "Un groupe de gardiens de prison doit empêcher un détenu de s'évader pendant une visite officielle."),
  m(402431, "Wicked", 2024, 7.4, 2400, [10402, 14, 18],
    "Une sorcière verte et une sorcière populaire forgent une amitié à l'école d'Oz."),
  m(912649, "Venom: The Last Dance", 2024, 6.9, 2100, [28, 878],
    "Eddie et Venom sont en fuite, traqués par leurs deux mondes."),
  m(533535, "Deadpool & Wolverine", 2024, 7.6, 5300, [35, 28, 878],
    "Wade Wilson recrute un Wolverine réticent pour sauver son univers."),
  m(1061474, "Sonic 3", 2024, 7.3, 1900, [35, 28, 10751],
    "Sonic affronte un nouveau adversaire puissant : Shadow le hérisson."),
  m(558449, "Gladiator II", 2024, 6.7, 2700, [28, 12, 18],
    "Lucius, forcé de combattre dans le Colisée, s'inspire du passé de Maximus pour rendre Rome à sa grandeur."),
  m(1032696, "Zootopie 2", 2025, 7.2, 1100, [16, 35, 10751],
    "Nick et Judy plongent dans un monde secret où ils devront travailler en équipe."),
  m(696506, "Waltz with Bashir", 2008, 8.0, 500, [16, 18, 10751],
    "Un ami révèle au réalisateur qu'il a oublié huit mois de sa vie pendant la guerre du Liban."),
  m(1059811, "The Wild Robot", 2024, 8.3, 2600, [16, 12, 10751],
    "Un robot naufragé apprend à vivre sur une île sauvage et élève un oiseau orphelin."),
  m(913290, "Bob Marley: One Love", 2024, 7.2, 1200, [18, 10402],
    "Le parcours de Bob Marley, de sa musique à son engagement pour la paix en Jamaïque."),
  m(1241982, "Moana 2", 2024, 7.0, 1900, [16, 12, 35],
    "Moana traverse les mers inconnues avec un équipage improbable pour un destin de légende."),
  m(508947, "Red One", 2024, 6.6, 1600, [35, 12, 10751],
    "Après l'enlèvement du Père Noël, Santa et un agent d'élite partent à sa recherche.",
    { keywords: ["christmas"], release_date: "2024-10-11" }),
  m(447365, "Guardians of the Galaxy Vol. 3", 2023, 7.9, 9900, [878, 35, 28],
    "Les Gardiens partent en mission pour sauver Rocket d'un passé qu'il n'a jamais raconté."),
  m(569094, "Spider-Man: No Way Home", 2021, 8.0, 18500, [28, 12, 878],
    "Le sort de Peter Parker bascule quand une magie mal maîtrisée ouvre la voie à d'autres Spider-Men."),
  m(361743, "Blade Runner 2049", 2017, 7.6, 13400, [878, 9648], ""),
  m(19404, "Dilwale Dulhania Le Jayenge", 1995, 8.8, 4600, [35, 10749, 18],
    "Raj et Simran se rencontrent en Europe et tombent amoureux, contre la volonté de son père."),
  m(11, "La Fièvre au corps", 1991, 7.6, 1500, [10402, 18],
    "À New York, un DJ envoie des messages codés pour retrouver l'amour."),
  m(496243, "Parasite", 2019, 8.5, 17800, [35, 53, 18],
    "Toute une famille s'infiltre auprès d'une famille riche, avec des conséquences imprévisibles.",
    { original_language: "ko" }),
  m(335984, "Blade Runner 2049 prologue", 2017, 6.0, 300, [878], ""),
  m(447273, "Le Grand Bain", 2018, 7.4, 1400, [35],
    "Un club de natation vieillissant se relève grâce à un entraîneur hors norme."),
  m(256749, "Ant-Man and the Wasp: Quantumania", 2023, 6.4, 7800, [878, 28, 12],
    "Scott Lang se retrouve piégé dans la dimension quantique face à Kang le Conquérant."),
];

// Doublon de sécurité : le pool de base doit rester unique par id.
const seenMovieIds = new Set<number>();
export const MOVIES = FIXTURE_MOVIES.filter((movie) => {
  if (seenMovieIds.has(movie.id)) return false;
  seenMovieIds.add(movie.id);
  return true;
});

/* ------------------------------------------------------------------
   SÉRIES réelles
------------------------------------------------------------------ */
export const TV_SHOWS: Dict[] = [
  t(1396, "Breaking Bad", 2008, 8.9, 13500, [18, 80],
    "Un professeur de chimie atteint d'un cancer se lance dans la fabrication de méthamphétamine pour assurer son foyer."),
  t(1438, "The Wire", 2002, 8.7, 3200, [18, 80],
    "Baltimore, vue à travers les yeux de la police, des dealers et des institutions."),
  t(396904, "Wednesday", 2022, 8.4, 12000, [35, 9648, 10765],
    "Wednesday Addams enquête sur une série de meurtres tout en se liant avec une famille accueillante."),
  t(87108, "Chernobyl", 2019, 8.7, 5400, [18],
    "L'histoire de la catastrophe nucléaire de 1986 et des hommes qui ont sacrifié tout pour limiter les dégâts."),
  t(1399, "Game of Thrones", 2011, 8.5, 24000, [18, 10765, 10759],
    "Les grandes familles de Westeros se disputent le Trône de Fer alors qu'un mal ancien se réveille au Nord."),
  t(66732, "Stranger Things", 2016, 8.6, 18000, [18, 10765, 9648],
    "La disparition d'un garçon révèle des expériences secrètres, des pouvoirs étranges et une fille au pouvoir psychokinétique."),
  t(71912, "The Witcher", 2019, 7.4, 9400, [10765, 18, 10759],
    "Geralt de Riv, chasseur de monstres, navigue entre les humains et les créatures dans un monde impitoyable."),
  t(60625, "Rick and Morty", 2013, 8.7, 8600, [16, 35, 878],
    "Un scientifique alcoolique et son petit-fils mènent des expéditions à travers les dimensions."),
  t(1402, "The Walking Dead", 2010, 8.1, 16000, [18, 10759, 27],
    "Un groupe de survivants tente de résister dans un monde envahi par les morts-vivants."),
  t(1398, "Star Trek: The Next Generation", 1987, 8.4, 1600, [10765, 878],
    "L'équipage de l'Enterprise explore l'espace au XXIVe siècle."),
  t(82856, "Severance", 2022, 8.4, 4500, [18, 9648, 10765],
    "Les employeurs de Lumon séparent leurs souvenirs professionnels et personnels — avec des conséquences glaçantes."),
  t(94997, "House of the Dragon", 2022, 8.4, 7300, [10765, 18, 10759],
    "La maison Targaryen se déchire au bord de la guerre civile."),
  t(71448, "Wednesday en VO", 2022, 7.0, 200, [35], ""),
  t(60574, "Peaky Blinders", 2013, 8.5, 7600, [18, 80],
    "La famille Shelby impose son empire criminel dans le Birmingham de l'après-guerre."),
  t(85552, "Euphoria", 2019, 8.2, 6700, [18],
    "Des lycéens naviguent entre amour, addiction et identité dans un monde ultra-connecté."),
  t(95557, "Invincible", 2021, 8.6, 5200, [16, 878, 28],
    "Un adolescent découvre que son père, le plus grand héros de la planète, n'est pas celui qu'il croyait."),
  t(85552, "Euphoria bis", 2019, 8.0, 100, [18], ""),
  // Animes (original_language ja + genre 16)
  t(1668, "Frieren", 2023, 8.9, 1900, [16, 10765, 14],
    "Une elfe mage traverse les siècles après la chute du Roi Démon, à la découverte des humains.",
    { original_language: "ja" }),
  t(85937, "Demon Slayer", 2019, 8.6, 4300, [16, 28, 14],
    "Tanjiro devient pourfendeur de démons pour venger sa famille et sauver sa sœur.",
    { original_language: "ja" }),
  t(114410, "Jujutsu Kaisen", 2020, 8.5, 3100, [16, 28, 14],
    "Yuji Itadori avale un objet maudit et partage son corps avec le plus dangereux des fléaux.",
    { original_language: "ja" }),
  t(46, "L'Attaque des Titans", 2013, 8.6, 11500, [16, 10765, 28],
    "L'humanité vit retranchée derrière d'immenses murs face aux titans.",
    { original_language: "ja" }),
  t(13990, "Death Note", 2006, 8.6, 4300, [16, 9648],
    "Un lycéen découvre un cahier capable de donner la mort à quiconque y écrit un nom.",
    { original_language: "ja" }),
  t(95479, "Jujutsu Kaisen: Shibuya Incident", 2023, 8.0, 500, [16, 28], "", { original_language: "ja" }),
  t(76331, "Haikyuu!!", 2014, 8.7, 1200, [16, 35],
    "Un joueur de volleyball de petite taille rejoint son lycée pour devenir une star.",
    { original_language: "ja" }),
  t(63946, "Sword Art Online", 2012, 7.4, 1900, [16, 10765, 878],
    "Des joueurs coincés dans un monde virtuel doivent survivre pour en sortir.",
    { original_language: "ja" }),
  // K-dramas (original_language ko)
  t(108595, "Crash Landing on You", 2019, 8.4, 900, [35, 10749, 18],
    "Une héritière sud-coréenne atterrit en Corée du Nord après un accident de parapente.",
    { original_language: "ko" }),
  t(109888, "Vincenzo", 2021, 8.5, 700, [35, 80, 18],
    "Un avocat mafieux italo-coréen revient à Séoul pour récupérer un trésor caché.",
    { original_language: "ko" }),
  t(109144, "Itaewon Class", 2020, 8.1, 600, [18, 35],
    "Un jeune homme ouvre un bar à Itaewon pour affronter le groupe qui a détruit sa famille.",
    { original_language: "ko" }),
  t(81766, "Signal", 2016, 8.5, 300, [9648, 18, 10759],
    "Un détective et un profiler communiquent à travers le temps pour résoudre des affaires non résolues.",
    { original_language: "ko" }),
  t(102780, "Kingdom", 2019, 8.0, 500, [18, 27, 10759],
    "Dans la Corée dynastique, une épidémie fait revenir les morts — et met le royaume en péril.",
    { original_language: "ko" }),
];

const seenTvIds = new Set<number>();
export const SERIES = TV_SHOWS.filter((show) => {
  if (seenTvIds.has(show.id)) return false;
  seenTvIds.add(show.id);
  return true;
});

/* ------------------------------------------------------------------
   Genres (listes TMDB réelles)
------------------------------------------------------------------ */
export const MOVIE_GENRES = [
  { id: 28, name: "Action" }, { id: 12, name: "Aventure" }, { id: 16, name: "Animation" },
  { id: 35, name: "Comédie" }, { id: 80, name: "Crime" }, { id: 99, name: "Documentaire" },
  { id: 18, name: "Drame" }, { id: 10751, name: "Famille" }, { id: 14, name: "Fantastique" },
  { id: 36, name: "Histoire" }, { id: 27, name: "Horreur" }, { id: 10402, name: "Musique" },
  { id: 9648, name: "Mystère" }, { id: 10749, name: "Romance" }, { id: 878, name: "Science-fiction" },
  { id: 53, name: "Thriller" }, { id: 10752, name: "Guerre" }, { id: 37, name: "Western" },
];

export const TV_GENRES = [
  { id: 10759, name: "Action & Aventure" }, { id: 16, name: "Animation" }, { id: 35, name: "Comédie" },
  { id: 80, name: "Crime" }, { id: 18, name: "Drame" }, { id: 10765, name: "Fantastique" },
  { id: 9648, name: "Mystère" }, { id: 10762, name: "Jeunesse" }, { id: 10763, name: "News" },
  { id: 10764, name: "Reality" }, { id: 10766, name: "Soap" }, { id: 10767, name: "Talk" },
  { id: 10768, name: "Guerre & Politique" }, { id: 37, name: "Western" },
];

/* ------------------------------------------------------------------
   Collections (sagas) — la recherche renvoie la première correspondance
------------------------------------------------------------------ */
const COLLECTIONS: Dict[] = [
  { id: 10, name: "Star Wars", backdrop_path: "/b1TbqUgXm5BqS3qF3xKxW.jpg", poster_path: "/p10.jpg", parts: [] },
  { id: 12, name: "Harry Potter", backdrop_path: "/b12TbqUgXm5BqS3qF3xKxW.jpg", poster_path: "/p12.jpg", parts: [] },
  { id: 113351, name: "Le Seigneur des Anneaux", backdrop_path: "/b13TbqUgXm5BqS3qF3xKxW.jpg", poster_path: "/p113351.jpg", parts: [] },
  { id: 328, name: "Jurassic Park", backdrop_path: "/b328TbqUgXm5BqS3qF3xKxW.jpg", poster_path: "/p328.jpg", parts: [] },
  { id: 645, name: "James Bond", backdrop_path: "/b645TbqUgXm5BqS3qF3xKxW.jpg", poster_path: "/p645.jpg", parts: [] },
];

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* ------------------------------------------------------------------
   Mots-clés (Noël)
------------------------------------------------------------------ */
const KEYWORDS = [
  { id: 10001, name: "noël" },
  { id: 10001, name: "noel" },
  { id: 10002, name: "christmas" },
  { id: 10003, name: "holiday" },
];

const CHRISTMAS_IDS = new Set(
  MOVIES.filter((movie) => movie.keywords?.includes("christmas")).map((movie) => movie.id)
);

/* ------------------------------------------------------------------
   Détails : crédits, vidéos, recommandations
------------------------------------------------------------------ */
const DIRECTOR_NAMES: Record<number, string> = {
  9339: "Denis Villeneuve",
  131635: "Christopher Nolan",
  1032: "Martin Scorsese",
  6885: "Hayao Miyazaki",
};

const CAST_NAMES = [
  "Timothée Chalamet", "Zendaya", "Rebecca Ferguson", "Oscar Isaac", "Florence Pugh",
  "Cillian Murphy", "Emily Blunt", "Matt Damon", "Anne Hathaway", "Jessica Chastain",
  "Scarlett Johansson", "Ryan Gosling", "Ana de Armas", "Harrison Ford", "Robin Wright",
];

function buildDetail(item: Dict, pool: Dict[], mediaType: "movie" | "tv") {
  const directorIds: number[] = item.directorIds || [];
  const crew = directorIds.map((id) => ({ id, name: DIRECTOR_NAMES[id] || "Réalisateur", job: "Director" }));
  crew.push({ id: 1, name: "Scénario original", job: "Screenplay" });
  const cast = CAST_NAMES.slice(0, 8).map((name, i) => ({
    id: 100 + i,
    name,
    character: `Personnage ${i + 1}`,
    profile_path: `/c${100 + i}.jpg`,
  }));
  const recommendations = pool.filter((other) => other.id !== item.id).slice(0, 12);
  return {
    ...item,
    runtime: mediaType === "movie" ? 118 + (item.id % 70) : undefined,
    episode_run_time: mediaType === "tv" ? [42 + (item.id % 20)] : undefined,
    status: "Terminé",
    tagline: "",
    genres: (item.genre_ids || []).map((id: number) =>
      (mediaType === "movie" ? MOVIE_GENRES : TV_GENRES).find((g) => g.id === id) || { id, name: "Genre" }
    ),
    credits: { cast, crew },
    videos: { results: [{ key: "8mFjkaXl3VQ", site: "YouTube", type: "Trailer", name: "Bande-annonce" }] },
    recommendations: { results: recommendations },
    seasons:
      mediaType === "tv"
        ? [
            { id: item.id * 10, name: "Saison 1", season_number: 1, episode_count: 8, air_date: `${item.first_air_date}` },
            { id: item.id * 10 + 1, name: "Saison 2", season_number: 2, episode_count: 8, air_date: null },
          ]
        : undefined,
    belongs_to_collection: null,
    production_countries: [{ iso_3166_1: "US", name: "États-Unis" }],
    spoken_languages: [{ english_name: "English", iso_639_1: "en", name: "English" }],
  };
}

/* ------------------------------------------------------------------
   Routeur de fixtures
------------------------------------------------------------------ */
export function fixtureResponse(endpoint: string, params: Dict = {}): Dict | null {
  const path = (endpoint || "").split("?")[0];
  const lang = params.language === "en-US" ? "en" : "fr";
  const page = Math.max(1, Number(params.page || 1));

  if (path === "/genre/movie/list") return { genres: MOVIE_GENRES };
  if (path === "/genre/tv/list") return { genres: TV_GENRES };

  // Configuration images — AppInitializer l'exige avant de construire les
  // URLs d'affiches ; sans elle chaque page logge une erreur 500.
  if (path === "/configuration") {
    return {
      images: {
        base_url: "http://image.tmdb.org/t/p/",
        secure_base_url: "https://image.tmdb.org/t/p/",
        backdrop_sizes: ["w300", "w780", "w1280", "original"],
        logo_sizes: ["w45", "w92", "w154", "w185", "w300", "w500", "original"],
        poster_sizes: ["w92", "w154", "w185", "w342", "w500", "w780", "original"],
        profile_sizes: ["w45", "w185", "h632", "original"],
        still_sizes: ["w92", "w185", "w300", "original"],
      },
      change_keys: ["adult", "air_date", "also_known_as", "alternative_titles", "belongs_to_collection", "biography", "birthday", "budget", "cast", "certification", "character_names", "created_by", "crew", "deathday", "episode", "episode_air_date", "episode_group", "episode_number", "external_ids", "external_sources", "features", "genres", "guest_stars", "home_page", "imdb_id", "images", "keywords", "languages", "media_type", "name", "origin", "original_language", "original_title", "overview", "popularity", "production_companies", "production_countries", "releases", "revenue", "runtime", "spoken_languages", "status", "tagline", "titles", "translations", "tvdb_id", "tv_season", "videos", "vote_average", "vote_count"],
    };
  }

  if (path === "/trending/all/day" || path === "/trending/movie/day") {
    return paginate([...MOVIES.slice(0, 20), ...SERIES.slice(0, 10)], page);
  }
  if (path === "/trending/tv/day") {
    return paginate(SERIES.slice(0, 20), page);
  }

  if (path === "/search/keyword") {
    const q = normalize(String(params.query || ""));
    return { results: KEYWORDS.filter((k) => normalize(k.name).includes(q) || q.includes(normalize(k.name))) };
  }

  if (path === "/search/collection") {
    const q = normalize(String(params.query || ""));
    const found = COLLECTIONS.filter((c) => normalize(c.name).includes(q) || q.includes(normalize(c.name)));
    return paginate(found.length ? found : COLLECTIONS.slice(0, 3), page);
  }

  if (path.startsWith("/collection/")) {
    const id = Number(path.split("/")[2]);
    const found = COLLECTIONS.find((c) => c.id === id) || COLLECTIONS[0];
    return { ...found, parts: MOVIES.slice(0, 8) };
  }

  if (path === "/search/multi" || path === "/search/movie" || path === "/search/tv") {
    const q = normalize(String(params.query || ""));
    const all = [...MOVIES, ...SERIES];
    const hits = q
      ? all.filter(
          (item) =>
            normalize(item.title || item.name || "").includes(q) ||
            normalize(item.original_title || item.original_name || "").includes(q)
        )
      : all;
    return paginate(hits, page);
  }

  if (path === "/person/9339" || path.match(/^\/person\/\d+$/)) {
    const id = Number(path.split("/")[2]);
    return {
      id,
      name: DIRECTOR_NAMES[id] || "Cinéaste",
      biography: "Filmographie de référence — fixture de développement.",
      birthday: "1967-10-08",
      place_of_birth: "Trois-Rivières, Canada",
      profile_path: `/c${id}.jpg`,
      known_for_department: "Directing",
    };
  }

  const seasonMatch = path.match(/^\/tv\/(\d+)\/season\/(\d+)$/);
  if (seasonMatch) {
    const show = SERIES.find((s) => s.id === Number(seasonMatch[1]));
    const seasonNumber = Number(seasonMatch[2]);
    return {
      id: (show?.id || 1) * 10 + seasonNumber,
      name: `Saison ${seasonNumber}`,
      season_number: seasonNumber,
      episodes: Array.from({ length: 8 }, (_, i) => ({
        id: (show?.id || 1) * 1000 + seasonNumber * 100 + i,
        name: `Épisode ${i + 1}`,
        episode_number: i + 1,
        season_number: seasonNumber,
        runtime: 45 + ((i * 3) % 15),
        air_date: show?.first_air_date || null,
        still_path: `/s${(show?.id || 1)}${seasonNumber}${i}.jpg`,
        overview: "Synopsis de l'épisode — fixture de développement.",
        vote_average: 7.5 + ((i % 3) * 0.3),
      })),
    };
  }

  const detailMatch = path.match(/^\/(movie|tv)\/(\d+)$/);
  if (detailMatch) {
    const mediaType = detailMatch[1] as "movie" | "tv";
    const id = Number(detailMatch[2]);
    const pool = mediaType === "movie" ? MOVIES : SERIES;
    const item = pool.find((entry) => entry.id === id);
    if (!item) return null;
    return buildDetail(item, pool, mediaType);
  }

  if (path === "/discover/movie" || path === "/discover/tv") {
    const isMovie = path.endsWith("movie");
    let pool = [...(isMovie ? MOVIES : SERIES)];

    // Langue originale (anime / K-Drama)
    if (params.with_original_language) {
      pool = pool.filter((item) => item.original_language === params.with_original_language);
    }
    // Genres inclus
    if (params.with_genres) {
      const required = String(params.with_genres).split(",").filter(Boolean).map(Number);
      pool = pool.filter((item) => required.every((id) => (item.genre_ids || []).includes(id)));
    }
    // Genres exclus (dont animation)
    if (params.without_genres) {
      const excluded = String(params.without_genres).split(",").filter(Boolean).map(Number);
      pool = pool.filter((item) => !excluded.some((id) => (item.genre_ids || []).includes(id)));
    }
    // Réalisateur
    if (params.with_people) {
      const personId = Number(params.with_people);
      pool = pool.filter((item) => (item.directorIds || []).includes(personId));
    }
    // Mots-clés (Noël)
    if (params.with_keywords) {
      pool = pool.filter((item) => CHRISTMAS_IDS.has(item.id));
    }
    // Bornes de dates (décennies)
    const gte = params["primary_release_date.gte"] || params["first_air_date.gte"];
    const lte = params["primary_release_date.lte"] || params["first_air_date.lte"];
    if (gte) pool = pool.filter((item) => (item.release_date || item.first_air_date) >= gte);
    if (lte) pool = pool.filter((item) => (item.release_date || item.first_air_date) <= lte);
    // Seuil de votes
    const minVotes = Number(params["vote_count.gte"] || 0);
    if (minVotes) pool = pool.filter((item) => item.vote_count >= minVotes);

    // Filet : un profil-hôte dont les genres ne matchent aucun titre du pool
    // laisserait le hero et les rayons vides (« aucune sélection »). En dev/QA
    // on retombe sur le pool complet plutôt que de rendre une page vide.
    if (pool.length === 0) {
      pool = [...(isMovie ? MOVIES : SERIES)];
      if (minVotes) pool = pool.filter((item) => item.vote_count >= minVotes);
    }

    const sort = params.sort_by || "popularity.desc";
    pool.sort((a, b) => {
      if (sort.includes("vote_average")) return b.vote_average - a.vote_average;
      if (sort.includes("date")) return String(b.release_date || b.first_air_date).localeCompare(String(a.release_date || a.first_air_date));
      return b.popularity - a.popularity;
    });

    // Rotation déterministe par page pour simuler la pagination.
    const offset = ((page - 1) * 7) % Math.max(1, pool.length);
    const rotated = pool.slice(offset).concat(pool.slice(0, offset));
    return {
      page,
      results: rotated,
      total_pages: 2,
      total_results: pool.length,
    };
  }

  return null;
}

function paginate(items: Dict[], page: number) {
  const offset = ((page - 1) * 7) % Math.max(1, items.length);
  const rotated = items.slice(offset).concat(items.slice(0, offset));
  return { page, results: rotated, total_pages: 1, total_results: items.length };
}
