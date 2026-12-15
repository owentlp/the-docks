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
   Walking times are from the market's middle gangway, at an easy pace: check before publishing.
   Photos from Wikimedia Commons, licences as credited; full list in
   Assignment 3/_to_delete/area layouts backup/commons-credits.json. */
(function () {
  const C = (who, licence) => who + ' (' + licence + ')';
  window.AREA_PLACES = [
    { id: 'sugar-beach', tab: 1, name: 'Sugar Beach', kind: 'Urban beach', walk: 'About 7 min walk west',
      line: 'Pink umbrellas and sand at the foot of Jarvis Street.',
      headline: 'A beach in the middle of the city', lede: 'Sand, sun and a view of the sugar ships, seven minutes west.',
      intro: 'Canada’s Sugar Beach puts sand, pink umbrellas and white Muskoka chairs at the foot of Jarvis Street. ' +
             'Across the slip, lake freighters unload raw sugar at the Redpath refinery.',
      facts: [['Good for', 'Eating lunch from the market in the sun, with a view of the harbour.'],
              ['Look for', 'The big granite rocks to climb on, and the sugar ships tied up next door.'],
              ['Getting there', 'West along the water’s edge, past George Brown College.']],
      photos: [
        { src: 'sugar-beach-1', alt: 'Pink umbrellas and white chairs on the sand beside the boardwalk', credit: C('Jeff Hitchcock', 'CC BY 2.0') },
        { src: 'sugar-beach-2', alt: 'A sugar freighter moored behind the beach umbrellas', credit: C('Vladislav Litvinov', 'CC0') },
        { src: 'sugar-beach-3', alt: 'The large rock at the edge of the beach, with a freighter behind', credit: C('Daniel', 'CC BY 2.0') }] },

    { id: 'george-brown', tab: 2, name: 'George Brown College', kind: 'College campus', walk: 'About 3 min walk west',
      line: 'The college next door, and the market’s weekday lunch crowd.',
      headline: 'The neighbours on the water', lede: 'A glass campus facing the lake, three minutes west.',
      intro: 'George Brown’s Waterfront Campus opened in 2012 and is home to the college’s health sciences programs. ' +
             'Its glass front faces the lake, between Corus Quay and Sherbourne Common.',
      facts: [['At the market', 'Students and staff are the weekday lunch crowd. The Student Stall on Makers’ island shows work by local students.'],
              ['Look for', 'The big glass atrium. It opens to the public during Doors Open Toronto.'],
              ['Getting there', 'Next door to Sherbourne Common, on Dockside Drive.']],
      photos: [
        { src: 'george-brown-1', alt: 'The glass and steel front of the Waterfront Campus', credit: C('Jeff Hitchcock', 'CC BY 2.0') },
        { src: 'george-brown-2', alt: 'The campus seen from Queens Quay', credit: C('Jeff Hitchcock', 'CC BY 2.0') },
        { src: 'george-brown-3', alt: 'The main doors, with the George Brown College sign above them', credit: C('Karen Stintz', 'CC BY 2.0') }] },

    { id: 'sherbourne-common', tab: 4, name: 'Sherbourne Common', kind: 'Park', walk: 'Right beside the market',
      line: 'A park right beside the market, from Queens Quay to the lake.',
      headline: 'A place for people to gather', lede: 'A park with seating that encourages you to explore.',
      intro: 'A park that runs from Queens Quay down to the lake. Cleaned stormwater flows along a long channel, past three ' +
             'tall steel sculptures, and spills into the harbour. In summer there is a splash pad; in winter, a skating rink.',
      facts: [['Good for', 'Groups and families: lawns to spread out on, a playground and shade under the trees.'],
              ['Look for', 'Light Showers, the three sculptures that rain water into the channel.'],
              ['Getting there', 'Step off the market’s gangway and you are in the park.']],
      photos: [
        { src: 'sherbourne-common-1', alt: 'The lawn and the stone water channel, with the downtown skyline behind', credit: C('JasonParis', 'CC BY 2.0') },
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
      line: 'A quiet notch of harbour at the foot of Parliament Street.',
      headline: 'What is left of the working harbour', lede: 'Silos, freighters and a calm look at the water, eight minutes east.',
      intro: 'A long notch of water in the dock wall at the foot of Parliament Street, left over from the working harbour. ' +
             'The old Victory Soya Mills silos stand across the water.',
      facts: [['Good for', 'A quiet look at the harbour, away from the crowds.'],
              ['Look for', 'The silos, the lake freighters, and the edge of the old dock wall.'],
              ['Getting there', 'East along the promenade, past Bonnycastle Street.']],
      photos: [
        { src: 'parliament-slip-1', alt: 'The slip with the Victory Soya Mills silos across the water', credit: C('OldYorkGuy', 'CC BY-SA 3.0') },
        { src: 'parliament-slip-2', alt: 'Looking out to the harbour along the dock wall', credit: C('OldYorkGuy', 'CC BY-SA 3.0') },
        { src: 'parliament-slip-3', alt: 'Aerial photograph of the harbour piers in the early 1900s' }] },

    { id: 'arts-centre', tab: 7, name: 'Arts Centre', kind: 'An idea for the future', walk: 'About 10 min walk east',
      line: 'Our idea for an arts centre at the east end.',
      headline: 'A stage for the east end', lede: 'An idea for music, theatre and workshops, open all year. Nothing is planned or approved.',
      intro: 'Our proposal for an arts centre at Parliament Slip: a home for music, theatre and workshops at the east end ' +
             'of the waterfront, open all year. It is drawn here as an idea; nothing is planned or approved.',
      facts: [['What it could hold', 'Shows, rehearsal rooms, workshops and exhibitions.'],
              ['Why here', 'It gives people a reason to keep walking east past the market, rain or shine.'],
              ['With the market', 'Evening shows could start as the night market winds down.']],
      photos: [
        { src: 'arts-centre-1', alt: 'Saxophone players on stage' },
        { src: 'arts-centre-2', alt: 'Hands weaving a basket' }] },

    { id: 'biidaasige-park', tab: 8, name: 'Biidaasige Park', kind: 'Park', walk: 'About 25 min walk east',
      line: 'A new river park where the Don meets the harbour.',
      headline: 'Wetlands, trails and room to run', lede: 'Toronto’s newest park, about 25 minutes east.',
      intro: 'A new park on Ookwemin Minising, the island made when the mouth of the Don River was rebuilt to protect ' +
             'the Port Lands from flooding. It opened in 2025 with wetlands, river trails, lookouts and a large play area.',
      facts: [['Good for', 'A long walk or ride after the market, and room for kids to run.'],
              ['Look for', 'Birds in the new wetlands, and the skyline from the river paths.'],
              ['Getting there', 'East along Queens Quay, then south over the Cherry Street bridge.']],
      photos: [
        { src: 'biidaasige-park-1', alt: 'Aerial view of the new river valley, wetlands and paths', credit: C('Canmenwalker', 'CC BY 4.0') },
        { src: 'biidaasige-park-2', alt: 'People walking a park path at sunset, the skyline behind', credit: C('Dillan Payne', 'CC BY-SA 4.0') },
        { src: 'biidaasige-park-3', alt: 'Stepping stones along a quiet channel', credit: C('Dillan Payne', 'CC BY-SA 4.0') }] },

    /* TEST PAGE ONLY: the transit pieces (map-test/quay-clean.js). Photos to come. */
    { id: 'streetcar', tab: 9, name: 'Streetcar West', kind: 'Transit, westbound', walk: 'Stops along Queens Quay',
      line: 'Streetcars along Queens Quay, in their own lanes.',
      headline: 'Ride along the waterfront', lede: 'Streetcars on Queens Quay East, linking the market to Union Station and the Port Lands.',
      intro: 'Queens Quay East is planned to get streetcars in their own lanes, linking Union Station to the East Bayfront ' +
             'and the Port Lands. The map shows the line as it could run, just up from the market.',
      facts: [['Why it matters', 'People can reach the market without a car, and the east end joins up with the rest of the city.'],
              ['Getting on', 'Stops along Queens Quay, a short walk up from the gangways.'],
              ['Keep in mind', 'Planned, not built yet. Check TTC routes before you travel.']],
      photos: [
        { src: 'streetcar-1', alt: 'A streetcar on Queens Quay', soon: 'Photo to come' },
        { src: 'streetcar-2', alt: 'A streetcar stop beside the bike path', soon: 'Photo to come' }] },

    { id: 'streetcar-east', tab: 10, name: 'Streetcar East', kind: 'Transit, eastbound', walk: 'Stops along Queens Quay',
      line: 'Eastbound on Queens Quay, toward the Port Lands.',
      headline: 'On to the Port Lands', lede: 'Eastbound streetcars carry on past the market toward the Port Lands and Biidaasige Park.',
      intro: 'Heading the other way, the planned Queens Quay streetcar runs east past Sugar Beach and the market toward ' +
             'the new neighbourhoods and parks of the Port Lands.',
      facts: [['Good for', 'Getting to Biidaasige Park without the long walk.'],
              ['Getting on', 'Stops along Queens Quay, a short walk up from the gangways.'],
              ['Keep in mind', 'Planned, not built yet. Check TTC routes before you travel.']],
      photos: [
        { src: 'streetcar-3', alt: 'An eastbound streetcar on Queens Quay', soon: 'Photo to come' },
        { src: 'streetcar-4', alt: 'The streetcar lanes in the middle of Queens Quay', soon: 'Photo to come' }] },

    { id: 'bike-lock-up', tab: 11, name: 'Bike Lock-up', kind: 'Bike parking', walk: 'About 6 min walk west',
      line: 'Bike parking where Sugar Beach meets Queens Quay.',
      headline: 'Ride in, lock up, wander', lede: 'A covered bike station off the Martin Goodman Trail, at the corner of Sugar Beach.',
      intro: 'Riders on the Martin Goodman Trail can leave their bikes here and carry on by foot: down to Sugar Beach, ' +
             'then east along the promenade to the market.',
      facts: [['Good for', 'Cyclists on the trail who want to stay a while.'],
              ['Look for', 'The green roof at the corner of Sugar Beach and Queens Quay.'],
              ['Getting there', 'Off the bike path on Queens Quay, at the head of Jarvis Slip.']],
      photos: [
        { src: 'bike-lock-up-1', alt: 'Bikes locked under the green roof', soon: 'Photo to come' },
        { src: 'bike-lock-up-2', alt: 'The bike path on Queens Quay beside Sugar Beach', soon: 'Photo to come' }] },

    { id: 'water-taxi', tab: 12, name: 'Water Taxi', kind: 'Boat service', walk: 'Stops at the market',
      line: 'Boats between the market, the Arts Centre and Biidaasige Park.',
      headline: 'Arrive by water', lede: 'A water taxi that stops at the middle of the market, the Arts Centre and Biidaasige Park.',
      intro: 'Our proposed water taxi links the east waterfront by boat. It docks beside the market\u2019s middle raft, ' +
             'so you step off the boat and straight into the stalls, then it carries on west along the harbour.',
      facts: [['Stops', 'The market (middle raft), the Arts Centre and Biidaasige Park, then west along the harbour.'],
              ['Good for', 'Reaching the parks at the east end without the long walk.'],
              ['Keep in mind', 'An idea for the future: drawn here, not running yet.']],
      photos: [
        { src: 'water-taxi-1', alt: 'The water taxi pulling up to the market', soon: 'Photo to come' },
        { src: 'water-taxi-2', alt: 'The water taxi stop at Biidaasige Park', soon: 'Photo to come' }] },

    { id: 'waterfront-path', tab: 5, name: 'Waterfront Path', kind: 'Promenade and bike trail', walk: 'Runs past the market', along: true,
      line: 'The promenade that ties every place on this map together.',
      headline: 'A slower way along the water', lede: 'Small, quiet seating off the path, for watching the lake or the people going by.',
      intro: 'The water’s edge promenade runs along the lake from Sugar Beach to Parliament Slip, with the Martin Goodman ' +
             'Trail for bikes beside Queens Quay. It ties every place on this map together.',
      facts: [['Good for', 'A slow walk between the parks, or a ride along the lake.'],
              ['Keep in mind', 'Walkers keep to the promenade; bikes keep to the trail.'],
              ['At the market', 'The gangways step straight off the promenade.']],
      photos: [
        { src: 'waterfront-path-1', alt: 'The promenade along the water’s edge, looking east to the Port Lands', credit: C('Dillan Payne', 'CC BY-SA 4.0') },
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
