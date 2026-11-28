// Schaltet die (im Spiel abgeschalteten) Parkour-Gebäude für den Parkour-Test ein: PARKOUR_ON in src/core/story.js liest HITISOP_PARKOUR.
process.env.HITISOP_PARKOUR='1';
await import('./parkour.test.js');
