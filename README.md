<p align="center">
  <img src="logo.webp" alt="Lazymc Studio logo" width="280">
</p>

<h1 align="center">Lazymc Studio</h1>

<p align="center">
  <b>See the formula move.</b><br>
  221 real science and engineering formulas, each with a live 2D or 3D simulation you drive with faders, plus two 3D stories: how the Earth formed, and how mountains, rivers and valleys form.<br>
  Works offline on Windows, macOS, Linux, Android and iPhone, or right in your browser.
</p>

---

<p align="center">
  <img src="docs/app-2d.jpg" alt="Ohm's law simulation: electrons flowing round a circuit, with I and R faders and the result V = 12 V" width="860">
</p>

<p align="center">
  <img src="docs/app-3d.jpg" alt="Volume of a sphere in 3D, filling up as the radius fader changes" width="860">
</p>

<p align="center">
  <img src="docs/app-earth.jpg" alt="Earth story: the young Earth with oceans, rivers and clouds at the time of the first life" width="860">
</p>

<p align="center">
  <img src="docs/app-mountains.jpg" alt="Mountains, rivers and valleys: a glacier fills a valley and carves it into a U shape" width="860">
</p>

## What it is

Lazymc Studio turns textbook formulas into things you can watch. Pick a formula from the shelf, move the faders for its inputs, and the
picture, the formula and the answer all change together:

- **Ohm's law** sends electrons round a circuit faster as the current rises, and the resistor glows hotter.
- **Volume of a sphere** fills a 3D ball you can drag to turn.
- **Projectile range** launches a ball along the real parabola.
- **Slope safety factor** slides a block of soil down the slip surface once pore pressure pushes the factor of safety below 1.0.

Every formula is real and checked against hand calculations, with SI units and sensible default values. It covers school physics and
chemistry from **Class 9 to Class 12**, plus the advanced formulas behind real **geotechnical and motion sensors**: geophones,
inclinometers, accelerometers, strain gauges, gyroscopes, pressure sensors and piezometers.

## Features

| | |
|---|---|
| **Simulate** | Every formula has its own animated 2D drawing (Canvas) or 3D scene (three.js), with pause, restart and 0.5× / 1× / 2× speed. |
| **Earth story** | *How the Earth formed*: a 100-second 3D story in five stages, from dust and rocks to oceans, rivers and life. Drag to turn, scroll or pinch to zoom, or slide to any time. Each part names its source; colours, sizes and land shapes are simplified. |
| **Mountains, rivers and valleys** | A two-minute 3D story in six stages: plates meet, mountains rise, rain makes rivers, a river cuts a V-shaped valley, ice carves it into a U, and the river bends and builds a delta. Each part names its source; the place is invented, with heights 1.7 times too tall. |
| **Graph** | Plots the output against any input, so you can see the shape of the relationship (linear, square law, inverse, exponential…). |
| **Faders + number boxes** | Change any input by dragging or typing; the result updates instantly. |
| **Typeset formulas** | Formulas are rendered with KaTeX, exactly as in a textbook. |
| **Notes** | A page for each day with bold, italic, highlight, lists and checklists with tick marks, plus a to-do list, calendar, search and a button that copies the day as a plain-text update. Saved on your device only. |
| **Draw** | An endless board for explaining an idea: smooth pen, highlighter, shapes, arrows, text and a fading laser pointer, with touchpad and touch gestures. Keep several boards and save or copy any of them as a picture. Saved on your device only. |
| **Make your own formula** | Type any formula (for example `E = 0.5*m*v^2`), name its inputs and units, and get a live graph. Saved on your PC. |
| **Shelf filters** | Browse by class (9, 10, 11, 12) or by topic: 24 categories, and a formula can sit in more than one class. |
| **Quick start** | The logo fades in for about a second when the app opens; any key or click skips it. |
| **Black and silver chrome theme** | Matches the Lazymc logo. |
| **Safe expression engine** | Formulas are parsed with math.js and compiled to plain functions; no `eval`, so user formulas cannot run code. |

## Formula library

| Category | Formulas | Examples |
|---|---:|---|
| Class 9 | 44 | Average speed, acceleration, free fall, impulse, buoyancy, echo, Kelvin scale, moles and molecular mass, Heron's formula, volumes |
| Class 10 | 32 | Ohm's law, electric power, mirror and lens formulas, power of a lens, refractive index, heating effect of current, trigonometry, quadratic formula, surface areas and volumes |
| Class 11 | 61 | Equations of motion, projectile height and time, SHM, torque, escape velocity, Young's modulus, Carnot engine, Doppler effect, Bohr radius, Heisenberg, Gibbs energy, Kp–Kc |
| Class 12 | 35 | Coulomb's law, capacitors, AC reactance, motional EMF, photoelectric effect, de Broglie wavelength, radioactive decay, Nernst equation, colligative properties |
| Algebra | 3 | Quadratic formula, distance between two points, slope of a line |
| Trigonometry | 4 | Sine and cosine, tangent, height and distance, law of cosines |
| Shapes 2D | 8 | Heron's formula, Pythagoras theorem, area of a circle, triangle, trapezium and equilateral triangle, circumference |
| Shapes 3D | 8 | Volume of a cube, cuboid, cylinder, sphere and cone; surface area of a sphere, cube and cylinder (3D scenes) |
| Electricity | 17 | Resistors in series and parallel, resistance of a wire, Coulomb's law, capacitors, RMS value of AC, reactance, LC resonance |
| Magnetism | 3 | Field of a straight wire, charge moving in a magnetic field, motional EMF |
| Motion | 14 | Equations of motion, projectile range, height and time of flight, pendulum, centripetal acceleration, spring SHM, free fall |
| Forces & energy | 22 | Newton's second law, Hooke's law, kinetic and potential energy, work-energy theorem, friction, torque, escape and orbital velocity, E = mc² |
| Heat & matter | 10 | Heat needed (Q = mcΔT), thermal expansion, Carnot efficiency, RMS speed of gas molecules, Stokes' law, Young's modulus, buoyancy |
| Light & waves | 17 | Snell's law, mirror and lens formulas, lens maker's formula, Young's double slit, Doppler effect, beats, vibrating string |
| Modern physics | 5 | Photoelectric effect, de Broglie wavelength, Bohr energy levels, radioactive decay (first order), half-life and decay constant |
| Chemistry | 46 | Ideal gas, Boyle's, Charles's and Gay-Lussac's laws, pH, molarity, dilution, first-order reactions, Arrhenius, Nernst, Rydberg, Graham's and Dalton's laws, Gibbs energy, Kp–Kc, bond order |
| Geophone | 8 | Natural frequency, voltage sensitivity, frequency response, damping, shunt resistor, ground displacement and acceleration, earthquake distance |
| Inclinometer | 10 | Single and dual-axis tilt, pitch and roll, total tilt, ADC to g, grade, borehole deflection, complementary filter |
| Accelerometer | 10 | Proof-mass displacement, capacitive MEMS, piezoelectric charge and voltage, frequency response, noise density, vibration |
| Strain gauge | 10 | Gauge factor, stress, Poisson's ratio, quarter, half and full Wheatstone bridges, cantilever, load cell |
| Gyroscope | 8 | Coriolis force, MEMS sense displacement, angle from rate, bias drift, angle random walk, precession, Sagnac phase |
| Pressure sensor | 7 | Diaphragm deflection and stress, piezoresistive bridge, capacitive sensor, absolute pressure, altitude, 4–20 mA loop |
| Piezometer | 8 | Pore pressure head, vibrating-wire piezometer, wire tension, Terzaghi effective stress, Darcy flow, slope factor of safety, rᵤ |
| Money | 3 | Simple interest, compound interest, profit percentage |

**221 formulas in total**: 213 in 2D and 8 in 3D. Some formulas appear in more than one category.

## Download

Get the latest version from the [**Releases**](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest) page:

| System | Download | Install |
|---|---|---|
| **Windows 10 / 11** | [Lazymc-Studio-Windows-Setup.exe](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest/download/Lazymc-Studio-Windows-Setup.exe) | Run it and click **Install** |
| **macOS 10.15+** (Apple Silicon and Intel) | [Lazymc-Studio-macOS.dmg](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest/download/Lazymc-Studio-macOS.dmg) | Open it and drag **Lazymc Studio** into **Applications** |
| **Linux**, any distro | [Lazymc-Studio-Linux-x86_64.AppImage](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest/download/Lazymc-Studio-Linux-x86_64.AppImage) | `chmod +x` the file, then run it |
| **Ubuntu / Debian** | [Lazymc-Studio-Linux-amd64.deb](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest/download/Lazymc-Studio-Linux-amd64.deb) | `sudo apt install ./Lazymc-Studio-Linux-amd64.deb` |
| **Fedora / openSUSE** | [Lazymc-Studio-Linux-x86_64.rpm](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest/download/Lazymc-Studio-Linux-x86_64.rpm) | `sudo dnf install ./Lazymc-Studio-Linux-x86_64.rpm` |
| **Android 7+** | [Lazymc-Studio-Android.apk](https://github.com/lazymcmod/Lazymc-Studio-/releases/latest/download/Lazymc-Studio-Android.apk) | Open the file on your phone and tap **Install** |
| **iPhone / iPad** | [Open the web app](https://lazymcmod.github.io/Lazymc-Studio-/) in **Safari** | Tap **Share**, then **Add to Home Screen** |
| **Any browser** | [lazymcmod.github.io/Lazymc-Studio-](https://lazymcmod.github.io/Lazymc-Studio-/) | Nothing to install; Chrome and Edge offer **Install app** |

All versions work fully offline: math.js, KaTeX, three.js and the fonts are bundled. The web app saves itself for offline use on the first visit.

> **First launch.** The apps are not signed with paid developer certificates yet, so your system asks once:
> - **Windows:** SmartScreen may say *"Windows protected your PC"*. Click **More info → Run anyway**.
> - **macOS:** right-click the app in Applications and choose **Open**, or click **Open Anyway** in **System Settings → Privacy & Security**.
>   If macOS says the app *"is damaged"*, run `xattr -cr "/Applications/Lazymc Studio.app"` in Terminal and open it again.
> - **Android:** the app is not from the Play Store, so Android asks you to allow installs from your browser or file manager once (**Settings → Install unknown apps**). Play Protect may ask you to confirm: tap **Install anyway**.

### Windows details

<p align="center"><img src="docs/setup.png" alt="Lazymc Studio Setup window with logo, install folder, desktop shortcut option and Install button" width="560"></p>

- Installs for the current Windows user only: no administrator rights needed. The files go to `%LOCALAPPDATA%\Programs\Lazymc Studio`.
- Adds a Start menu shortcut and, if you choose, a desktop shortcut. Lazymc Studio appears in **Settings → Apps → Installed apps**, where you can uninstall it.
- Uses the **Microsoft Edge WebView2 Runtime**, which is already part of Windows 11 and up-to-date Windows 10. If it is missing, the app offers the download page.
- Your own formulas, notes and drawings are stored in `%LOCALAPPDATA%\Lazymc Studio` and are kept when you uninstall, so a reinstall brings them back.
- Silent install for IT deployment: `"Lazymc-Studio-Windows-Setup.exe" /silent`. Silent uninstall: `"%LOCALAPPDATA%\Programs\Lazymc Studio\Uninstall.exe" /uninstall /silent`.

### Phones and tablets

- **Android:** install the APK from the release (signed, so each new version installs over the old one and keeps your formulas, notes and drawings), or use the web app below.
- **iPhone and iPad:** Apple only allows apps from the App Store, so Lazymc Studio comes to iOS as a web app. Open [https://lazymcmod.github.io/Lazymc-Studio-/](https://lazymcmod.github.io/Lazymc-Studio-/) in **Safari**, tap **Share** and then **Add to Home Screen**. It gets its own icon, opens full screen without the browser bar, and works offline. The app shows this tip the first time you open it in Safari.
- On a phone the layout stacks: the simulation on top, then the play controls, the result and faders, and the formula shelf. Labels in the drawings shrink to fit narrow screens.

### In a browser

**[https://lazymcmod.github.io/Lazymc-Studio-/](https://lazymcmod.github.io/Lazymc-Studio-/)** is the same offline copy the desktop apps use, published by [`.github/workflows/pages.yml`](.github/workflows/pages.yml) on every push to `main`. After the first visit it works without internet ([`web/sw.js`](web/sw.js) keeps every file), and it updates itself in the background when a new version is published.

To run the source version locally, serve the repository root with any static web server (it loads its libraries from CDNs, so it needs internet):

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Build the Windows installer

Requirements: Windows 10/11, [.NET SDK 8 or later](https://dotnet.microsoft.com/download), Python 3, and internet for the first build.

```powershell
git clone https://github.com/lazymcmod/Lazymc-Studio-.git C:\src\Lazymc-Studio
cd C:\src\Lazymc-Studio\desktop
.\build.ps1
```

The result is `desktop\build\out\Lazymc Studio Setup.exe` (about 7.4 MB). Use `.\build.ps1 -Clean` to download everything again.
Clone to a short path such as `C:\src\…`: Windows paths over 260 characters break the .NET build.

What `build.ps1` does:

1. Downloads **math.js 12.4.2**, **KaTeX 0.16.9** and **three.js r128** from the npm registry, plus the **IBM Plex Sans**, **JetBrains Mono** and **Michroma** fonts (latin and latin-ext).
2. Runs [`build_app.py`](desktop/build_app.py) to make an offline copy of `index.html` that loads everything from a local `vendor/` folder.
3. Builds the app window [`LazymcStudio.exe`](desktop/src/App/Program.cs) and zips it with the offline page.
4. Builds the installer [`Lazymc Studio Setup.exe`](desktop/src/Setup/Setup.cs) with that zip embedded, so it is a single file.

## How the desktop apps work

### Windows

```
Lazymc Studio Setup.exe  (.NET Framework 4.8, WinForms)
 └─ payload.zip (embedded)
     ├─ LazymcStudio.exe            ← native window, dark title bar, Lazymc icon
     ├─ Microsoft.Web.WebView2.*.dll
     └─ app\                        ← offline copy of index.html + vendor\ libraries and fonts
```

- **App window:** a WinForms window hosting **WebView2**, the Edge engine. It is built for .NET Framework 4.8, which ships with Windows, so no extra runtime is needed.
- **Private host name:** the `app` folder is mapped to `https://studio.lazymc.internal/`, so the page runs with normal web security rather than `file://`. Links to other websites open in your default browser, never inside the app.
- **Installer:** a small WinForms program in the same black-and-silver style. It closes a running copy of the app, unpacks the payload, copies itself as `Uninstall.exe`, creates the shortcuts and registers the app under `HKCU\…\Uninstall\LazymcStudio`.

### macOS and Linux

[`src-tauri/`](src-tauri) is a small [Tauri 2](https://tauri.app) app: a Rust program that opens one window on the system's own web engine (WebKit on macOS, WebKitGTK on Linux) and shows the same offline copy of the page. The `.dmg` is a universal build for Apple Silicon and Intel Macs, ad-hoc signed.

### Android

The same Tauri app builds for Android: [`.github/workflows/android.yml`](.github/workflows/android.yml) generates the Android project, puts in [`src-tauri/android/MainActivity.kt`](src-tauri/android/MainActivity.kt) (keeps the page clear of the status bar), and builds one APK for ARM phones and x86_64 devices. It is signed with the project's release key, which GitHub keeps as four repository secrets (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`); every version must use the same key, or phones refuse the update.

### Web app (iPhone, iPad and browsers)

[`desktop/build_app.py`](desktop/build_app.py) turns the offline copy into an installable web app with the files in [`web/`](web): a manifest and icons, [`pwa.js`](web/pwa.js) (registers the offline cache and shows the install tip) and [`sw.js`](web/sw.js) (caches every file; its version is a hash of the whole app, so any change is picked up). [`pages.yml`](.github/workflows/pages.yml) publishes it to GitHub Pages.

### Releases

[`.github/workflows/release.yml`](.github/workflows/release.yml) builds all six downloads on GitHub's Windows, macOS and Linux machines and attaches them to one release. To publish a new version, raise the version in `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `desktop/src/*/*.csproj`, then:

```powershell
git tag v1.4.1
git push origin v1.4.1
```

The release stays a draft until every build has uploaded its file, then it is published as the latest release.

## Project structure

```
index.html            page layout and styles
js/app.js             the app: formula library (SIMS), 2D/3D simulations, Graph mode, formula builder
js/notes.js           the Notes panel: daily notes, checklists and to-do list
js/draw.js            the Draw board; js/freehand.js is perfect-freehand, which shapes the ink
js/story3d.js         shared by the 3D stories (three.js): glow, colours, touch controls, keeping it smooth on slow devices
js/earth.js           the Earth story; js/earth-data.js holds its drawing code and captions
js/hills.js           the mountains, rivers and valleys story; js/hills-data.js holds its drawing code, captions and camera
earth/                maps for both 3D stories (hills-*.webp: 64 moments of the land)
js/intro.js           the logo that fades in at start
logo.webp             logo (header, favicon, installer)
desktop/
  build.ps1           one-step build of the Windows installer (-WebOnly: just the offline page)
  build_app.py        makes the offline copy of the page
  make_icon.ps1       regenerates art/lazymc.ico and art/setup-logo.png from logo.webp
  art/                app icon and installer artwork
  src/App/            LazymcStudio.exe (WebView2 window)
  src/Setup/          Lazymc Studio Setup.exe (installer + uninstaller)
web/                  web app extras: manifest, icons, pwa.js, sw.js (offline cache)
src-tauri/            macOS, Linux and Android app (Tauri 2)
  android/            MainActivity.kt for the Android app
.github/workflows/    release.yml (all downloads), android.yml (APK), pages.yml (web app)
docs/                 screenshots for this README
```

## Add a formula

Formulas live in the `SIMS` list in [`js/app.js`](js/app.js). A formula with its own drawing looks like this:

```js
{id:'ohm', cat:'Electricity', cls:10, name:"Ohm's law", dim:2,
 f:'V = I*R',                       // math.js expression that is evaluated
 tex:'V = I\\,R',                    // KaTeX shown on screen
 out:['V','Voltage','V'],            // symbol, name, unit of the result
 in:{I:I_('Current','A',2,0,10,0.1), // name, unit, default, min, max, step
     R:I_('Resistance','Ω',6,1,50,1)},
 draw:(v,r,t)=>circuit(v.I,r,'res',v.R,t)}   // v = inputs, r = result, t = time
```

If a formula doesn't need a custom picture, `G_(…)` gives it a live graph instead:

```js
G_('loop420','Pressure sensor',null,'4–20 mA transmitter to pressure',
   'P = Pmin + (I - 4)/16*span', 'P = P_{min} + \\dfrac{I - 4}{16}\\times\\text{span}',
   ['P','Pressure','kPa'],
   {I:I_('Loop current','mA',12,4,20,0.01), span:I_('Span','kPa',1000,10,10000,10),
    Pmin:I_('Pressure at 4 mA','kPa',0,-100,1000,1,'Pmin')}, 'I')
```

- `cls` is a class number or a list such as `[9,11]`.
- `cat` must be one of the shelf chips in `CATS`.
- `dim:3` formulas use a `shape` for the three.js scene.

Rebuild the installer afterwards to ship the change in the desktop app.

## Built with

- [math.js](https://mathjs.org): formula parsing (Apache-2.0)
- [KaTeX](https://katex.org): formula typesetting (MIT)
- [perfect-freehand](https://github.com/steveruizok/perfect-freehand): smooth ink in Draw (MIT)
- [three.js](https://threejs.org) r128: 3D scenes (MIT)
- [IBM Plex Sans](https://github.com/IBM/plex), [JetBrains Mono](https://www.jetbrains.com/lp/mono/), [Michroma](https://fonts.google.com/specimen/Michroma): fonts (SIL Open Font License)
- [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) and .NET Framework 4.8: Windows app
- [Tauri](https://tauri.app): macOS, Linux and Android apps

## Roadmap

- Code-signed Windows installer and notarised macOS app
- Google Play and App Store listings
- Auto-update
- More formula packs and sensor models
