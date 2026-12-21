# Geography

The `getCountries`, `getStatesOfCountry` and `getCitiesOfState` functions fetch JSON assets on demand. The builder copies the full geography data directory from a pinned CountryStateCity submodule. City names can be entered manually if an entry is missing.

`IState` contains a state ID, name and region code. `ICity` contains a city ID and name. Other fields in the source data are not required by the game.
