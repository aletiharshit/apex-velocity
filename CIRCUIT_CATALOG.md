# Pit route status

Ridge and all 33 imported layouts have connected generated service branches. The branch placement algorithm fits a straight separately on each centreline. All use the right side and a common design. Real venue entry and exit corners, garage order, stall locations, timings and limits are unverified. Treat all imported pit layouts as provisional. The [FIA Monaco drawings](https://api.fia.com/system/files/decision-document/2026_monaco_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_and_red_zone.pdf) illustrate the additional location data needed. No FIA artwork was integrated.

# Playable layouts
Ridge Circuit (original) and the following imported layouts have drivable centre lines and ordered gates. All venue artwork and pit routes are partial. None have verified real pit roads. Widths, elevations, turn counts and ratings are approximations. The generator projects geographic coordinates to local metres. Run python tools/track-generator/build.py tracks.json buddh.osm with the source GeoJSON and OSM extract (77.526,28.336 to 77.555,28.368). See ASSET_LICENSES.md.

- Buddh International
- Silverstone
- Monaco
- Spa-Francorchamps
- Monza
- Imola
- Red Bull Ring
- Hungaroring
- Zandvoort
- Barcelona-Catalunya
- N\u00fcrburgring GP
- Hockenheimring
- Paul Ricard
- Algarve
- Mugello
- Suzuka
- Shanghai
- Marina Bay
- Bahrain
- Jeddah Corniche
- Yas Marina
- Lusail
- Sepang
- Istanbul Park
- Baku City
- Circuit of the Americas
- Las Vegas Strip
- Miami
- Gilles Villeneuve
- Interlagos
- Albert Park
- Hermanos Rodr\u00edguez
- Kyalami

## 2.0 Phase 1

Distance presets and GP counts now live in apps/client/session.ts and are re-exported through Distance.tsx. No geometry change. Monaco and Monza selection tested at 78 and 53 laps respectively.
