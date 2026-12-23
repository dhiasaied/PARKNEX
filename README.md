# PARKNEX

**An interactive 3D rooftop garage where you choose your parking bay by eye, reserve it with your plate, and watch the barrier open.**

![PARKNEX rooftop at night, seen from above, with a light on every bay](docs/screenshots/hero.jpg)

## Project Name

**PARKNEX**, an interactive 3D parking reservation experience.

## Overview

PARKNEX is a single-page web application for a fictional rooftop garage in Tunis. Instead of a list of spaces, visitors see the rooftop itself: 50 numbered bays rendered in real time, each with its own light. Green is free, red is taken, blue is reserved, and white belongs to a monthly member.

Selecting a free bay moves the camera down to it and opens a reservation drawer. Once booked, the visitor can watch a short film of the arrival: the car climbs the ramp, the camera reads the plate, the barrier lifts, and the car parks. An operator panel shows the same rooftop from the garage's side.

> [!NOTE]
> PARKNEX is a front-end concept project. It has no backend, payment system or real sensors. Occupancy, visitors, prices and takings are demo data generated in the browser.

## Project Objectives

- Replace the usual booking form with a direct, spatial choice: *this* bay, seen in context.
- Keep the 3D scene useful. It is the booking interface, not a background.
- Tell the whole story, from choosing a bay to parking in it, within one continuous scene.
- Show both sides of the service, for the driver and for the operator, from one shared state.
- Stay usable on phones, tablets and computers with integrated graphics.

## Features

### For drivers

| Feature | Description |
| --- | --- |
| Live rooftop | Simulated cars arrive or leave about every 15 seconds, and the LED counter follows. |
| Bay cards | Hovering over a bay shows its status and how long it stays free. |
| Reservation drawer | Hourly, 12-hour or monthly rate, vehicle size, day, arrival time and driver details. |
| Plate formatting | Tunisian plates are formatted while typing (`215tun4821` becomes `215 TUN 4821`); foreign plates are accepted. |
| Conflict handling | A stay that overlaps a later booking is refused, and the nearest suitable bay is offered. |
| One bay per plate | A plate that already holds a reservation cannot book a second one. |
| Filmed arrival | A chase camera follows the booked car from the ramp to its bay. |
| Calendar file | The reservation can be saved as an `.ics` file. |
| Stay estimator | Finds the cheapest mix of single hours and 12-hour passes for a stay of 1 to 24 hours. |

### For operators

| View | Content |
| --- | --- |
| Rooftop now | Colour-coded 3D map, key figures, and actions to check cars in or out and cancel bookings. |
| Entries and exits | Every movement at the barrier, with plate, bay, rate and amount paid. |
| Reservations | Upcoming arrivals, including those made on the site. |
| Members | Monthly passes and their renewal dates. |
| Takings | Daily chart for two weeks, also available as a table. |

## Technologies Used

| Technology | Version | Role |
| --- | --- | --- |
| [React](https://react.dev) | 19 | User interface |
| [Vite](https://vite.dev) | 8 | Development server and production build |
| [Three.js](https://threejs.org) | 0.188 | WebGL rendering |
| [React Three Fiber](https://r3f.docs.pmnd.rs) | 9 | Declarative 3D scene in React |
| [Drei](https://drei.docs.pmnd.rs) | 10 | Environment lighting and performance monitoring |
| [GSAP](https://gsap.com) with ScrollTrigger | 3 | Camera moves, traffic, barrier and interface animation |
| [Lenis](https://lenis.darkroom.engineering) | 1 | Smooth scrolling |
| [Zustand](https://zustand.docs.pmnd.rs) | 5 | Shared application state |
| [Fontsource](https://fontsource.org) | 5 | Self-hosted Barlow and Barlow Condensed fonts |

Styling is plain CSS with custom properties. Unit tests use the test runner built into Node.js.

## UI/UX Design

- **Colour carries meaning.** The interface stays near-black under warm lamp light, so green, red and blue are read as bay status first. Status is always written in words as well.
- **Typography.** Barlow Condensed, whose shapes recall road signs and number plates, is used for headings, bay numbers and prices. Barlow is used for reading text.
- **Opening sequence.** The lamps flicker on, then the bay lights spread outwards from the main mast.
- **Scroll narrative.** In "How it works", scrolling drives a car up the ramp, through the barrier and into its bay.
- **Clear next step.** The main button of the reservation form always names the next thing to fill in.
- **Accessibility.** The drawer closes with <kbd>Esc</kbd> and returns focus. Buttons that pick a free bay give an alternative to selecting one in the 3D scene. Animations are reduced when the system asks for less motion.

## Project Architecture

The application separates what is *known*, what *moves* and what is *drawn*:

```mermaid
flowchart LR
    UI["React interface<br/>sections, drawer, panel"] --> Store["Zustand store<br/>bays, bookings, movements"]
    Store --> UI
    Store --> Scene["3D scene<br/>React Three Fiber"]
    Scene -->|bay picked| Store
    Rooftop["rooftop.js<br/>arrivals and departures"] --> Store
    UI --> Rooftop
    Rooftop --> Traffic["traffic.js<br/>cars and barrier, GSAP"]
    Traffic --> Scene
```

- **One persistent canvas.** The WebGL canvas lives in its own element and is moved between the site and the panel, so changing page does not reload the scene.
- **Procedural models.** Cars, building, barrier, city and textures are generated in code. The project contains no external 3D model files.
- **One source of geometry.** `layout.js` defines the rooftop. Painted lines, lights, picking and driving routes all derive from it.
- **Pure business rules.** Pricing, plates, dates and booking checks are plain functions without React, covered by unit tests.
- **Hash routing.** `#/` opens the site and `#/panel` opens the operator panel, so no server rewrite rules are needed.

## Installation

**Requirements:** Node.js 22.12 or later, npm, and a browser with WebGL 2.

From the project folder:

```bash
npm install
```

## Getting Started

Start the development server:

```bash
npm run dev
```

Then open <http://localhost:5222>. The operator panel is at <http://localhost:5222/#/panel>.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server on port 5222 |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Serve the production build locally on port 5222 |
| `npm test` | Run the unit tests |

## Project Structure

```text
parknex/
├── docs/screenshots/     Images used in this README
├── public/               Favicon
├── src/
│   ├── components/       Navigation, bay card, reservation drawer, LED counter
│   ├── data/             Rates, garage details and demo data
│   ├── lib/              Pricing, plates, dates, booking rules, scroll, device checks
│   ├── panel/            Operator panel views
│   ├── sections/         Sections of the public site
│   ├── state/            Zustand store and rooftop simulation
│   ├── styles/           Base, site, drawer and panel styles
│   ├── three/            Scene, models, textures, lights, camera and traffic
│   ├── App.jsx           Routing and start-up
│   └── main.jsx          Entry point
├── tests/                Unit tests
├── index.html
├── package.json
└── vite.config.js
```

## Configuration

No environment variables are required. The main settings are in these files:

| File | What it controls |
| --- | --- |
| `src/data/config.js` | Garage details, currency, rates, hour options, vehicle sizes and car colours |
| `src/data/seed.js` | Which bays start as taken, reserved, monthly or booked later |
| `src/three/layout.js` | Bay dimensions, rows, aisles, ramp and barrier positions |
| `src/three/shots.js` | Camera shots for each section, with portrait variants |
| `src/lib/device.js` | Quality settings for each type of device |
| `vite.config.js` | Development port and bundle splitting |

## Screenshots & Preview

| Reserve a bay | Filmed arrival |
| --- | --- |
| ![Camera above bay B07 beside the reservation drawer](docs/screenshots/booking.jpg) | ![White car passing the open barrier](docs/screenshots/arrival.jpg) |

**Operator panel**

![Operator panel with the colour-coded rooftop map](docs/screenshots/panel.jpg)

## Video Presentation

No video presentation is available yet.

## Performance & Optimization

- **Instancing.** Parked and moving cars share instanced meshes, as do the bay lights, which keeps the opening view under 50 draw calls.
- **Shadows on demand.** The shadow map is redrawn only when a car or the barrier moves.
- **Mathematical picking.** The bay under the pointer is calculated from its position, without raycasting 50 objects.
- **Two quality tiers.** Phones and integrated graphics receive simpler materials, a smaller shadow map and a lower pixel ratio.
- **Adaptive resolution.** The pixel ratio drops automatically if the frame rate falls.
- **Paused rendering.** The scene stops rendering on panel pages that do not show it.
- **Bundle splitting.** Three.js and the animation libraries are built as separate, cacheable files.

## Responsive Design

| Screen | Adaptation |
| --- | --- |
| Desktop | Text beside the scene, reservation drawer on the right |
| Tablet, portrait | Scene above and text below, with dedicated camera shots |
| Phone, portrait | The rooftop turns 90° to fill the screen, and the drawer becomes a bottom sheet |
| Phone, landscape | Compact hero with smaller type and prices in one row |

Touch devices select bays with a tap, and vertical swipes over the scene scroll the page.

## Security

- The application makes no API calls and includes no analytics or third-party scripts. Fonts are served with the site.
- Reservations made on the site, including name, plate and optional phone number, are kept in the browser's `sessionStorage` and are never transmitted. They are removed when the tab is closed.
- User input is rendered through React, which escapes it, and is escaped again in calendar files.
- The operator panel has **no authentication**, because it only displays demo data. A real deployment would need a backend with sign-in, server-side validation of bookings and protection of personal data.

## Future Improvements

- Connect the rooftop to a backend and real occupancy sensors.
- Add authentication and roles to the operator panel.
- Integrate online payment and booking confirmations.
- Support several levels and several garages.
- Add French and Arabic translations.
- Add automated end-to-end tests for the booking flow.

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
