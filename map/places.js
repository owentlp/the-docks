/* The words and pictures for the In the Area story column. Edit the text here.
   Order follows the drawing: places 0 to 6, then the path.
   tab: place in the keyboard and phone list, west to east.
   line: the one line beside the name on the left, under the faded page heading.
   headline and lede: the top of the column.
   walk: shown with the name on a phone. kind: used if a place has no line.
   photos: files in map/photos (<src>.jpg, 1200 x 800).
     alt is read out to people who cannot see the picture. credit is printed at the foot of the column.
     A photo whose file is missing shows a close-up of the drawing marked "Photo to come".
   seating (Sherbourne Common and the waterfront path only): the Wave seating set out there.
     shots marked soon: show a dashed box with that text until the file is in map/photos.
     (title, intro and types are kept as notes; the column shows the story below instead.)
   story (optional): the column's body, in order. { pic: n } is photos[n], { shot: n } is seating.shots[n]
     (caption here replaces the shot's own), { title, text } is a block of words. Places without a story
     get one built from their photos, intro and facts.
   Written as if it is 2035 and everything on the map is built: present tense, no "planned" or "proposed".
   Seating words and pictures for Sherbourne Common and the path are to come from Owen.
   Walking times are from the market's middle gangway, at an easy pace: check before publishing.
   Renders and Waterfront Toronto photos belong to the people credited. Wikimedia Commons photos carry their
   licence in the credit; sources are in In the Area - Pictures to Supply.txt and
   Assignment 3/_to_delete/area layouts backup/commons-credits.json. */
(function () {
  const C = (who, licence) => who + ' (' + licence + ')';
  window.AREA_PLACES = [
    { id: 'sugar-beach', tab: 1, name: 'Sugar Beach', kind: 'Urban beach', walk: 'About 7 min walk west',
      line: 'Pink umbrellas and sand at the foot of Jarvis Street.',
      headline: 'Sand between the streetcar and the lake', lede: 'Pink umbrellas, white chairs and a front row seat on the harbour, seven minutes west.',
      intro: 'Canada’s Sugar Beach has been the city’s easiest escape for 25 years. Pick a white Muskoka chair, dig your feet into ' +
             'the sand and stay for the sunset. After dark, the umbrellas light up.',
      facts: [['Bring your lunch', 'Pick something up at the market and walk it over. Everything on the menu tastes better with sand underfoot.'],
              ['Look for', 'The candy-striped granite rocks, made for climbing, and the lake freighters tied up across the slip.'],
              ['Getting there', 'West along the water’s edge, past Sherbourne Common and George Brown.']],
      photos: [
        { src: 'sugar-beach-1', alt: 'Pink umbrellas lit up over the sand at dusk', credit: 'Waterfront Toronto' },
        { src: 'sugar-beach-2', alt: 'White chairs under a pink umbrella at sunset, with a freighter behind', credit: 'Waterfront Toronto' },
        { src: 'sugar-beach-3', alt: 'The large rock at the edge of the beach, with a freighter behind', credit: C('Daniel', 'CC BY 2.0') }] },

    { id: 'george-brown', tab: 2, name: 'George Brown College', kind: 'College campus', walk: 'About 3 min walk west',
      line: 'A timber tower, a glass campus and the market’s weekday lunch crowd.',
      headline: 'A campus built from wood and light', lede: 'Ten storeys of timber on Queens Quay, and a glass front on the lake, three minutes west.',
      intro: 'You will see Limberlost Place before you reach it: a ten-storey tower held up by wood instead of steel, home to the ' +
             'college’s architecture school. Across the way, the health sciences campus looks straight out over the lake.',
      facts: [['Look inside', 'Timber columns, big stairs and sunlight from top to bottom. The warm wood you see is the structure itself.'],
              ['At the market', 'Students and staff are the weekday lunch crowd. The Student Stall on Makers’ island sells work by local students.'],
              ['Getting there', 'West along the promenade, just past Sherbourne Common.']],
      photos: [
        { src: 'george-brown-1', alt: 'Limberlost Place, a ten-storey timber tower with a sloped roof, at dusk', credit: 'Salina Kassam' },
        { src: 'george-brown-2', alt: 'Timber stairs, tall windows and red chairs inside Limberlost Place', credit: 'Tom Arban' },
        { src: 'george-brown-3', alt: 'People walking between the trees and the glass campus, toward the lake', credit: 'Waterfront Toronto' }] },

    { id: 'sherbourne-common', tab: 4, name: 'Sherbourne Common', kind: 'Park', walk: 'Right beside the market',
      line: 'A park right beside the market, from Queens Quay to the lake.',
      headline: 'A place for people to gather', lede: 'A park with seating that encourages you to explore.',
      intro: 'A park that runs from Queens Quay down to the lake. Cleaned stormwater flows along a long channel, past three ' +
             'tall steel sculptures, and spills into the harbour. In summer there is a splash pad; in winter, a skating rink.',
      facts: [['Good for', 'Groups and families: lawns to spread out on, a playground and shade under the trees.'],
              ['Look for', 'Light Showers, the three sculptures that rain water into the channel.'],
              ['Getting there', 'Step off the market’s gangway and you are in the park.']],
      photos: [
        { src: 'sherbourne-common-1', alt: 'A person on a bench under the trees, with the lawn and splash pad behind', credit: 'Waterfront Toronto' },
        { src: 'sherbourne-common-2', alt: 'A steel sculpture over the planted water channel', credit: C('Stephen Allen', 'CC BY-SA 3.0') },
        { src: 'sherbourne-common-3', alt: 'The shallow pebble pool at the foot of a sculpture', credit: C('JasonParis', 'CC BY 2.0') }],
      seating: {
        title: 'Seating in the park',
        intro: 'This is where market food becomes a shared meal. Wave seating winds through the park in long runs and closes ' +
               'into rounds, so people sit facing each other and strangers end up at the same table.',
        types: [['Long runs', 'Pieces join end to end into snaking lines that follow the paths between the trees.'],
                ['Rounds', 'Curved pieces close into rings around shared tables, for families and groups.']],
        shots: [
          { src: 'seating-sherbourne-plan', alt: 'Bird’s-eye view of the seating in Sherbourne Common', caption: 'From above', soon: 'Bird’s-eye render to come' },
          { src: 'seating-sherbourne-view', alt: 'Eye-level render of people at the seating in the park', caption: 'At eye level', soon: 'Render to come' },
          { src: 'seating-system-1', alt: 'Plan drawing of two Wave seating pieces, an S and a U, with their tables', caption: 'The system: one kit of curved pieces, used in both places' }] },
      story: [
        { pic: 0 },
        { title: 'Seating that leads you in',
          text: 'Wave seating runs through the park in long, snaking lines that follow the paths between the trees. Follow one and ' +
                'it carries you past the water channel and the Light Showers sculptures, down to the lake. Where the lines curl in, ' +
                'they close into rounds around shared tables.' },
        { shot: 0, caption: 'From above: long runs along the paths, rounds where the park opens up' },
        { title: 'Why it is here',
          text: 'The market brings people to the water, but a stall is for buying, not staying. The park next door has the room ' +
                'the rafts do not. Seats here turn market food into a meal that lasts, give families and groups a place to settle, ' +
                'and draw people off the gangway and into the park. In a round you sit face to face, so strangers end up at the same table.' },
        { shot: 1, caption: 'At eye level' },
        { title: 'One kit, two places',
          text: 'The same curved pieces line the waterfront path, set out small and quiet. Here they join up into something bigger, made for groups.' },
        { shot: 2 }] },

    { id: 'the-docks', tab: 3, name: 'The Docks', kind: 'Floating market', walk: 'You are here',
      line: 'The floating market, on rafts in the harbour.',
      headline: 'A market on the water', lede: 'Food, makers and a stage, Wednesday to Sunday through the summer.',
      intro: 'A market on rafts in the harbour, off Sherbourne Common. Food, goods and community stalls, a square with a stage, ' +
             'and a water taxi stop, open Wednesday to Sunday from Victoria Day weekend to mid October.',
      facts: [['Inside', 'Two islands joined by a bridge, Food and Makers’, and two small stops along the shore.'],
              ['Night markets', 'Friday and Saturday, until 22:00.'],
              ['Getting on', 'Gangways lead down from the promenade to each island.']],
      photos: [
        { src: 'the-docks-1', alt: 'An orange container stall on the deck' },
        { src: 'the-docks-2', alt: 'Visitors under the market awnings' },
        { src: 'the-docks-3', alt: 'People dancing in the market square' }] },

    { id: 'parliament-slip', tab: 6, name: 'Parliament Slip', kind: 'Harbour slip', walk: 'About 8 min walk east',
      line: 'Floating pools, kayaks and dinner on the dock.',
      headline: 'Swim in the harbour', lede: 'Floating pools, a kayak launch and food on the dock, eight minutes east.',
      intro: 'Freighters once loaded here. Now the slip is where the city gets in the water. Two pools float at its mouth, ' +
             'one for laps and play, one small and shallow for a soak, with the skyline on one side and open lake on the other.',
      facts: [['Stay for the evening', 'String lights come on over the floating dock, the kitchens open, and the footbridge fills with people watching the boats.'],
              ['Get on the water', 'Launch a kayak or canoe from the dock, or sit on the wide wooden steps and watch everyone else do it.'],
              ['Getting there', 'East along the promenade to the foot of Parliament Street.']],
      photos: [
        { src: 'parliament-slip-1', alt: 'Swimmers in the floating pool, with red umbrellas and a footbridge behind', credit: 'West 8 + DTAH for Waterfront Toronto' },
        { src: 'parliament-slip-2', alt: 'Parliament Slip from above in the evening: lit pools, the footbridge and boats', credit: 'West 8 + DTAH for Waterfront Toronto' },
        { src: 'parliament-slip-3', alt: 'People strolling a wide wooden boardwalk beside the slip', credit: 'West 8 + DTAH for Waterfront Toronto' }] },

    { id: 'arts-centre', tab: 7, name: 'Arts Centre', kind: 'Arts and culture', walk: 'About 10 min walk east',
      line: 'Music, theatre and workshops beside Parliament Slip.',
      headline: 'A stage for the east end', lede: 'Music, theatre and workshops under a rooftop meadow, ten minutes east.',
      intro: 'The building curves along the water beside Parliament Slip, wrapped in wood that glows when the lights come on inside. ' +
             'Climb to the roof first: a path winds through the meadow up there, with the harbour all around you.',
      facts: [['On stage', 'Concerts, plays and dance, all year. When the market closes for the winter, this is where the music goes.'],
              ['Make something', 'Workshops run by local artists, from weaving to printmaking. No experience needed.'],
              ['Make a night of it', 'Eat at the night market on Friday or Saturday, then walk over for the show.']],
      photos: [
        { src: 'arts-centre-3', alt: 'The Arts Centre at dusk: a curved wooden building with a planted roof beside the water', credit: 'West 8 + DTAH for Waterfront Toronto' },
        { src: 'arts-centre-1', alt: 'Saxophone players on stage' },
        { src: 'arts-centre-2', alt: 'Hands weaving a basket' }] },

    { id: 'biidaasige-park', tab: 8, name: 'Biidaasige Park', kind: 'Park', walk: 'About 15 min walk east',
      line: 'A river, its wetlands and a giant wooden moose.',
      headline: 'Where the river meets the lake', lede: 'Sixty acres of river, wetland and play, across the bridge from Parliament Slip.',
      intro: 'The Don River used to end in a concrete channel. Now it bends through wetlands and meadows on its way to the lake, and the ' +
             'park follows it. Biidaasige (bee-daw-sih-geh) means “sunlight shining toward us” in Anishinaabemowin.',
      facts: [['Bring the kids', 'Slide out of a treetop, cross the rope bridges and meet a wooden moose twelve metres tall.'],
              ['Slow down', 'Follow the river trails, look for herons in the reeds, or find the sculptures along the art trail.'],
              ['Getting there', 'Walk or ride over the Keating Channel bridge at Parliament Slip, or take the streetcar or water taxi.']],
      photos: [
        { src: 'biidaasige-park-1', alt: 'The finished island from above: the river winding through the park, with the new neighbourhood and downtown behind', credit: 'Norm Li for Waterfront Toronto' },
        { src: 'biidaasige-park-2', alt: 'Children on slides that twist out of tree towers, beside a giant wooden moose', credit: 'Waterfront Toronto' },
        { src: 'biidaasige-park-3', alt: 'A family walking among stones and carved white sculptures', credit: 'Andrew Williamson for Waterfront Toronto' },
        { src: 'biidaasige-park-4', alt: 'The Keating Channel bridge, hung from a tall white arch, with people crossing into the park', credit: 'WilkinsonEyre for Waterfront Toronto' }] },

    /* the transit pieces (map/quay-clean.js) */
    { id: 'streetcar', tab: 9, name: 'Streetcar West', kind: 'Transit, westbound', walk: 'Stops along Queens Quay',
      line: 'Along Queens Quay to Union Station.',
      headline: 'Leave the car at home', lede: 'Westbound streetcars run from the market straight to Union Station.',
      intro: 'The streetcar has its own track along Queens Quay, with trees and the bike trail beside it. No traffic to sit in, ' +
             'and at Union you step off beside the subway, GO trains and the airport train.',
      facts: [['Getting on', 'Walk up from the gangways to Queens Quay. Westbound cars are signed for Union.'],
              ['On the way', 'Get off early for Sugar Beach, or stay on and watch the waterfront go by.']],
      photos: [
        { src: 'streetcar-1', alt: 'A red streetcar on its own track beside the trees and the bike trail', credit: 'Waterfront Toronto' },
        { src: 'streetcar-2', alt: 'People resting on a carved wooden bench as a streetcar passes on Queens Quay', credit: 'Waterfront Toronto' }] },

    { id: 'streetcar-east', tab: 10, name: 'Streetcar East', kind: 'Transit, eastbound', walk: 'Stops along Queens Quay',
      line: 'Past the market to Ookwemin Minising and the park.',
      headline: 'Ride out to the island', lede: 'Eastbound streetcars carry on from the market to Ookwemin Minising and Biidaasige Park.',
      intro: 'From Union, the streetcar comes up into the daylight near Yonge Street and follows Queens Quay east to the market. ' +
             'Stay on, and it turns down Cherry Street and over the water to the island.',
      facts: [['At the end of the line', 'Ookwemin Minising, “place of the black cherry trees”: a new neighbourhood with cafés and car-free streets, and the park at its edge.'],
              ['Getting on', 'Walk up from the gangways to Queens Quay and take any eastbound car.']],
      photos: [
        { src: 'streetcar-3', alt: 'A streetcar coming up from the tunnel onto Queens Quay', credit: 'TTC' },
        { src: 'streetcar-4', alt: 'Families on a car-free street under autumn trees on Ookwemin Minising', credit: 'Norm Li for Waterfront Toronto' }] },

    { id: 'bike-lock-up', tab: 11, name: 'Bike Lock-up', kind: 'Bike parking', walk: 'About 6 min walk west',
      line: 'Covered bike parking where Sugar Beach meets Queens Quay.',
      headline: 'Ride in, lock up, wander', lede: 'Covered bike parking just off the Martin Goodman Trail, at the corner of Sugar Beach.',
      intro: 'The trail runs the length of the waterfront and passes right by the door. Roll in under the green roof, lock up out of the ' +
             'rain, and do the rest on foot: sand first, then the promenade, then the market.',
      facts: [['Look for', 'The green roof at the corner of Sugar Beach and Queens Quay.'],
              ['Getting there', 'Straight off the bike path on Queens Quay, at the head of Jarvis Slip.']],
      photos: [
        { src: 'bike-lock-up-2', alt: 'A cyclist with a red backpack on a bike lane by the waterfront', credit: C('Maksim Sokolov', 'CC BY-SA 4.0') },
        { src: 'bike-lock-up-1', alt: 'Bikes locked under the green roof', soon: 'Picture to come' }] },

    { id: 'water-taxi', tab: 12, name: 'Water Taxi', kind: 'Boat service', walk: 'Stops at the market',
      line: 'Boats between the market, the Arts Centre and Biidaasige Park.',
      headline: 'Arrive by water', lede: 'The best view of the waterfront is from the lake. Hop on at the middle of the market.',
      intro: 'The boat pulls up beside the market’s middle raft, so you step off the deck and straight into the stalls. ' +
             'It is the short way to the park, and the long way to look at the skyline.',
      facts: [['Stops', 'The market, the Arts Centre at Parliament Slip and Biidaasige Park, then west along the harbour.'],
              ['Good to know', 'Sit outside if you can, and bring a layer. It is always cooler on the water.']],
      photos: [
        { src: 'water-taxi-1', alt: 'A yellow water taxi crossing the harbour on a sunny day', credit: C('Dillan Payne', 'CC BY-SA 4.0') },
        { src: 'water-taxi-2', alt: 'Yellow water taxis at the dock beside the floating pools, in the evening', credit: 'West 8 + DTAH for Waterfront Toronto' }] },

    { id: 'waterfront-path', tab: 5, name: 'Waterfront Path', kind: 'Promenade and bike trail', walk: 'Runs past the market', along: true,
      line: 'The promenade that ties every place on this map together.',
      headline: 'A slower way along the water', lede: 'Small, quiet seating off the path, for watching the lake or the people going by.',
      intro: 'The water’s edge promenade runs along the lake from Sugar Beach to Parliament Slip, with the Martin Goodman ' +
             'Trail for bikes beside Queens Quay. It ties every place on this map together.',
      facts: [['Good for', 'A slow walk between the parks, or a ride along the lake.'],
              ['Keep in mind', 'Walkers keep to the promenade; bikes keep to the trail.'],
              ['At the market', 'The gangways step straight off the promenade.']],
      photos: [
        { src: 'waterfront-path-1', alt: 'People walking, cycling and sitting along a tree-lined promenade beside the water', credit: 'Waterfront Toronto' },
        { src: 'waterfront-path-2', alt: 'The boardwalk at Sugar Beach, with umbrellas and a parked bike', credit: C('Chris Tyler', 'CC BY-SA 2.0') },
        { src: 'waterfront-path-3', alt: 'Aerial view of the Toronto waterfront' }],
      seating: {
        title: 'Seating along the water',
        intro: 'Along the promenade the seating stays small and quiet: one or two pieces at a time, set just off the path so ' +
               'walkers and bikes keep their room. It is for a slower moment: a date, a coffee alone, a book by the water.',
        types: [['Two-sided', 'Sit one way to watch people go by on the path, or turn round to face the lake.'],
                ['One or two pieces', 'Short runs, spaced well apart, so each spot feels like its own.']],
        shots: [
          { src: 'seating-path-plan', alt: 'Bird’s-eye view of the seating along the promenade', caption: 'From above', soon: 'Bird’s-eye render to come' },
          { src: 'seating-path-view', alt: 'Eye-level render of the seating beside the water', caption: 'At eye level', soon: 'Render to come' }] },
      story: [
        { pic: 0 },
        { title: 'Seating that keeps to the edge',
          text: 'Along the promenade the Wave seating stays small: one or two pieces at a time, set just off the path so walkers and bikes keep their room.' },
        { shot: 0 },
        { title: 'Why it is here',
          text: 'The path is busy, but the water beside it is calm. These seats give people a quieter place to stop: a date, a coffee ' +
                'alone, a book by the lake. Spaced well apart, each one feels like its own spot.' },
        { shot: 1 },
        { title: 'Sit either way',
          text: 'Each piece is two-sided. Face the path to watch people go by, or turn round and look out over the lake.' }] }
  ];
})();
