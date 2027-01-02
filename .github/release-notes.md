**Lazymc Studio: see the formula move.** 221 real science and engineering formulas, each with a live 2D or 3D simulation you drive with faders, plus two 3D stories: how the Earth formed, and how mountains, rivers and valleys form. Class 9 to 12 physics and chemistry, maths and shapes, and advanced geophone, inclinometer, accelerometer, strain gauge, gyroscope, pressure sensor and piezometer formulas. Works fully offline, now on Android and iPhone too.

## Download

| System | File | How to install |
|---|---|---|
| **Windows 10 / 11** | `Lazymc-Studio-Windows-Setup.exe` | Run it and click **Install**. No admin rights needed. |
| **macOS 10.15+** (Apple Silicon and Intel) | `Lazymc-Studio-macOS.dmg` | Open it and drag **Lazymc Studio** into **Applications**. |
| **Linux** (any distro) | `Lazymc-Studio-Linux-x86_64.AppImage` | `chmod +x Lazymc-Studio-Linux-x86_64.AppImage`, then run it. |
| **Ubuntu / Debian** | `Lazymc-Studio-Linux-amd64.deb` | `sudo apt install ./Lazymc-Studio-Linux-amd64.deb` |
| **Fedora / openSUSE** | `Lazymc-Studio-Linux-x86_64.rpm` | `sudo dnf install ./Lazymc-Studio-Linux-x86_64.rpm` |
| **Android 7+** | `Lazymc-Studio-Android.apk` | Open it on your phone and tap **Install**. |
| **iPhone / iPad** | [Web app](https://lazymcmod.github.io/Lazymc-Studio-/) | Open it in **Safari**, tap **Share**, then **Add to Home Screen**. |
| **Any browser** | [lazymcmod.github.io/Lazymc-Studio-](https://lazymcmod.github.io/Lazymc-Studio-/) | Nothing to install. Works offline after the first visit. |

## First launch

The apps are not signed with paid developer certificates yet, so your system asks once before opening them:

- **Windows:** if SmartScreen says *"Windows protected your PC"*, click **More info → Run anyway**.
- **macOS:** right-click **Lazymc Studio** in Applications and choose **Open**, then **Open** again. Alternatively, go to **System Settings → Privacy & Security** and click **Open Anyway**. If macOS says the app *"is damaged"*, run `xattr -cr "/Applications/Lazymc Studio.app"` in Terminal and open it again.
- **Android:** the app is not from the Play Store, so Android asks once to allow installs from your browser or file manager (**Install unknown apps**). If Play Protect asks, tap **Install anyway**.
- **iPhone / iPad:** Apple only allows App Store apps, so Lazymc Studio comes to iOS as a web app. After **Add to Home Screen** it has its own icon, opens full screen and works offline.

## New in 1.6

- **Draw:** a new **Draw** button after Notes opens an endless board for explaining an idea, with a smooth pen, highlighter, eraser, lines, arrows, rectangles, ellipses and text.
- **Laser pointer:** a red dot and trail that fades away, for pointing while you talk.
- **Touchpad, mouse, pen and touch:** two fingers move the board and a pinch zooms. Turn on **Touchpad** to draw without holding the button: click to start, click again to stop.
- **Boards:** keep one for each idea. They save as you draw, and **Save picture** or **Copy picture** turns a board into an image.
- Boards stay on your device. They are not synced or backed up, so clearing the app's data deletes them.
- **Quicker start:** the 10-second intro video is gone. The logo fades in for about a second, with no sound, and any key or click skips it.

## New in 1.5

- **Notes:** a new **Notes** button next to Simulate and Graph opens a daily notes panel, with one page per day that saves as you type.
- **Formatting:** bold, italic, underline, strikethrough, highlight, headings, bullet and numbered lists, and checklists with tick marks (Ctrl+Enter ticks a line).
- **To-do list** for each day: tick, edit, star or delete tasks, and bring unfinished ones from earlier days into today.
- **Calendar and search** to find earlier days, and **Copy daily update** to paste the day's note and tasks into a message as plain text.
- Notes stay on your device. They are not synced or backed up, so clearing the app's data deletes them.

## New in 1.4

- **Mountains, rivers and valleys:** a second 3D story in six stages: two plates meet, mountains rise, rain makes streams and a river, the river cuts a V-shaped valley,
  ice carves it into a U shape, and the river bends across the plain and builds a delta. Find it in the **Earth story** category. The camera moves by itself; drag or zoom to look
  around, and press play or a stage to get the moving camera back.
- Each part names its source. The place is invented, not a real map: heights look 1.7 times too tall and rivers are too wide, so you can see them.
- It adds about 5 MB to the download and needs WebGL 2, like the first story.

## New in 1.3

- **How the Earth formed:** a new 3D story in five stages: dust and rocks, the molten Earth and the impact that made the Moon, the first crust,
  oceans and rivers, and life. Open the **Earth story** category, then press play, drag the time slider or jump to a stage. Drag to turn the planet; scroll or pinch to zoom.
- Based on papers from the NASA-sponsored conference *Origin of the Earth* (1988) and newer studies; the source is shown with each part.
  Colours, sizes, land shapes and rivers are simplified, not a real map.
- It needs WebGL 2, which most computers and phones from the last few years have. On an older device, everything else still works.

## New in 1.2.1

- **Windows installer:** Settings → Apps and the installer window now show the real version (they showed 1.0.0 before).

## New in 1.2

- **Checked by a teacher, then reviewed formula by formula.** Every formula was recomputed by hand. Fixes include:
  radioactive decay now follows the first-order law N = N₀e^(−λt) with the decay constant λ, and the half-life comes from it (t½ = 0.693/λ);
  colligative properties include the van 't Hoff factor i; Arrhenius takes the pre-exponential factor A (plus a new two-temperature form);
  tan 90° shows "not defined", sin 180° shows 0; no negative kinetic energy below the photoelectric threshold; and ranges that gave impossible answers are closed.
- **Gas laws rebuilt:** Boyle's, Charles's and Gay-Lussac's laws now move the gas from state 1 to state 2 and back, show P₂ (or V₂) on screen,
  and mark both states on the P–V, V–T or P–T graph, with the quantity that stays constant worked out live.
- **New animations** for many formulas that only had a graph: pressure at a depth (sea under the air, P = P₀ + ρgh), terminal velocity
  (a ball sinking in glycerine until drag balances its weight), first-order half-life, and dozens more across physics and chemistry.
- **Worked answers:** formulas still drawn as a graph now show the formula with your numbers put in, step by step to the answer.

## New in 1.1

- **Android app** (`.apk`) and an installable **web app for iPhone, iPad and any browser**, which works offline and updates itself.
- **Phone layout:** labels in the drawings now shrink and move to stay on screen on narrow phones.

## What's inside

- **Simulate:** every formula has an animated 2D drawing or 3D scene, with pause, restart and speed control.
- **Graph:** plot and animate several equations at once.
- **Make your own formula:** type any formula, for example `E = 0.5*m*v^2`, and get a live graph. It's saved on your computer.
- **Notes and Draw:** a daily notes page with a to-do list, and a board for explaining ideas.
