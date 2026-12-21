// Experimental, deliberately weak seed observations, not survey data.
// A value of 1 favours yes, -1 favours no. Omitted observations are neutral.
export const countrySeeds: Readonly<Record<string, Readonly<Record<string, number>>>> = {
    VE: { power: -1, water: -1, car: -1, school: -1, heat: -1, ac: 1, bars: 1, fuel: -1, schoolclean: -1, solo: -1, storage: 1, train: -1, family: 1, savings: 1, sunday: 1, market: -1, mall: 1, snow: -1 },
    MX: { power: -1, water: -1, school: 1, heat: -1, bars: 1, fuel: 1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, market: 1 },
    CO: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    PE: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    EC: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: -1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, sunday: 1, market: 1, metro: -1, cover: -1 },
    BR: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    AR: { water: 1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: 1, sunday: 1, market: 1, metro: -1, cover: -1 },
    CL: { water: 1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    CR: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    JP: { power: -1, water: 1, car: 1, flats: 1, school: -1, heat: -1, ac: 1, bars: -1, cash: 1, schoolclean: 1, solo: 1, storage: -1, train: 1, quake: 1, sunday: 1, snow: -1, cover: 1, centre: 1 },
    KR: { power: -1, water: 1, car: 1, flats: 1, school: -1, heat: 1, ac: 1, bars: -1, fuel: 1, cash: 1, solo: 1, storage: -1, train: 1, quake: 1, family: 1, savings: -1, sunday: 1, market: -1, mall: 1, metro: 1, cover: 1 },
    TW: { power: -1, water: 1, car: 1, flats: 1, school: -1, heat: -1, ac: 1, bars: -1, fuel: 1, cash: 1, schoolclean: 1, solo: 1, storage: -1, train: 1, quake: 1, family: 1, savings: 1, sunday: 1, market: -1, mall: 1, metro: 1, snow: -1, cover: 1, centre: 1 },
    SG: { power: -1, water: 1, car: 1, flats: 1, school: -1, heat: -1, ac: 1, bars: -1, fuel: -1, schoolclean: -1, solo: 1, storage: -1, quake: -1, family: -1, savings: 1, sunday: 1, market: -1, mall: 1, metro: 1, snow: -1, cover: 1, centre: 1 },
    HK: { power: -1, water: 1, car: 1, flats: 1, school: -1, heat: -1, ac: 1, bars: -1, fuel: -1, schoolclean: -1, solo: 1, storage: -1, quake: -1, family: -1, savings: 1, sunday: 1, market: -1, mall: 1, metro: 1, snow: -1, cover: 1, centre: 1 },
    CN: { water: -1, car: 1, flats: 1, school: -1, heat: -1, ac: 1, bars: -1, fuel: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, mall: -1, metro: 1, snow: 1, centre: 1 },
    IN: { power: 1, water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    ID: { power: 1, water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    PH: { power: 1, water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    TH: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    VN: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    MY: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    GB: { power: -1, water: 1, car: 1, flats: -1, school: -1, heat: 1, ac: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: 1, market: -1, mall: -1, snow: -1, cover: -1 },
    IE: { power: -1, water: 1, car: -1, flats: -1, school: -1, heat: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: 1, market: -1, mall: -1, snow: -1, centre: -1 },
    FR: { power: -1, water: 1, car: 1, flats: 1, heat: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, market: -1, mall: -1, metro: 1, snow: -1, centre: -1 },
    DE: { power: -1, water: 1, car: 1, flats: 1, heat: 1, ac: -1, bars: -1, fuel: 1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: -1, mall: -1, metro: 1, snow: 1, cover: -1 },
    NL: { power: -1, water: 1, car: 1, flats: 1, heat: 1, ac: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: -1, mall: -1, metro: 1, snow: -1, cover: -1 },
    SE: { power: -1, water: 1, car: 1, flats: -1, heat: 1, ac: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: 1, market: -1, mall: -1, metro: 1, snow: 1, cover: -1 },
    NO: { power: -1, water: 1, car: 1, flats: -1, heat: 1, ac: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, market: -1, mall: -1, metro: 1, snow: 1, cover: -1 },
    FI: { power: -1, water: 1, car: 1, flats: -1, heat: 1, ac: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: 1, market: -1, mall: -1, metro: 1, snow: 1, cover: -1 },
    DK: { power: -1, water: 1, car: 1, flats: -1, heat: 1, ac: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, sunday: 1, market: -1, mall: -1, metro: 1, snow: -1, cover: -1 },
    ES: { power: -1, water: 1, car: 1, flats: 1, heat: -1, ac: -1, bars: 1, fuel: 1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, sunday: 1, mall: -1, metro: 1, snow: -1, cover: -1 },
    IT: { power: -1, water: 1, car: 1, flats: 1, heat: -1, ac: -1, bars: 1, fuel: 1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, sunday: 1, mall: -1, metro: 1, snow: -1, cover: -1 },
    PT: { power: -1, water: 1, car: 1, flats: 1, heat: -1, ac: -1, bars: 1, fuel: 1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, sunday: 1, mall: -1, metro: 1, snow: -1, cover: -1 },
    GR: { power: -1, water: 1, car: 1, flats: 1, heat: -1, ac: -1, bars: 1, fuel: 1, schoolclean: -1, solo: 1, storage: -1, train: -1, quake: -1, family: 1, sunday: 1, mall: -1, metro: 1, snow: -1, cover: -1 },
    US: { power: -1, water: 1, car: -1, flats: -1, school: -1, heat: -1, ac: 1, bars: -1, fuel: -1, cash: -1, schoolclean: -1, storage: -1, train: -1, quake: -1, family: -1, savings: -1, sunday: -1, market: 1, mall: -1, metro: -1, cover: -1 },
    CA: { power: -1, water: 1, car: -1, flats: -1, school: -1, heat: 1, ac: 1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, storage: -1, train: -1, quake: -1, family: -1, savings: -1, sunday: -1, market: 1, mall: -1, metro: -1, snow: 1 },
    AU: { power: -1, water: 1, car: -1, flats: -1, school: -1, ac: 1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, storage: -1, train: -1, quake: -1, family: -1, savings: -1, sunday: -1, market: 1, mall: -1, metro: -1, cover: -1 },
    NZ: { power: -1, water: 1, car: -1, flats: -1, school: -1, bars: -1, fuel: 1, cash: -1, schoolclean: -1, storage: -1, train: -1, quake: -1, family: 1, savings: -1, sunday: -1, market: 1, mall: -1, metro: -1, cover: -1 },
    ZA: { power: 1, water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    TR: { water: -1, flats: 1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, quake: 1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    SA: { water: -1, car: -1, flats: -1, school: -1, ac: 1, bars: 1, fuel: -1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    AE: { power: -1, car: -1, flats: -1, school: -1, ac: 1, bars: 1, fuel: -1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, mall: -1, metro: 1, snow: -1, cover: -1 },
    EG: { power: 1, water: -1, flats: 1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    MA: { water: -1, flats: -1, school: 1, ac: -1, bars: 1, fuel: 1, cash: 1, schoolclean: -1, storage: 1, train: -1, family: 1, savings: -1, sunday: 1, market: 1, metro: -1, cover: -1 },
    RU: { water: 1, flats: 1, school: 1, heat: 1, ac: -1, bars: 1, fuel: 1, schoolclean: -1, solo: 1, storage: -1, train: 1, quake: -1, family: -1, savings: -1, market: -1, mall: -1, metro: 1, snow: 1, cover: -1 }
};

export interface CitySeed {
    name: string;
    traits: Readonly<Record<string, number>>;
}
export const citySeeds: Readonly<Record<string, readonly CitySeed[]>> = {
    VE: [
        { name: 'Caracas', traits: { ac: -1, metro: 1, flats: 1, mall: 1 } },
        { name: 'Maracaibo', traits: { ac: 1, metro: -1, flats: -1, storage: 1 } },
        { name: 'Valencia', traits: { metro: -1, ac: 1, mall: 1 } }
    ],
    JP: [
        { name: 'Tokyo', traits: { metro: 1, centre: 1, flats: 1, cover: -1 } },
        { name: 'Osaka', traits: { metro: 1, centre: 1, cover: 1, snow: -1 } },
        { name: 'Wakayama', traits: { metro: -1, centre: -1, cover: 1, snow: -1 } },
        { name: 'Sapporo', traits: { metro: 1, snow: 1, heat: 1 } },
        { name: 'Kyoto', traits: { metro: 1, cover: 1, centre: -1 } },
        { name: 'Fukuoka', traits: { metro: 1, cover: 1, snow: -1 } },
        { name: 'Nagoya', traits: { metro: 1, centre: 1, snow: -1 } }
    ],
    MX: [
        { name: 'Mexico City', traits: { metro: 1, flats: 1, quake: 1, centre: 1 } },
        { name: 'Texcoco', traits: { metro: -1, flats: -1, ac: -1, centre: -1 } },
        { name: 'Puebla', traits: { metro: -1, ac: -1, quake: 1, cover: -1 } },
        { name: 'Monterrey', traits: { metro: 1, ac: 1, quake: -1 } },
        { name: 'Guadalajara', traits: { metro: 1, centre: 1, ac: -1 } }
    ],
    GB: [
        { name: 'London', traits: { metro: 1, centre: 1, flats: 1 } },
        { name: 'Manchester', traits: { metro: 1, centre: 1, flats: -1 } },
        { name: 'Edinburgh', traits: { metro: -1, flats: 1, snow: -1 } }
    ]
};
