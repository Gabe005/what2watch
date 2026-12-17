import type { Movie, Person } from "../types";

/**
 * Sample catalog used until the TMDB key is connected.
 * Ids are real TMDB ids, so ratings carry over when the app switches to live TMDB data.
 * Scores and one-line summaries are placeholders written for this app, not TMDB data.
 */

let nextPersonId = 1;
const people = new Map<string, Person>();
function p(name: string): Person {
  let person = people.get(name);
  if (!person) {
    person = { id: nextPersonId++, name };
    people.set(name, person);
  }
  return person;
}

// Genre ids (TMDB): 28 Action, 12 Adventure, 16 Animation, 35 Comedy, 80 Crime, 18 Drama,
// 10751 Family, 14 Fantasy, 36 History, 27 Horror, 10402 Music, 9648 Mystery,
// 10749 Romance, 878 Sci-Fi, 53 Thriller, 10752 War
type Row = [id: number, title: string, year: number, genres: number[], director: string, cast: string[], score: number, overview: string];

const ROWS: Row[] = [
  [64690, "Drive", 2011, [18, 53, 80], "Nicolas Winding Refn", ["Ryan Gosling", "Carey Mulligan", "Bryan Cranston", "Oscar Isaac"], 7.6, "A quiet stunt driver who moonlights as a getaway man gets pulled into a robbery gone wrong."],
  [50646, "Crazy, Stupid, Love.", 2011, [35, 18, 10749], "Glenn Ficarra", ["Steve Carell", "Ryan Gosling", "Emma Stone", "Julianne Moore"], 7.2, "A newly single dad gets dating lessons from a smooth-talking stranger."],
  [97367, "The Place Beyond the Pines", 2012, [80, 18], "Derek Cianfrance", ["Ryan Gosling", "Bradley Cooper", "Eva Mendes"], 7.0, "A motorcycle stuntman turns to bank robbery, setting off consequences that span two generations."],
  [82682, "Gangster Squad", 2013, [28, 80], "Ruben Fleischer", ["Josh Brolin", "Ryan Gosling", "Emma Stone", "Sean Penn"], 6.3, "A secret police unit wages war on a mob boss in 1949 Los Angeles."],
  [318846, "The Big Short", 2015, [35, 18, 36], "Adam McKay", ["Christian Bale", "Steve Carell", "Ryan Gosling", "Brad Pitt"], 7.4, "A few outsiders see the 2008 housing crash coming and bet against the banks."],
  [290250, "The Nice Guys", 2016, [28, 35, 80], "Shane Black", ["Russell Crowe", "Ryan Gosling", "Angourie Rice"], 7.1, "A hired enforcer and a hapless private eye stumble into a conspiracy in 1970s LA."],
  [313369, "La La Land", 2016, [35, 18, 10749, 10402], "Damien Chazelle", ["Ryan Gosling", "Emma Stone", "John Legend"], 7.9, "A jazz pianist and an aspiring actress fall in love while chasing their dreams in LA."],
  [335984, "Blade Runner 2049", 2017, [878, 18], "Denis Villeneuve", ["Ryan Gosling", "Harrison Ford", "Ana de Armas"], 7.5, "A replicant hunter uncovers a secret that could upend what is left of society."],
  [369972, "First Man", 2018, [18, 36], "Damien Chazelle", ["Ryan Gosling", "Claire Foy", "Jason Clarke"], 7.0, "The years of loss and risk that led Neil Armstrong to the Moon."],
  [346698, "Barbie", 2023, [35, 12, 14], "Greta Gerwig", ["Margot Robbie", "Ryan Gosling", "America Ferrera"], 7.0, "A doll starts having very human thoughts and sets off for the real world."],
  [746036, "The Fall Guy", 2024, [28, 35], "David Leitch", ["Ryan Gosling", "Emily Blunt", "Aaron Taylor-Johnson"], 7.0, "A battered stuntman goes looking for a missing movie star."],
  [27205, "Inception", 2010, [28, 878, 12], "Christopher Nolan", ["Leonardo DiCaprio", "Joseph Gordon-Levitt", "Elliot Page", "Tom Hardy"], 8.4, "A thief who steals secrets from dreams is hired to plant an idea instead."],
  [157336, "Interstellar", 2014, [12, 18, 878], "Christopher Nolan", ["Matthew McConaughey", "Anne Hathaway", "Jessica Chastain"], 8.4, "Explorers travel through a wormhole to find humanity a new home."],
  [155, "The Dark Knight", 2008, [18, 28, 80, 53], "Christopher Nolan", ["Christian Bale", "Heath Ledger", "Aaron Eckhart"], 8.5, "Batman faces a criminal mastermind who wants to watch Gotham burn."],
  [76341, "Mad Max: Fury Road", 2015, [28, 12, 878], "George Miller", ["Tom Hardy", "Charlize Theron", "Nicholas Hoult"], 7.6, "A desert road war erupts as a rebel driver smuggles a warlord's captives to freedom."],
  [245891, "John Wick", 2014, [28, 53], "Chad Stahelski", ["Keanu Reeves", "Michael Nyqvist", "Alfie Allen"], 7.4, "A retired hitman comes back for the men who took everything from him."],
  [603, "The Matrix", 1999, [28, 878], "Lana Wachowski", ["Keanu Reeves", "Laurence Fishburne", "Carrie-Anne Moss"], 8.2, "A hacker learns his world is a simulation and joins the fight to escape it."],
  [496243, "Parasite", 2019, [35, 53, 18], "Bong Joon Ho", ["Song Kang-ho", "Lee Sun-kyun", "Cho Yeo-jeong"], 8.5, "A struggling family worms its way into the lives of a wealthy household."],
  [419430, "Get Out", 2017, [9648, 53, 27], "Jordan Peele", ["Daniel Kaluuya", "Allison Williams", "Catherine Keener"], 7.6, "A weekend visit to meet his girlfriend's parents turns sinister."],
  [493922, "Hereditary", 2018, [27, 9648, 53], "Ari Aster", ["Toni Collette", "Alex Wolff", "Milly Shapiro"], 7.3, "After a family death, a grieving household uncovers terrifying secrets."],
  [8363, "Superbad", 2007, [35], "Greg Mottola", ["Jonah Hill", "Michael Cera", "Emma Stone"], 7.2, "Two best friends try to make the most of their last weeks before college."],
  [120467, "The Grand Budapest Hotel", 2014, [35, 18], "Wes Anderson", ["Ralph Fiennes", "Tony Revolori", "Saoirse Ronan"], 8.0, "A legendary concierge and his lobby boy are caught up in a stolen-painting caper."],
  [129, "Spirited Away", 2001, [16, 10751, 14], "Hayao Miyazaki", ["Rumi Hiiragi", "Miyu Irino", "Mari Natsuki"], 8.5, "A girl trapped in a world of spirits works in a bathhouse to free her parents."],
  [862, "Toy Story", 1995, [16, 12, 35, 10751], "John Lasseter", ["Tom Hanks", "Tim Allen", "Don Rickles"], 8.0, "A cowboy doll feels threatened when a flashy space ranger toy arrives."],
  [680, "Pulp Fiction", 1994, [53, 80], "Quentin Tarantino", ["John Travolta", "Samuel L. Jackson", "Uma Thurman", "Bruce Willis"], 8.5, "Interlocking stories of LA criminals, a boxer and a briefcase."],
  [949, "Heat", 1995, [80, 18, 28, 53], "Michael Mann", ["Al Pacino", "Robert De Niro", "Val Kilmer"], 7.9, "A meticulous thief and an obsessed detective circle each other across Los Angeles."],
  [161, "Ocean's Eleven", 2001, [53, 80], "Steven Soderbergh", ["George Clooney", "Brad Pitt", "Matt Damon", "Julia Roberts"], 7.4, "A charming crook assembles a crew to rob three Las Vegas casinos at once."],
  [339403, "Baby Driver", 2017, [28, 80], "Edgar Wright", ["Ansel Elgort", "Lily James", "Kevin Spacey", "Jon Hamm"], 7.2, "A getaway driver who lives by his playlist wants out of the crime life."],
  [244786, "Whiplash", 2014, [18, 10402], "Damien Chazelle", ["Miles Teller", "J.K. Simmons", "Melissa Benoist"], 8.4, "A young drummer is pushed to the edge by a ruthless music teacher."],
  [329865, "Arrival", 2016, [18, 878, 9648], "Denis Villeneuve", ["Amy Adams", "Jeremy Renner", "Forest Whitaker"], 7.6, "A linguist races to understand alien visitors before the world goes to war."],
  [146233, "Prisoners", 2013, [18, 53, 80], "Denis Villeneuve", ["Hugh Jackman", "Jake Gyllenhaal", "Viola Davis", "Paul Dano"], 8.1, "When his daughter goes missing, a father takes matters into his own hands."],
  [438631, "Dune", 2021, [878, 12], "Denis Villeneuve", ["Timothée Chalamet", "Rebecca Ferguson", "Oscar Isaac", "Zendaya"], 7.8, "A noble heir is thrust into a deadly struggle over a desert planet."],
  [546554, "Knives Out", 2019, [35, 80, 9648], "Rian Johnson", ["Daniel Craig", "Ana de Armas", "Chris Evans", "Jamie Lee Curtis"], 7.8, "A detective investigates the death of a wealthy crime novelist and his scheming family."],
  [37799, "The Social Network", 2010, [18], "David Fincher", ["Jesse Eisenberg", "Andrew Garfield", "Justin Timberlake"], 7.4, "The messy, litigious founding of a social media giant."],
  [545611, "Everything Everywhere All at Once", 2022, [28, 12, 878, 35], "Daniel Kwan", ["Michelle Yeoh", "Ke Huy Quan", "Jamie Lee Curtis"], 7.8, "A laundromat owner must connect with versions of herself across the multiverse."],
  [210577, "Gone Girl", 2014, [9648, 53, 18], "David Fincher", ["Ben Affleck", "Rosamund Pike", "Neil Patrick Harris"], 7.9, "A husband becomes the prime suspect when his wife vanishes on their anniversary."],
  [807, "Se7en", 1995, [80, 9648, 53], "David Fincher", ["Brad Pitt", "Morgan Freeman", "Gwyneth Paltrow"], 8.4, "Two detectives hunt a killer whose crimes follow the seven deadly sins."],
  [354912, "Coco", 2017, [16, 10751, 35, 12, 14, 10402], "Lee Unkrich", ["Anthony Gonzalez", "Gael García Bernal", "Benjamin Bratt"], 8.2, "A boy who dreams of music journeys into the Land of the Dead."],
  [857, "Saving Private Ryan", 1998, [18, 36, 10752], "Steven Spielberg", ["Tom Hanks", "Matt Damon", "Tom Sizemore"], 8.2, "After D-Day, a squad crosses Normandy to bring one soldier home."],
  [447332, "A Quiet Place", 2018, [27, 18, 878], "John Krasinski", ["Emily Blunt", "John Krasinski", "Millicent Simmonds"], 7.4, "A family survives in silence, hiding from creatures that hunt by sound."],
];

export const SAMPLE_MOVIES: Movie[] = ROWS.map(([id, title, year, genreIds, director, cast, voteAverage, overview]) => ({
  id,
  title,
  year,
  genreIds,
  director: p(director),
  cast: cast.map(p),
  voteAverage,
  overview,
}));

export const SAMPLE_PEOPLE: Person[] = [...people.values()];
