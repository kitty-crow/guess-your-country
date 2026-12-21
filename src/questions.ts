export interface Question {
    id: string;
    prompt: string;
    yes: string;
    no: string;
}

export const questions: readonly Question[] = [
    { id: 'power', prompt: 'Did households routinely prepare for power cuts?', yes: 'Power cuts were common enough to prepare for', no: 'Power cuts were rare' },
    { id: 'water', prompt: 'Did most people drink water directly from the tap?', yes: 'Drinking tap water was normal', no: 'People preferred bottled or filtered water' },
    { id: 'car', prompt: 'Could a family comfortably get around without owning a car?', yes: 'Public transport and walking were sufficient', no: 'A car was usually necessary' },
    { id: 'flats', prompt: 'Did most people in your area live in flats rather than houses?', yes: 'Flats were more common', no: 'Houses were more common' },
    { id: 'school', prompt: 'Did school usually finish around midday or early afternoon?', yes: 'School finished by early afternoon', no: 'School lasted until mid-afternoon or later' },
    { id: 'heat', prompt: 'Was central heating a standard feature in homes?', yes: 'Central heating was normal', no: 'Central heating was uncommon' },
    { id: 'ac', prompt: 'Was air conditioning common in homes?', yes: 'Air conditioning was commonplace', no: 'Air conditioning was uncommon' },
    { id: 'bars', prompt: 'Were secured gates or metal window bars common, even on ordinary homes?', yes: 'Security gates or bars were commonplace', no: 'They were unusual' },
    { id: 'fuel', prompt: 'Was petrol a significant household expense?', yes: 'Fuel was expensive for most households', no: 'Fuel was relatively cheap' },
    { id: 'cash', prompt: 'Did most people pay in cash, even in large shops?', yes: 'Cash dominated everyday purchases', no: 'Card payments were common' },
    { id: 'schoolclean', prompt: 'Did pupils usually help clean their own classrooms?', yes: 'Pupils cleaned classrooms', no: 'Employed cleaners handled cleaning' },
    { id: 'solo', prompt: 'Could children of ten or eleven go to school or shops alone?', yes: 'Children often travelled independently', no: 'Children were generally accompanied' },
    { id: 'storage', prompt: 'Were home water storage tanks commonplace?', yes: 'Most homes had a water storage tank', no: 'Most homes did not have a water storage tank' },
    { id: 'train', prompt: 'Were passenger trains practical for journeys between towns?', yes: 'Intercity trains were widely used', no: 'Coaches and cars were more practical' },
    { id: 'quake', prompt: 'Did you experience noticeable earthquakes while growing up?', yes: 'Noticeable earthquakes occurred', no: 'Earthquakes were very rare' },
    { id: 'family', prompt: 'Did young adults often live with parents until marriage?', yes: 'Adults often stayed with parents until marriage', no: 'Adults tended to move out before marriage' },
    { id: 'savings', prompt: 'Did people often prefer a foreign currency for long-term savings?', yes: 'Foreign currency savings were common', no: 'Savings were normally in national currency' },
    { id: 'sunday', prompt: 'Did most shops open on Sundays?', yes: 'Sunday shopping was normal', no: 'Shops usually closed on Sundays' },
    { id: 'market', prompt: 'Were small markets more common for grocery shopping than large supermarkets?', yes: 'Local markets were more common', no: 'Large supermarkets were more common' },
    { id: 'mall', prompt: 'Were shopping centres popular places to spend a whole afternoon?', yes: 'Shopping centres were popular social venues', no: 'People mainly visited them to shop' },
    { id: 'metro', prompt: 'Did you regularly use an underground or urban train to get around?', yes: 'Urban rail was practical', no: 'Urban rail was not a practical choice' },
    { id: 'daylight', prompt: 'Did the amount of daylight change noticeably between summer and winter?', yes: 'Winter days were much shorter than summer days', no: 'Daylight hours stayed fairly similar throughout the year' },
    { id: 'snow', prompt: 'Was snow settling on the streets a regular winter occurrence?', yes: 'Settled snow was normal in winter', no: 'Settled snow was uncommon' },
    { id: 'cover', prompt: 'Were there covered pedestrian shopping streets in the area?', yes: 'Covered shopping streets were common', no: 'Shopping streets were generally open' },
    { id: 'urbanextent', prompt: 'Could you travel for miles through the built-up area without reaching open countryside?', yes: 'The built-up area stretched for miles', no: 'Open countryside was usually close by' },
    { id: 'urbandensity', prompt: 'Were residential neighbourhoods generally densely built and crowded?', yes: 'Neighbourhoods were usually densely populated', no: 'Neighbourhoods were generally spacious' },
    { id: 'coldwinter', prompt: 'Was prolonged freezing weather a regular part of winter, rather than an occasional cold snap?', yes: 'Winters regularly had prolonged freezing weather', no: 'Prolonged freezing weather was unusual' },
    { id: 'dryseason', prompt: 'Was there a recognisable season when rain became much less frequent?', yes: 'There was a recognisable dry season', no: 'Rain was spread fairly evenly across the year' },
    { id: 'hotseason', prompt: 'Were summers generally hot for weeks at a time, rather than only during occasional heatwaves?', yes: 'Hot weather persisted for weeks', no: 'Hot weather was unusual or brief' },
    { id: 'centre', prompt: 'Were there several distinct commercial centres in your town or city?', yes: 'There were multiple commercial centres', no: 'There was one principal centre or no major centre' }
];

export const limit = 20;
