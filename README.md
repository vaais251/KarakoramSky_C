# Karakoram Sky

The site runs on Python with Flask, Waitress and SQLite. Three.js, fonts, terrain samples and images are served locally. No Node installation or frontend build is needed to run the site.

## Open the preview

On Windows, open **Start Karakoram Sky.cmd**. It creates a virtual environment on first run and installs the Python dependencies if missing. Open [the homepage](http://127.0.0.1:8000/) and leave the server running. If the preview is already running, just use the link.

For a fresh copy with Python 3.11 or newer, run these commands in PowerShell from the extracted project directory.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

The preview binds to 127.0.0.1 and defaults to port 8000. Set the PORT environment variable to change the port. Use Ctrl+C in the server window to stop a foreground preview.

## Animated route map

![Skardu to K2 Base Camp on the relief map](route-map-preview.jpg)

Open the [3D map](http://127.0.0.1:8000/map), choose one of six journeys and use Play, Pause, the scrubber or the stop names. **Show region** displays destination pins. Drag horizontally to rotate, vertically with a mouse to tilt, or focus the map and use the arrow keys. The plus and minus buttons control zoom. On a phone, vertical swipes scroll the page. **Reset map** restores the original view.

The local 768 × 640 north.bin file is a crop of Mapzen Terrarium data at zoom 8 starting at pixel (46046, 25433). Coordinates and explanatory sources are recorded in static/routes.js and /credits. Relief is exaggerated. The animated line connects approximate stops including vehicle transfers. It is not a GPS track. For travel decisions, follow the confirmed itinerary and current advice from the local team.

## Trip designer

The [trip designer](http://127.0.0.1:8000/designer) uses a local content-based recommender in designer.py. It filters by usual season and walking experience, ranks remaining profiles by TF-IDF similarity and interest matches, and offers a winter enquiry when high routes are out of season. It uses no external AI service. Adjust vocabulary and seasonal windows in PROFILES when editing the catalogue. Travellers can edit the proposed month, which defaults to its next occurrence, and trip notes in the enquiry form.

## Explore in 3D and VR

![Interactive sunrise preview over K2](mountains-preview.jpg)

On the homepage, scroll to [Step into the mountains](http://127.0.0.1:8000/#mountains). Choose K2, Rakaposhi, Nanga Parbat or Skardu. Drag horizontally, or use the left and right arrows with the location selector focused. Select sunrise, day or night to change the simulated lighting. **Enter 3D & VR** keeps the selected landscape and light. Automatic motion starts paused when reduced motion is enabled. Data saver and browsers without WebGL 2 get a photograph for each location.

The clock beside the light controls plays a sunrise, daylight and night cycle. The waveform in the navigation opens three optional generated soundscapes. Visitors must explicitly start sound. The separate panorama cards link to real 360Cities photography on the host's website. Commercial embeds require separate [licensing](https://www.360cities.net/help/sites/embedding).

1. Choose **3D & VR** on the home page. Switch between K2, Rakaposhi, Nanga Parbat and Skardu at the bottom.
2. Drag to orbit, pinch or scroll to zoom and double-click to focus on a feature. The arrow keys and plus or minus keys work with the viewer focused. Select **Ground view** for a 360° panorama rendered from within the model.
3. Choose **Enter VR**. On phones with compatible motion sensors, opt into motion tracking or use the drag controls. Motion tracking stays on the device.
4. For a headset, open the HTTPS site in its WebXR browser. Select **Enter VR**, then **Start headset view**. Look slightly down and aim a controller at **Aerial view** or **Exit VR**. Press the trigger to select. Exit to the web explorer to switch destinations.

The local address on your PC is only accessible on that PC. A standalone headset needs a reachable HTTPS origin, or a device development setup with localhost forwarding. The headset session and controllers were tested with IWER emulating a Quest 3. Verify comfort, resolution and frame rate on the intended hardware before announcing headset support.

The terrain is an approximate visual model using [Mapzen elevation tiles](https://registry.opendata.aws/terrain-tiles/). The four local 512 × 512 grids store unsigned little-endian elevations in metres. The surface, snow, colour and lighting are simulated. Views cannot be used for navigation. No on-location 360° footage was supplied. The K2 cover is AI artwork and independent photos are credited at /credits. Preserve the image credits, source links and licences when deploying.

## Enquiries

The planner stores a trip request after consent, displays a reference and prepares a WhatsApp draft to +92 348 8018973. The visitor chooses whether to send the draft. If a browser blocks the automatic window, the confirmation includes an Open WhatsApp link. Direct WhatsApp links bypass the database. There are no automated payments or email notifications.

Run the following on the server to see the latest 50 saved requests. To see the details of one request, replace REFERENCE with its code.

```powershell
.\.venv\Scripts\python.exe enquiries.py
.\.venv\Scripts\python.exe enquiries.py REFERENCE
```

The default file is instance/enquiries.sqlite3. Set KARAKORAM_DB to an absolute path on a persistent private volume for real customer data. Use the same setting for the server and enquiry viewer. Keep personal information out of cloud-synced folders, public web roots, source control and distribution archives. Restrict access to staff who need it and maintain private backups. Arrange a retention and deletion schedule before handling live enquiries.

## Content and checks

- Edit content.py for journeys, seasons, destinations, FAQs and planning notes.
- Edit templates for page structure and static/style.css for branding. The opening headline and slides are in templates/home.html and static/site.js.
- static/mountains.js handles the homepage terrain preview. static/terrain.js handles shared terrain rendering, phone motion and navigation. static/vr.js handles WebXR and the headset controls.
- photos.json holds attribution data. The supplied logo remains unchanged. The displayed mark is a smaller rendition.
- Run `.\.venv\Scripts\python.exe -m unittest discover -s tests -v` to check routes, local links, terrain files and the enquiry API using isolated databases.

## Hosting

The local preview has no public domain. To publish, run one persistent instance behind an HTTPS reverse proxy, for example with `waitress-serve --host=127.0.0.1 --port=8000 --call app:create_app` on a server with the virtual environment activated. Forward the public host, redirect HTTP to HTTPS and set abuse limits at the proxy for POST /api/enquiries. Serve only through the app, not the project directory. Allow same-origin WebXR and device orientation if the proxy sets a Permissions-Policy. Confirm the final domain, company details, data policy and booking terms before launch. No registration number, office address, email address, fixed prices or departure dates have been assumed.
