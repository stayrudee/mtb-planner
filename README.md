# Outrider

MTB / eMTB route planner.

Live: https://stayrudee.github.io/mtb-planner/

- Mapy.com maps, routing (Gravel = bike_road, MTB = bike_mountain, Hardcore = foot_hiking) and elevation
- OpenStreetMap singletracks with names and difficulty (`mtb:scale`, `mtb:scale:imba`, `route=mtb`), Waymarked MTB routes
- eBike battery model (Specialized Turbo Kenevo, 700 Wh), optimal support %, automatic charging stops
- Charging spots: huts and chargers from OpenStreetMap plus spots shared by riders
- Steep sections (push / "uwaga piec"), ClimbPro-style gradient colours, GPX export with waypoints for Garmin
- Your own GPX tracks as an overlay (e.g. trails downloaded from Trailforks), your starred Strava segments

## Data sources and rules
- **OpenStreetMap / Overpass**: public servers, results cached 24 h in the browser, bboxes snapped to a 0.02° grid, 30 s back-off on 429/504.
- **Mapy.com**: API key restricted to this domain. Free tier: 250k credits/month.
- **Strava heatmap**: Strava allows it only inside Strava (and for OSM tracing). There is no built-in proxy; a user can point the layer to their own proxy URL stored only in their browser, at their own risk. Safe option: "open this view in the Strava heatmap" link.
- **Strava segments**: since 2026-09 only your own starred segments (`/segments/starred` + `/segments/{id}`), cached max. 7 days on your device, "Powered by Strava". Each user uses their own Strava API app.
- **Trailforks**: data only via their API, so there is no Trailforks layer. Download a trail's GPX on trailforks.com and add it under "My GPX tracks" (stays on your device; never commit such files to this repo).

## Adding a charging spot
In the planner tap **+ Add charging spot**, then **Share with community**. That opens a pre-filled
[issue form](../../issues/new?template=charger.yml). Every open issue labelled `charger` shows in the planner.
To remove a wrong or spam spot, close its issue. Even better: also add the charger to OpenStreetMap
(`amenity=charging_station`, `bicycle=yes`).
